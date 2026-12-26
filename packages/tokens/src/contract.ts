import {
  componentColorTokens,
  componentDimensionTokens,
} from "./component-tokens";

export const colorTokens = [
  ...componentColorTokens,
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "destructive-foreground",
  "border",
  "input",
  "ring",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
  "sidebar",
  "sidebar-foreground",
  "sidebar-primary",
  "sidebar-primary-foreground",
  "sidebar-accent",
  "sidebar-accent-foreground",
  "sidebar-border",
  "sidebar-ring",
  "shadow-color",
] as const;

export const dimensionTokens = [
  ...componentDimensionTokens,
  "radius",
  "uai-control-height",
  "uai-control-padding",
  "uai-surface-padding",
  "spacing",
  "shadow-blur",
] as const;

export const typographyTokens = [
  "font-sans",
  "font-serif",
  "font-mono",
] as const;

export const signedDimensionTokens = [
  "tracking-normal",
  "shadow-offset-x",
  "shadow-offset-y",
  "shadow-spread",
] as const;

export const scalarTokens = ["shadow-opacity"] as const;

export const tokenNames = [
  ...colorTokens,
  ...dimensionTokens,
  ...typographyTokens,
  ...signedDimensionTokens,
  ...scalarTokens,
] as const;

export const consumers = [
  "mosaico",
  "x3",
  "jardim",
  "orb",
  "userscripts",
  "ladle",
] as const;

export type Consumer = (typeof consumers)[number];

export type ThemeMode = "light" | "dark";

export type ThemePreference = ThemeMode | "system";

export type TokenName = (typeof tokenNames)[number];

export type ThemeTokens = Partial<Record<TokenName, string>>;

export interface ThemeDocument {
  schemaVersion: 1;
  id: string;
  name: string;
  version: string;
  consumer: Consumer;
  styles: Record<ThemeMode, ThemeTokens>;
}

const knownTokens = new Set<string>(tokenNames);

const dimensions = new Set<string>(dimensionTokens);

const typography = new Set<string>(typographyTokens);
const signedDimensions = new Set<string>(signedDimensionTokens);

const safeColor =
  /^(?:#[\da-f]{3,8}|(?:oklch|oklab|rgb|rgba|hsl|hsla)\([\d.,%+\-/\s]+\)|transparent|currentColor)$/i;

const safeDimension = /^(?:0|(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em))$/;

const safeSignedDimension = /^(?:0|-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em))$/;

const safeScalar = /^(?:\d+(?:\.\d+)?|\.\d+)$/;

const safeFontFamily =
  /^(?:"[\p{L}\p{N} _-]+"|'[\p{L}\p{N} _-]+'|[\p{L}\p{N} _-]+)$/u;

function validFontStack(value: string): boolean {
  const families = value.split(",").map((family) => family.trim());

  return (
    families.length > 0 &&
    families.length <= 16 &&
    families.every((family) => safeFontFamily.test(family))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validToken(name: string, value: unknown): value is string {
  if (
    !knownTokens.has(name) ||
    typeof value !== "string" ||
    value.length > 128
  ) {
    return false;
  }

  const normalized = value.trim();

  if (typography.has(name)) {
    return validFontStack(normalized);
  }

  if (signedDimensions.has(name)) {
    return safeSignedDimension.test(normalized);
  }

  if (name === "shadow-opacity") {
    return (
      safeScalar.test(normalized) &&
      Number(normalized) >= 0 &&
      Number(normalized) <= 1
    );
  }

  const pattern = dimensions.has(name) ? safeDimension : safeColor;

  return pattern.test(normalized);
}

export function validateTokens(value: unknown): ThemeTokens {
  if (!isRecord(value)) {
    throw new Error("Invalid theme tokens");
  }

  const entries = Object.entries(value);

  for (const [name, token] of entries) {
    if (!validToken(name, token)) {
      throw new Error(`Invalid theme token: ${name}`);
    }
  }

  return Object.fromEntries(entries) as ThemeTokens;
}

function validateIdentity(value: Record<string, unknown>) {
  if (
    value.schemaVersion !== 1 ||
    typeof value.id !== "string" ||
    !/^[a-z0-9][a-z0-9-]{0,63}$/.test(value.id) ||
    typeof value.name !== "string" ||
    !value.name.trim() ||
    value.name.length > 100 ||
    typeof value.version !== "string" ||
    !/^\d+\.\d+\.\d+$/.test(value.version)
  ) {
    throw new Error("Invalid theme identity");
  }
}

function validateConsumer(value: unknown): Consumer {
  if (
    typeof value !== "string" ||
    !consumers.some((consumer) => consumer === value)
  ) {
    throw new Error("Invalid theme consumer");
  }

  return value as Consumer;
}

export function validateTheme(value: unknown): ThemeDocument {
  if (!isRecord(value)) {
    throw new Error("Invalid theme document");
  }

  validateIdentity(value);

  if (!isRecord(value.styles)) {
    throw new Error("Invalid theme styles");
  }

  return {
    schemaVersion: 1,
    id: value.id as string,
    name: value.name as string,
    version: value.version as string,
    consumer: validateConsumer(value.consumer),
    styles: {
      light: validateTokens(value.styles.light),
      dark: validateTokens(value.styles.dark),
    },
  };
}
