import ts from "typescript-ast";

function parse(filename, source) {
  return ts.createSourceFile(
    filename,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
}

function documentation(node) {
  return ts
    .getJSDocCommentsAndTags(node)
    .map((item) => item.comment)
    .filter((item) => typeof item === "string")
    .join("\n");
}

function literalOptions(type) {
  if (!type) return [];

  const types = ts.isUnionTypeNode(type) ? type.types : [type];

  return types.flatMap((item) => {
    if (!ts.isLiteralTypeNode(item)) return [];

    if (ts.isStringLiteral(item.literal)) {
      return [item.literal.text];
    }

    return [];
  });
}

function describeProperty(node, ast) {
  return {
    name: node.name.getText(ast),
    type: node.type?.getText(ast) ?? "unknown",
    required: !node.questionToken,
    description: documentation(node),
    options: literalOptions(node.type),
  };
}

function isExported(node) {
  return (
    ts.canHaveModifiers(node) &&
    ts
      .getModifiers(node)
      ?.some((item) => item.kind === ts.SyntaxKind.ExportKeyword)
  );
}

function describeContract(node, ast) {
  const members = ts.isInterfaceDeclaration(node)
    ? node.members
    : ts.isTypeLiteralNode(node.type)
      ? node.type.members
      : [];

  return {
    name: node.name.text,
    description: documentation(node),
    properties: members
      .filter(ts.isPropertySignature)
      .map((member) => describeProperty(member, ast)),
  };
}

function collectDefaults(node, ast) {
  const defaults = {};

  for (const parameter of node.parameters) {
    if (!ts.isObjectBindingPattern(parameter.name)) {
      continue;
    }

    for (const element of parameter.name.elements) {
      if (!element.initializer) continue;

      const name = (element.propertyName ?? element.name).getText(ast);

      defaults[name] = element.initializer.getText(ast);
    }
  }

  return defaults;
}

export function scanProps(filename, source) {
  const ast = parse(filename, source);
  const contracts = [];
  const components = [];

  for (const node of ast.statements) {
    if (
      isExported(node) &&
      (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node))
    ) {
      contracts.push(describeContract(node, ast));
    }

    if (
      ts.isFunctionDeclaration(node) &&
      node.name &&
      /^[A-Z]/.test(node.name.text)
    ) {
      components.push({
        name: node.name.text,
        description: documentation(node),
        parameters: node.parameters.map((parameter) => ({
          type: parameter.type?.getText(ast) ?? "unknown",
        })),
        defaults: collectDefaults(node, ast),
      });
    }
  }

  return { contracts, components };
}
