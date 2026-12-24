import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript-ast";

test("shared UI client directives precede imports", () => {
  const directory = new URL("../ui/src/components/", import.meta.url);

  const files = readdirSync(directory).filter((name) => name.endsWith(".tsx"));

  assert(files.length >= 33);

  for (const name of files) {
    const source = readFileSync(new URL(name, directory), "utf8");

    const ast = ts.createSourceFile(
      name,
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );

    let inPrologue = true;

    for (const node of ast.statements) {
      const directive =
        ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression);

      if (!directive) {
        inPrologue = false;
        continue;
      }

      if (node.expression.text === "use client") {
        assert(inPrologue, `${name}: misplaced directive`);
      }
    }
  }
});
