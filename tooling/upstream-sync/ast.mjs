import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";

const require = createRequire(
  new URL("../../packages/component-scanner/index.mjs", import.meta.url),
);

const ts = require("typescript-ast");

export function hash(source) {
  return createHash("sha256").update(source).digest("hex");
}

export function parse(source, filename = "component.tsx") {
  const ast = ts.createSourceFile(
    filename,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

  assert.equal(ast.parseDiagnostics.length, 0, `Invalid syntax: ${filename}`);

  return ast;
}

function fingerprintNode(node, ast) {
  const children = node.getChildren(ast);

  if (!children.length) {
    return [node.kind, node.getText(ast)];
  }

  return [node.kind, ...children.map((child) => fingerprintNode(child, ast))];
}

export function fingerprint(source) {
  const ast = parse(source);

  return hash(JSON.stringify(fingerprintNode(ast, ast)));
}

function declarationName(node, ast) {
  if (!node.name) return null;

  return node.name.getText(ast);
}

function importKey(node) {
  return `import:${node.moduleSpecifier.text}`;
}

function variableKey(node, ast) {
  const names = node.declarationList.declarations.map((item) =>
    item.name.getText(ast),
  );

  return `variables:${names.join(",")}`;
}

function exportKey(node) {
  if (node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
    return `export-from:${node.moduleSpecifier.text}`;
  }

  return "export:local";
}

function directiveKey(node) {
  if (ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression)) {
    return `directive:${node.expression.text}`;
  }

  return null;
}

function statementKey(node, ast) {
  if (ts.isImportDeclaration(node)) {
    return importKey(node);
  }

  if (ts.isVariableStatement(node)) {
    return variableKey(node, ast);
  }

  if (ts.isExportDeclaration(node)) {
    return exportKey(node);
  }

  if (ts.isExportAssignment(node)) {
    return "export:default";
  }

  const directive = directiveKey(node);

  if (directive) return directive;

  const name = declarationName(node, ast);

  if (name) {
    return `${ts.SyntaxKind[node.kind]}:${name}`;
  }

  return null;
}

export function indexSource(source) {
  const ast = parse(source);
  const units = new Map();
  const issues = [];

  for (const node of ast.statements) {
    const key = statementKey(node, ast);

    if (!key) {
      issues.push({
        kind: "unsupported-statement",
        syntax: ts.SyntaxKind[node.kind],
      });

      continue;
    }

    if (units.has(key)) {
      issues.push({
        kind: "ambiguous-statement",
        key,
      });

      continue;
    }

    units.set(key, {
      key,
      text: node.getFullText(ast),
      fingerprint: hash(JSON.stringify(fingerprintNode(node, ast))),
    });
  }

  const trailing = source.slice(ast.statements.end);

  return {
    units,
    issues,
    trailing,
  };
}
