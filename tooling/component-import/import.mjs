import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, basename } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(
  join(process.cwd(), "packages/component-scanner/index.mjs"),
);

const ts = require("typescript-ast");

const [audit, report] = process.argv.slice(2);

assert(audit && report, "Expected audit and report paths");

const staged = JSON.parse(readFileSync(join(audit, "staged.json"), "utf8"));

const targets = [
  "button",
  "input",
  "badge",
  "label",
  "separator",
  "spinner",
  "skeleton",
  "card",
  "checkbox",
  "switch",
  "textarea",
  "progress",
  "slider",
  "toggle",
  "toggle-group",
  "radio-group",
  "tabs",
  "collapsible",
  "table",
  "empty",
  "breadcrumb",
  "button-group",
  "input-group",
  "item",
  "field",
];

const root = "packages/ui/src/components";

const selected = new Map();
const skipped = [];
const dependencies = new Set();

function hash(source) {
  return createHash("sha256").update(source).digest("hex");
}

function rank(item) {
  const path = item.path ?? "";

  if (path.includes("shared-ui/")) return 0;
  if (path.includes("apps/x3/")) return 1;
  if (path.includes("apps/studio/")) return 2;
  if (item.project === "orb") return 3;
  if (item.project === "jardim") return 4;

  return 5;
}

function snapshotPath(item) {
  return join(audit, "sources", item.project, item.sha, item.path);
}

function readSnapshot(item) {
  const candidates = [
    item.destination,
    item.snapshot,
    snapshotPath(item),
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      return readFileSync(candidate, "utf8");
    } catch {
      continue;
    }
  }

  throw new Error(`Snapshot missing: ${item.path}`);
}

function parse(name, source) {
  return ts.createSourceFile(
    `${name}.tsx`,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
}

function packageName(specifier) {
  const parts = specifier.split("/");

  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

function localImport(specifier) {
  return (
    specifier.startsWith(".") ||
    specifier.startsWith("@/") ||
    specifier.startsWith("#")
  );
}

function resolveImport(specifier) {
  if (!localImport(specifier)) {
    return specifier;
  }

  if (/(?:\/|^)(?:utils|cn)$/.test(specifier)) {
    return "../lib/utils";
  }

  const name = basename(specifier).replace(/\.(?:tsx?|jsx?)$/, "");

  if (targets.includes(name)) {
    return `./${name}`;
  }

  throw new Error(`Unresolved local import: ${specifier}`);
}

function rewrite(name, source) {
  const ast = parse(name, source);
  const edits = [];
  const packages = new Set();
  const local = new Set();

  assert.equal(ast.parseDiagnostics.length, 0);

  for (const node of ast.statements) {
    const isImport = ts.isImportDeclaration(node);
    const isExport = ts.isExportDeclaration(node);

    if (!isImport && !isExport) continue;

    const module = node.moduleSpecifier;

    if (!module || !ts.isStringLiteral(module)) {
      continue;
    }

    const before = module.text;
    const after = resolveImport(before);

    if (!localImport(after)) {
      packages.add(packageName(after));
    } else if (after.startsWith("./")) {
      local.add(after.slice(2));
    }

    if (before !== after) {
      edits.push({
        start: module.getStart(ast),
        end: module.getEnd(),
        value: JSON.stringify(after),
      });
    }
  }

  let output = source;

  for (const edit of edits.reverse()) {
    output = output.slice(0, edit.start) + edit.value + output.slice(edit.end);
  }

  assert.equal(parse(name, output).parseDiagnostics.length, 0);

  return { output, packages, local };
}

for (const name of targets) {
  const candidates = staged
    .filter((item) => item.component === name)
    .sort((a, b) => rank(a) - rank(b));

  for (const item of candidates) {
    try {
      const source = readSnapshot(item);

      const result = rewrite(name, source);

      selected.set(name, {
        item,
        source,
        ...result,
      });

      break;
    } catch (error) {
      skipped.push({
        name,
        path: item.path,
        reason: String(error.message),
      });
    }
  }
}

let changed = true;

while (changed) {
  changed = false;

  for (const [name, entry] of selected) {
    const missing = [...entry.local].filter(
      (dependency) => !selected.has(dependency),
    );

    if (!missing.length) continue;

    selected.delete(name);

    skipped.push({
      name,
      reason: `Missing local dependencies: ${missing.join(", ")}`,
    });

    changed = true;
  }
}

assert(selected.has("button"), "Button import failed");
assert(selected.has("input"), "Input import failed");

mkdirSync(root, { recursive: true });
mkdirSync(report, { recursive: true });

const provenance = [];

for (const [name, entry] of selected) {
  const destination = join(root, `${name}.tsx`);

  writeFileSync(destination, entry.output);

  for (const dependency of entry.packages) {
    dependencies.add(dependency);
  }

  provenance.push({
    component: name,
    repository: entry.item.project,
    sha: entry.item.sha,
    path: entry.item.path,
    sourceHash: hash(entry.source),
    importedHash: hash(entry.output),
    destination,
  });
}

const barrel = [
  'export * from "./providers/uai-provider";',
  'export { cn } from "./lib/utils";',
  ...[...selected.keys()]
    .sort()
    .map((name) => `export * from "./components/${name}";`),
].join("\n");

writeFileSync("packages/ui/src/index.ts", `${barrel}\n`);

writeFileSync(
  "packages/ui/provenance.json",
  JSON.stringify(provenance, null, 2) + "\n",
);

writeFileSync(
  join(report, "skipped.json"),
  JSON.stringify(skipped, null, 2) + "\n",
);

writeFileSync(
  join(report, "dependencies.json"),
  JSON.stringify([...dependencies].sort(), null, 2),
);

console.log(`IMPORTED: ${selected.size}`);
console.log(`SKIPPED CANDIDATES: ${skipped.length}`);

for (const [name, entry] of selected) {
  console.log(`${name}: ${entry.item.project}`);
}
