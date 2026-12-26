import { deriveShadowTokens } from "./shadows";
import {
  validateTheme,
  validateTokens,
  type ThemeDocument,
  type ThemeMode,
  type ThemeTokens,
} from "./contract";

export function compileDeclarations(tokens: ThemeTokens): string {
  const valid = validateTokens(tokens);

  return Object.entries({
    ...valid,
    ...deriveShadowTokens(valid),
  })
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, value]) => `--${name}: ${value.trim()};`)
    .join("\n");
}

export function compileTheme(input: ThemeDocument, mode: ThemeMode): string {
  const theme = validateTheme(input);

  return compileDeclarations(theme.styles[mode]);
}

export function compileThemeStylesheet(input: ThemeDocument): string {
  const theme = validateTheme(input);

  const selector = `[data-uai-consumer="${theme.consumer}"]`;

  const light = compileTheme(theme, "light");
  const dark = compileTheme(theme, "dark");

  return [
    `${selector}[data-uai-theme="light"] {`,
    light,
    "}",
    `${selector}[data-uai-theme="dark"] {`,
    dark,
    "}",
    `:host(${selector}[data-uai-theme="light"]) {`,
    light,
    "}",
    `:host(${selector}[data-uai-theme="dark"]) {`,
    dark,
    "}",
  ].join("\n");
}
