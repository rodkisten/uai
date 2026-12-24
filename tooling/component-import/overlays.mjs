import { normalizeClientDirective } from "./directives.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, join } from "node:path";

const require = createRequire(
  join(process.cwd(), "packages/component-scanner/index.mjs"),
);

const ts = require("typescript-ast");

const [audit, report] = process.argv.slice(2);

assert(audit && report);

const staged = JSON.parse(readFileSync(join(audit, "staged.json"), "utf8"));

const provenancePath = "packages/ui/provenance.json";

const provenance = JSON.parse(readFileSync(provenancePath, "utf8"));

const root = "packages/ui/src/components";

const targets = [
  "dialog",
  "popover",
  "sheet",
  "select",
  "tooltip",
  "hover-card",
  "dropdown-menu",
  "context-menu",
];

const available = new Set([
  ...provenance.map((item) => item.component),
  ...targets,
]);

const dependencies = new Set();
const skipped = [];
const imported = new Map();

function hash(source) {
  return createHash("sha256").update(source).digest("hex");
}

function parse(name, source) {
  const ast = ts.createSourceFile(
    `${name}.tsx`,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

  assert.equal(ast.parseDiagnostics.length, 0);

  return ast;
}

function snapshot(item) {
  const paths = [
    item.destination,
    item.snapshot,
    join(audit, "sources", item.project, item.sha, item.path),
  ].filter(Boolean);

  for (const path of paths) {
    try {
      return readFileSync(path, "utf8");
    } catch {
      continue;
    }
  }

  throw new Error(`Missing snapshot: ${item.path}`);
}

function rank(item) {
  if (item.path.includes("apps/studio/")) return 0;
  if (item.path.includes("apps/x3/")) return 1;

  return 2;
}

function packageName(specifier) {
  return specifier.startsWith("@")
    ? specifier.split("/").slice(0, 2).join("/")
    : specifier.split("/")[0];
}

function resolveModule(specifier) {
  if (specifier === "cn" || /(?:\/|^)(?:utils|cn)$/.test(specifier)) {
    return "../lib/utils";
  }

  if (
    !specifier.startsWith(".") &&
    !specifier.startsWith("@/") &&
    !specifier.startsWith("#")
  ) {
    return specifier;
  }

  const name = basename(specifier).replace(/\.(?:tsx?|jsx?)$/, "");

  assert(available.has(name), `Unresolved import: ${specifier}`);

  return `./${name}`;
}

function applyEdits(source, edits) {
  let previous = source.length;

  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    assert(edit.end <= previous);

    source = source.slice(0, edit.start) + edit.value + source.slice(edit.end);

    previous = edit.start;
  }

  return source;
}

function rewriteImports(name, source) {
  const ast = parse(name, source);
  const edits = [];
  const packages = new Set();
  const local = new Set();

  for (const node of ast.statements) {
    if (!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node)) {
      continue;
    }

    const module = node.moduleSpecifier;

    if (!module || !ts.isStringLiteral(module)) {
      continue;
    }

    const before = module.text;

    if (before.endsWith("/portal-container")) {
      edits.push({
        start: node.getStart(ast),
        end: node.getEnd(),
        value: "",
      });

      continue;
    }

    const after = resolveModule(before);

    if (after.startsWith("./")) {
      local.add(after.slice(2));
    } else if (!after.startsWith(".")) {
      packages.add(packageName(after));
    }

    if (before !== after) {
      edits.push({
        start: module.getStart(ast),
        end: module.getEnd(),
        value: JSON.stringify(after),
      });
    }
  }

  return {
    output: applyEdits(source, edits),
    packages,
    local,
  };
}

function isPortal(node, ast) {
  return (
    (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
    node.tagName.getText(ast).endsWith(".Portal")
  );
}

function owningFunction(node) {
  let current = node.parent;

  while (current) {
    if (ts.isFunctionDeclaration(current)) {
      return current;
    }

    current = current.parent;
  }

  throw new Error("Portal without owning component");
}

function portalEdit(node, ast) {
  const attributes = node.attributes.properties;

  const existing = attributes.find(
    (attribute) =>
      ts.isJsxAttribute(attribute) &&
      attribute.name.getText(ast) === "container",
  );

  if (existing) {
    assert(
      existing.getText(ast).includes("getX3PortalContainer"),
      "Existing custom portal container needs review",
    );

    return {
      start: existing.getStart(ast),
      end: existing.getEnd(),
      value: "container={uaiPortalContainer}",
    };
  }

  return {
    start: node.tagName.getEnd(),
    end: node.tagName.getEnd(),
    value: " container={uaiPortalContainer}",
  };
}

function insertAfterDirectives(name, source, statement) {
  const ast = parse(name, source);
  let offset = 0;

  for (const node of ast.statements) {
    if (
      !ts.isExpressionStatement(node) ||
      !ts.isStringLiteral(node.expression)
    ) {
      break;
    }

    offset = node.getEnd();
  }

  return (
    source.slice(0, offset) + "\\n" + statement + "\\n" + source.slice(offset)
  );
}

function rewritePortals(name, source) {
  source = normalizeClientDirective(name, source);
  const ast = parse(name, source);
  const edits = [];
  const owners = new Set();

  function visit(node) {
    if (isPortal(node, ast)) {
      const owner = owningFunction(node);

      assert(owner.body, "Portal component has no body");

      owners.add(owner);

      edits.push(portalEdit(node, ast));
    }

    ts.forEachChild(node, visit);
  }

  visit(ast);

  for (const owner of owners) {
    edits.push({
      start: owner.body.getStart(ast) + 1,
      end: owner.body.getStart(ast) + 1,
      value: "\n  const uaiPortalContainer = " + "useUaiPortalContainer();\n",
    });
  }

  let output = applyEdits(source, edits);

  if (owners.size) {
    output = insertAfterDirectives(
      name,
      output,
      'import { useUaiPortalContainer } from "../providers/uai-provider";',
    );
  }

  assert(!output.includes("getX3PortalContainer"));

  parse(name, output);

  return {
    output,
    portals: owners.size,
  };
}

function prepare(name, item) {
  const source = snapshot(item);
  const rewritten = rewriteImports(name, source);
  const portals = rewritePortals(name, rewritten.output);

  return {
    item,
    source,
    ...rewritten,
    ...portals,
  };
}

for (const name of targets) {
  const candidates = staged
    .filter((item) => item.component === name)
    .filter((item) => item.project === "mosaico")
    .sort((a, b) => rank(a) - rank(b));

  for (const item of candidates) {
    try {
      imported.set(name, prepare(name, item));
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

const existing = new Set(provenance.map((item) => item.component));

for (const [name, entry] of imported) {
  for (const dependency of entry.local) {
    assert(
      existing.has(dependency) || imported.has(dependency),
      `${name}: missing ${dependency}`,
    );
  }
}

assert(imported.has("dialog"));
assert(imported.has("popover"));

for (const [name, entry] of imported) {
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
    portalComponents: entry.portals,
  });

  console.log(`IMPORTED: ${name} / portals=${entry.portals}`);
}

const names = [...new Set(provenance.map((item) => item.component))].sort();

writeFileSync(
  "packages/ui/src/index.ts",
  [
    'export * from "./providers/uai-provider";',
    'export { cn } from "./lib/utils";',
    ...names.map((name) => `export * from "./components/${name}";`),
    "",
  ].join("\n"),
);

writeFileSync(provenancePath, JSON.stringify(provenance, null, 2) + "\n");

writeFileSync(
  join(report, "overlay-dependencies.json"),
  JSON.stringify([...dependencies].sort(), null, 2),
);

writeFileSync(
  join(report, "overlay-skipped.json"),
  JSON.stringify(skipped, null, 2),
);

console.log(`OVERLAYS: ${imported.size}`);
console.log(`SKIPPED CANDIDATES: ${skipped.length}`);
