import { createHash } from "node:crypto";
import ts from "typescript-ast";

/**
 * @param {string} value
 */
export function hash(value) {
  return createHash("sha256").update(value).digest("hex");
}

function createMetadata() {
  return {
    imports: new Set(),
    exports: new Set(),
    components: new Set(),
    props: new Set(),
    tokens: new Set(),
    primitives: new Set(),
    variants: new Map(),
    portalCalls: new Set(),
    structure: /** @type {(string | number)[]} */ ([]),
  };
}

/** @typedef {ReturnType<typeof createMetadata>} Metadata */

/**
 * @param {ts.Node} node
 * @param {ts.SourceFile} ast
 * @param {Metadata} metadata
 */
function collectImport(node, ast, metadata) {
  if (!ts.isImportDeclaration(node)) return;

  const name = node.moduleSpecifier.getText(ast);
  const specifier = name.slice(1, -1);

  metadata.imports.add(specifier);

  if (specifier.startsWith("@radix-ui/") || specifier.startsWith("@base-ui/")) {
    metadata.primitives.add(specifier);
  }
}

/**
 * @param {ts.Node} node
 * @param {Metadata} metadata
 */
function collectNamedExports(node, metadata) {
  if (!ts.isExportDeclaration(node)) return;

  if (!node.exportClause || !ts.isNamedExports(node.exportClause)) {
    return;
  }

  for (const element of node.exportClause.elements) {
    metadata.exports.add(element.name.text);
  }
}

/**
 * @param {ts.Node} node
 * @param {Metadata} metadata
 */
function collectDeclaration(node, metadata) {
  if (!ts.isFunctionDeclaration(node) && !ts.isVariableDeclaration(node)) {
    return;
  }

  if (!node.name || !ts.isIdentifier(node.name)) return;

  const name = node.name.text;

  if (/^[A-Z]/.test(name)) {
    metadata.components.add(name);
  }

  const declaration = ts.isVariableDeclaration(node)
    ? node.parent.parent
    : node;

  if (
    ts.canHaveModifiers(declaration) &&
    ts
      .getModifiers(declaration)
      ?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
  ) {
    metadata.exports.add(name);
  }
}

/**
 * @param {ts.Node} node
 * @param {ts.SourceFile} ast
 * @param {Metadata} metadata
 */
function collectProps(node, ast, metadata) {
  if (!ts.isParameter(node) || !ts.isObjectBindingPattern(node.name)) {
    return;
  }

  for (const element of node.name.elements) {
    metadata.props.add((element.propertyName ?? element.name).getText(ast));
  }
}

/**
 * @param {ts.ObjectLiteralExpression} object
 * @param {ts.SourceFile} ast
 * @param {Metadata} metadata
 */
function collectVariants(object, ast, metadata) {
  for (const property of object.properties) {
    if (
      !ts.isPropertyAssignment(property) ||
      property.name.getText(ast) !== "variants" ||
      !ts.isObjectLiteralExpression(property.initializer)
    ) {
      continue;
    }

    for (const variant of property.initializer.properties) {
      if (
        !ts.isPropertyAssignment(variant) ||
        !ts.isObjectLiteralExpression(variant.initializer)
      ) {
        continue;
      }

      metadata.variants.set(
        variant.name.getText(ast),
        variant.initializer.properties.map(
          (item) => item.name?.getText(ast) ?? "",
        ),
      );
    }
  }
}

/**
 * @param {ts.Node} node
 * @param {ts.SourceFile} ast
 * @param {Metadata} metadata
 */
function collectCall(node, ast, metadata) {
  if (!ts.isCallExpression(node)) return;

  const name = node.expression.getText(ast);

  if (/portalcontainer|createportal/i.test(name)) {
    metadata.portalCalls.add(name);
  }

  const config = node.arguments[1];

  if (name === "cva" && config && ts.isObjectLiteralExpression(config)) {
    collectVariants(config, ast, metadata);
  }
}

/**
 * @param {ts.Node} node
 * @param {Metadata} metadata
 */
function collectFingerprint(node, metadata) {
  metadata.structure.push(node.kind);

  if (
    ts.isIdentifier(node) ||
    ts.isStringLiteralLike(node) ||
    ts.isNumericLiteral(node)
  ) {
    metadata.structure.push(node.text);
  }
}

/**
 * @param {string} filename
 * @param {string} source
 */
export function scanComponent(filename, source) {
  const ast = ts.createSourceFile(
    filename,
    source,
    ts.ScriptTarget.Latest,
    true,
    filename.endsWith(".jsx") ? ts.ScriptKind.JSX : ts.ScriptKind.TSX,
  );

  const metadata = createMetadata();

  /**
   * @param {ts.Node} node
   */
  function visit(node) {
    collectImport(node, ast, metadata);
    collectNamedExports(node, metadata);
    collectDeclaration(node, metadata);
    collectProps(node, ast, metadata);
    collectCall(node, ast, metadata);
    collectFingerprint(node, metadata);

    ts.forEachChild(node, visit);
  }

  visit(ast);

  for (const match of source.matchAll(/--[\w-]+/g)) {
    metadata.tokens.add(match[0]);
  }

  return {
    filename,
    sourceHash: hash(source),
    astHash: hash(JSON.stringify(metadata.structure)),
    imports: [...metadata.imports].sort(),
    exports: [...metadata.exports].sort(),
    components: [...metadata.components].sort(),
    props: [...metadata.props].sort(),
    tokens: [...metadata.tokens].sort(),
    primitives: [...metadata.primitives].sort(),
    variants: Object.fromEntries(metadata.variants),
    portalCalls: [...metadata.portalCalls].sort(),
  };
}
