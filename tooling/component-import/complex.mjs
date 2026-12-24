import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join, resolve } from "node:path";

const require = createRequire(
  new URL("../../packages/component-scanner/index.mjs", import.meta.url),
);

const ts = require("typescript-ast");

const targets = ["code-editor", "file-tree", "object-inspector", "schema-form"];

const registry = resolve("registry/components");
const destination = "packages/ui/src/components";
const provenancePath = "packages/ui/provenance.json";

const provenance = JSON.parse(readFileSync(provenancePath, "utf8"));

const imported = new Map();
const dependencies = new Set();

const sha = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();

function hash(source) {
  return createHash("sha256").update(source).digest("hex");
}

function parse(path, source) {
  const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);

  assert.equal(ast.parseDiagnostics.length, 0, path);

  return ast;
}

function resolveLocal(path, specifier) {
  const base = resolve(dirname(path), specifier);

  for (const candidate of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, "index.ts"),
    join(base, "index.tsx"),
  ]) {
    if (existsSync(candidate) && /\.(ts|tsx)$/.test(candidate)) {
      assert(
        candidate.startsWith(registry + "/"),
        `External registry dependency: ${candidate}`,
      );

      return candidate;
    }
  }

  throw new Error(`Missing dependency: ${path}: ${specifier}`);
}

function externalPackage(specifier) {
  const parts = specifier.split("/");

  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

function rewriteModule(path, specifier) {
  if (specifier === "@/lib/utils" || specifier === "cn") {
    return "../lib/utils";
  }

  if (specifier.startsWith("@/components/ui/")) {
    const name = basename(specifier);

    assert(
      existsSync(join(destination, `${name}.tsx`)),
      `Missing shared primitive: ${name}`,
    );

    return `./${name}`;
  }

  if (specifier.startsWith(".")) {
    const local = resolveLocal(path, specifier);

    collect(local);

    return "./" + basename(local).replace(/\.(ts|tsx)$/, "");
  }

  assert(
    !specifier.startsWith("@/") && !specifier.startsWith("#"),
    `Unresolved alias: ${specifier}`,
  );

  dependencies.add(externalPackage(specifier));

  return specifier;
}

function moduleSpecifier(node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    return node.moduleSpecifier;
  }

  return undefined;
}

function rewrite(path, source) {
  const ast = parse(path, source);
  const edits = [];

  for (const node of ast.statements) {
    const module = moduleSpecifier(node);

    if (!module || !ts.isStringLiteral(module)) {
      continue;
    }

    const specifier = rewriteModule(path, module.text);

    if (specifier !== module.text) {
      edits.push({
        start: module.getStart(ast),
        end: module.getEnd(),
        value: JSON.stringify(specifier),
      });
    }
  }

  let output = source;

  for (const edit of edits.reverse()) {
    output = output.slice(0, edit.start) + edit.value + output.slice(edit.end);
  }

  parse(path, output);

  return output;
}

function collect(path) {
  if (imported.has(path)) return;

  const source = readFileSync(path, "utf8");

  imported.set(path, {
    source,
    output: "",
  });

  imported.get(path).output = rewrite(path, source);
}

for (const name of targets) {
  collect(join(registry, `${name}.tsx`));
}

const filenames = new Set();

for (const path of imported.keys()) {
  const name = basename(path);

  assert(!filenames.has(name), `Dependency filename collision: ${name}`);

  filenames.add(name);

  const target = join(destination, name);

  if (existsSync(target)) {
    assert.equal(
      readFileSync(target, "utf8"),
      imported.get(path).output,
      `Existing destination differs: ${target}`,
    );
  }
}

for (const [path, entry] of imported) {
  const target = join(destination, basename(path));

  writeFileSync(target, entry.output);

  console.log(`IMPORTED: ${basename(path)}`);
}

for (const name of targets) {
  const path = join(registry, `${name}.tsx`);
  const entry = imported.get(path);

  assert(
    !provenance.some((item) => item.component === name),
    `Duplicate provenance: ${name}`,
  );

  provenance.push({
    component: name,
    repository: "uai",
    sha,
    path: `registry/components/${name}.tsx`,
    sourceHash: hash(entry.source),
    importedHash: hash(entry.output),
    destination: join(destination, `${name}.tsx`),
  });
}

writeFileSync(provenancePath, JSON.stringify(provenance, null, 2) + "\n");

const index = "packages/ui/src/index.ts";

let barrel = readFileSync(index, "utf8");

for (const name of targets) {
  const statement = `export * from "./components/${name}";`;

  if (!barrel.includes(statement)) {
    barrel += statement + "\n";
  }
}

writeFileSync(index, barrel);

writeFileSync(
  process.argv[2],
  JSON.stringify(
    {
      dependencies: [...dependencies].sort(),
      files: [...imported.keys()].map((path) => ({
        source: path,
        destination: join(destination, basename(path)),
        sourceHash: hash(imported.get(path).source),
      })),
    },
    null,
    2,
  ),
);

console.log(`COMPLEX COMPONENTS: ${targets.length}`);
console.log(`DEPENDENCY FILES: ${imported.size}`);
