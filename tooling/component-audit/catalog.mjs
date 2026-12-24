import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { scanComponent } from "@rodkisten/uai-component-scanner";

const previous = process.env.PREVIOUS;
const output = process.env.REPORT;

if (!previous || !output) {
  throw new Error("Missing report directories");
}

const staged = JSON.parse(readFileSync(join(previous, "staged.json"), "utf8"));

function dependencyName(specifier) {
  const parts = specifier.split("/");

  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

function classifyImport(specifier) {
  if (specifier.startsWith(".")) return "relative";
  if (specifier.startsWith("@/")) return "alias";
  if (specifier.startsWith("#")) return "internal";
  if (specifier.startsWith("node:")) return "node";

  return "package";
}

function inspectSource(entry) {
  const source = readFileSync(entry.destination, "utf8");

  const metadata = scanComponent(entry.path, source);

  const imports = metadata.imports.map((specifier) => ({
    specifier,
    kind: classifyImport(specifier),
  }));

  const dependencies = [
    ...new Set(
      imports
        .filter((item) => item.kind === "package")
        .map((item) => dependencyName(item.specifier)),
    ),
  ].sort();

  const relative = imports
    .filter((item) => item.kind === "relative")
    .map((item) => ({
      specifier: item.specifier,
      resolved: posix.normalize(
        posix.join(dirname(entry.path), item.specifier),
      ),
    }));

  return {
    name: entry.component,
    repository: entry.project,
    revision: entry.sha,
    path: entry.path,
    snapshot: entry.destination,
    priority: entry.priority,
    classification: entry.classification,
    exports: metadata.exports,
    props: metadata.props,
    variants: metadata.variants,
    primitives: metadata.primitives,
    tokens: metadata.tokens,
    portalCalls: metadata.portalCalls,
    dependencies,
    relative,
    aliases: imports
      .filter((item) => item.kind === "alias")
      .map((item) => item.specifier),
    astHash: metadata.astHash,
    sourceHash: metadata.sourceHash,
  };
}

const catalog = staged.map(inspectSource);

const groups = Map.groupBy(catalog, (entry) => entry.name);

function union(entries, key) {
  return [...new Set(entries.flatMap((entry) => entry[key]))].sort();
}

function compareGroup(name, entries) {
  const exports = union(entries, "exports");
  const props = union(entries, "props");

  return {
    name,
    sources: entries.length,
    classification: entries[0].classification,
    exports,
    props,
    dependencies: union(entries, "dependencies"),
    primitives: union(entries, "primitives"),
    tokens: union(entries, "tokens"),
    portalSensitive: entries.some((entry) => entry.portalCalls.length > 0),
    implementations: entries.map((entry) => ({
      repository: entry.repository,
      revision: entry.revision,
      path: entry.path,
      priority: entry.priority,
      missingExports: exports.filter((name) => !entry.exports.includes(name)),
      missingObservedProps: props.filter((name) => !entry.props.includes(name)),
      dependencies: entry.dependencies,
      aliases: entry.aliases,
      relative: entry.relative,
    })),
  };
}

const contracts = [...groups].map(([name, entries]) =>
  compareGroup(name, entries),
);

const packages = [
  ...new Set(catalog.flatMap((entry) => entry.dependencies)),
].sort();

const migration = contracts.map((entry) => ({
  name: entry.name,
  status: "pending-review",
  category: entry.portalSensitive ? "portal-sensitive" : "standard",
  sourceCount: entry.sources,
  classification: entry.classification,
  destination: `packages/ui/src/components/${entry.name}`,
}));

for (const [name, value] of Object.entries({
  catalog,
  contracts,
  dependencies: packages,
  migration,
})) {
  writeFileSync(
    join(output, `${name}.json`),
    JSON.stringify(value, null, 2) + "\n",
  );
}

console.log("CATALOG:", catalog.length);
console.log("CONTRACT GROUPS:", contracts.length);
console.log("EXTERNAL PACKAGES:", packages.length);
console.log(
  "PORTAL SENSITIVE:",
  contracts.filter((entry) => entry.portalSensitive).length,
);

for (const name of [
  "button",
  "input",
  "dialog",
  "popover",
  "combobox",
  "select",
  "tabs",
  "code-editor",
  "file-tree",
  "schema-form",
  "object-inspector",
]) {
  const entry = contracts.find((item) => item.name === name);

  if (!entry) continue;

  console.log(
    `${name}: ${entry.sources} sources | ` +
      `${entry.exports.length} exports | ` +
      `${entry.props.length} observed props | ` +
      `${entry.dependencies.length} packages`,
  );
}

if (!existsSync(join(output, "contracts.json"))) {
  throw new Error("Contract report missing");
}
