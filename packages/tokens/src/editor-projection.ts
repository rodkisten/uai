import {
  tokenNames,
  validateTheme,
  type ThemeDocument,
  type ThemeMode,
} from "./contract";
import {
  applyEditorStyles,
  mergeEditorStyles,
  type EditorStyles,
} from "./editor-bridge";
import { diffThemes } from "./diff";

const modes = ["light", "dark"] as const;

export interface EditorProjection {
  document: ThemeDocument;
  materialized: EditorStyles;
}

export function createEditorProjection(
  document: ThemeDocument,
  defaults: EditorStyles,
): EditorProjection {
  const validated = validateTheme(document);

  return {
    document: validated,
    materialized: mergeEditorStyles(validated, defaults),
  };
}

function readMode(input: unknown, mode: ThemeMode): Record<string, unknown> {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid editor styles");
  }

  const value = (input as Record<string, unknown>)[mode];

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Invalid editor mode: ${mode}`);
  }

  return value as Record<string, unknown>;
}

export function projectEditorChanges(
  projection: EditorProjection,
  current: unknown,
) {
  const changed: Record<ThemeMode, Record<string, unknown>> = {
    light: {},
    dark: {},
  };

  for (const mode of modes) {
    const values = readMode(current, mode);

    for (const [token, value] of Object.entries(values)) {
      if (
        !Object.hasOwn(projection.materialized[mode], token) ||
        value !== projection.materialized[mode][token]
      ) {
        changed[mode][token] = value;
      }
    }
  }

  const result = applyEditorStyles(projection.document, changed);

  const changes = diffThemes(projection.document, result.theme);

  return {
    ...result,
    changes,
    dirty: changes.length > 0,
    diagnostics: {
      supportedTokens: tokenNames.length,
      unsupported: result.issues.filter(
        (issue) => issue.reason === "unsupported",
      ),
      invalid: result.issues.filter((issue) => issue.reason === "invalid"),
      duplicate: result.issues.filter((issue) => issue.reason === "duplicate"),
    },
  };
}
