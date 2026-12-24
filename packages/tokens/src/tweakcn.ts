import {
  tokenNames,
  validateTheme,
  validateTokens,
  type Consumer,
  type ThemeDocument,
  type ThemeMode,
  type ThemeTokens,
} from "./contract";

export interface ImportIdentity {
  id: string;
  name: string;
  version: string;
  consumer: Consumer;
}

export interface ImportIssue {
  mode: ThemeMode;
  token: string;
  reason: "unsupported" | "invalid" | "duplicate";
}

export interface ThemeImportResult {
  theme: ThemeDocument;
  issues: ImportIssue[];
}

const supported = new Set<string>(tokenNames);

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Expected a theme object");
  }

  return value as Record<string, unknown>;
}

function normalizeToken(name: string): string {
  return name.trim().replace(/^--/, "");
}

function importMode(
  mode: ThemeMode,
  input: unknown,
  issues: ImportIssue[],
): ThemeTokens {
  const accepted: Record<string, string> = {};

  for (const [rawName, value] of Object.entries(asRecord(input))) {
    const token = normalizeToken(rawName);

    if (!supported.has(token)) {
      issues.push({
        mode,
        token,
        reason: "unsupported",
      });

      continue;
    }

    if (Object.hasOwn(accepted, token)) {
      issues.push({
        mode,
        token,
        reason: "duplicate",
      });

      continue;
    }

    try {
      const validated = validateTokens({
        [token]: value,
      });

      Object.assign(accepted, validated);
    } catch {
      issues.push({
        mode,
        token,
        reason: "invalid",
      });
    }
  }

  return validateTokens(accepted);
}

export function importTweakcnStyles(
  input: unknown,
  identity: ImportIdentity,
): ThemeImportResult {
  const styles = asRecord(input);
  const issues: ImportIssue[] = [];

  const theme = validateTheme({
    schemaVersion: 1,
    ...identity,
    styles: {
      light: importMode("light", styles.light, issues),
      dark: importMode("dark", styles.dark, issues),
    },
  });

  return { theme, issues };
}
