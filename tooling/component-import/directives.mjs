import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(
  new URL("../../packages/component-scanner/index.mjs", import.meta.url),
);

const ts = require("typescript-ast");

function parse(name, source) {
  const ast = ts.createSourceFile(
    name,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

  assert.equal(ast.parseDiagnostics.length, 0, `${name}: invalid syntax`);

  return ast;
}

function unwrap(expression) {
  while (ts.isParenthesizedExpression(expression)) {
    expression = expression.expression;
  }

  return expression;
}

function isClientDirective(node) {
  if (!ts.isExpressionStatement(node)) {
    return false;
  }

  const expression = unwrap(node.expression);

  return ts.isStringLiteral(expression) && expression.text === "use client";
}

function isCanonical(ast, directives) {
  return (
    directives.length === 1 &&
    directives[0] === ast.statements[0] &&
    ts.isStringLiteral(directives[0].expression)
  );
}

function removeDirectives(source, ast, directives) {
  let output = source;

  for (const node of [...directives].reverse()) {
    output = output.slice(0, node.getStart(ast)) + output.slice(node.getEnd());
  }

  return output;
}

export function normalizeClientDirective(name, source) {
  const ast = parse(name, source);
  const directives = ast.statements.filter(isClientDirective);

  if (!directives.length || isCanonical(ast, directives)) {
    return source;
  }

  const body = removeDirectives(source, ast, directives).trim();

  const output = body ? '"use client";\n\n' + body + "\n" : '"use client";\n';

  const result = parse(name, output);
  const first = result.statements[0];

  assert(isClientDirective(first));
  assert(ts.isStringLiteral(first.expression));

  return output;
}
