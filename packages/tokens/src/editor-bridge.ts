import { validateTheme, type ThemeDocument, type ThemeMode } from "./contract";
import { importTweakcnStyles } from "./tweakcn";
import { diffThemes } from "./diff";

export type EditorStyles = Record<ThemeMode, Record<string, string>>;

export function exportEditorStyles(input: ThemeDocument): EditorStyles {
  const theme = validateTheme(input);

  return {
    light: { ...theme.styles.light },
    dark: { ...theme.styles.dark },
  };
}

export function mergeEditorStyles(
  input: ThemeDocument,
  current: EditorStyles,
): EditorStyles {
  const exported = exportEditorStyles(input);

  return {
    light: {
      ...current.light,
      ...exported.light,
    },
    dark: {
      ...current.dark,
      ...exported.dark,
    },
  };
}

export function applyEditorStyles(previous: ThemeDocument, styles: unknown) {
  const base = validateTheme(previous);

  const result = importTweakcnStyles(styles, {
    id: base.id,
    name: base.name,
    version: base.version,
    consumer: base.consumer,
  });

  const theme = validateTheme({
    ...base,
    styles: {
      light: {
        ...base.styles.light,
        ...result.theme.styles.light,
      },
      dark: {
        ...base.styles.dark,
        ...result.theme.styles.dark,
      },
    },
  });

  const changes = diffThemes(base, theme);

  return {
    theme,
    issues: result.issues,
    changes,
    dirty: changes.length > 0,
  };
}

export function nextThemeVersion(
  current: string,
  release: "patch" | "minor" | "major" = "patch",
): string {
  if (!/^\d+\.\d+\.\d+$/.test(current)) {
    throw new Error("Invalid theme version");
  }

  const [major, minor, patch] = current.split(".").map(Number);

  if (![major, minor, patch].every(Number.isSafeInteger)) {
    throw new Error("Unsafe theme version");
  }

  const next =
    release === "major"
      ? [major + 1, 0, 0]
      : release === "minor"
        ? [major, minor + 1, 0]
        : [major, minor, patch + 1];

  if (!next.every(Number.isSafeInteger)) {
    throw new Error("Theme version overflow");
  }

  return next.join(".");
}
