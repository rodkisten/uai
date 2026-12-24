import {
  tokenNames,
  validateTheme,
  type ThemeDocument,
  type ThemeMode,
  type TokenName,
} from "./contract";

export interface TokenChange {
  mode: ThemeMode;
  token: TokenName;
  previous: string | null;
  next: string | null;
}

export function diffThemes(
  previous: ThemeDocument,
  next: ThemeDocument,
): TokenChange[] {
  const before = validateTheme(previous);
  const after = validateTheme(next);

  if (before.consumer !== after.consumer) {
    throw new Error("Cannot compare different consumers");
  }

  const changes: TokenChange[] = [];

  for (const mode of ["light", "dark"] as const) {
    for (const token of tokenNames) {
      const left = before.styles[mode][token] ?? null;

      const right = after.styles[mode][token] ?? null;

      if (left !== right) {
        changes.push({
          mode,
          token,
          previous: left,
          next: right,
        });
      }
    }
  }

  return changes;
}
