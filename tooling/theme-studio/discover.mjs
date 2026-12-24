import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const require = createRequire(
  new URL("../../packages/component-scanner/index.mjs", import.meta.url),
);

const ts = require("typescript-ast");

const repository = resolve(process.argv[2]);
const output = resolve(process.argv[3]);

function git(args) {
  return execFileSync("git", ["-C", repository, ...args], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
}

const sha = git(["rev-parse", "HEAD"]).trim();

const paths = git(["ls-tree", "-r", "--name-only", sha])
  .split("\n")
  .filter(Boolean);

function relevant(path) {
  return (
    /\.(ts|tsx)$/.test(path) &&
    /theme|editor|preview|preset|export|store/i.test(path) &&
    !path.includes(".test.") &&
    !path.includes(".spec.")
  );
}

function exportedNames(ast) {
  const names = [];

  for (const node of ast.statements) {
    if (!ts.canHaveModifiers(node)) continue;

    const exported = ts
      .getModifiers(node)
      ?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);

    if (!exported) continue;

    if (node.name) {
      names.push(node.name.getText(ast));
    }

    if (ts.isVariableStatement(node)) {
      for (const declaration of node.declarationList.declarations) {
        names.push(declaration.name.getText(ast));
      }
    }
  }

  return names;
}

function inspect(path) {
  const source = git(["show", `${sha}:${path}`]);

  const ast = ts.createSourceFile(
    path,
    source,
    ts.ScriptTarget.Latest,
    true,
    path.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  const imports = ast.statements
    .filter(ts.isImportDeclaration)
    .map((node) => node.moduleSpecifier.text);

  return {
    path,
    exports: exportedNames(ast),
    imports,
    parseDiagnostics: ast.parseDiagnostics.length,
  };
}

const modules = paths.filter(relevant).map(inspect);

const report = {
  schemaVersion: 1,
  repository: "rodkisten/tweakcn",
  sha,
  modules,
};

writeFileSync(
  join(output, "tweakcn-integration.json"),
  JSON.stringify(report, null, 2) + "\n",
);

console.log(`TWEAKCN MODULES: ${modules.length}`);

console.log(
  `EXPORTED SYMBOLS: ${modules.reduce(
    (count, module) => count + module.exports.length,
    0,
  )}`,
);

console.log("TWEAKCN SOURCE WRITES: 0");
