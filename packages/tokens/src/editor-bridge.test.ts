import { describe, expect, it } from "vitest";
import {
  applyEditorStyles,
  exportEditorStyles,
  mergeEditorStyles,
  nextThemeVersion,
} from "./editor-bridge";
import { createConsumerTheme } from "./presets";

describe("editor bridge", () => {
  it("round trips supported tokens", () => {
    const theme = createConsumerTheme("ladle");

    const result = applyEditorStyles(theme, exportEditorStyles(theme));

    expect(result.theme).toEqual(theme);
    expect(result.dirty).toBe(false);
    expect(result.changes).toEqual([]);
  });

  it("does not mutate the original theme", () => {
    const theme = createConsumerTheme("ladle");
    const original = structuredClone(theme);

    const styles = exportEditorStyles(theme);

    styles.light.primary = "#123456";

    const result = applyEditorStyles(theme, styles);

    expect(theme).toEqual(original);
    expect(result.dirty).toBe(true);
    expect(result.theme.styles.light.primary).toBe("#123456");
  });

  it("preserves tokens omitted by partial edits", () => {
    const theme = createConsumerTheme("ladle");

    const result = applyEditorStyles(theme, {
      light: { primary: "#123456" },
      dark: {},
    });

    expect(result.theme.styles.dark).toEqual(theme.styles.dark);

    expect(result.theme.styles.light.background).toBe(
      theme.styles.light.background,
    );
  });

  it("preserves consumer identity", () => {
    const theme = createConsumerTheme("x3");

    const result = applyEditorStyles(theme, {
      light: { primary: "#123456" },
      dark: {},
    });

    expect(result.theme.consumer).toBe("x3");
    expect(result.theme.id).toBe(theme.id);
    expect(result.theme.version).toBe(theme.version);
  });

  it("reports unsupported editor tokens", () => {
    const theme = createConsumerTheme("ladle");

    const result = applyEditorStyles(theme, {
      light: {
        "unknown-token": "hello",
      },
      dark: {},
    });

    expect(result.issues).toHaveLength(1);
    expect(result.dirty).toBe(false);
  });

  it("preserves unsupported Tweakcn settings on export", () => {
    const theme = createConsumerTheme("ladle");

    const styles = mergeEditorStyles(theme, {
      light: {
        "font-sans": "Inter",
      },
      dark: {
        "font-sans": "Inter",
      },
    });

    expect(styles.light["font-sans"]).toBe("Inter");
    expect(styles.dark["font-sans"]).toBe("Inter");
    expect(styles.light.primary).toBe(theme.styles.light.primary);
  });

  it("rejects invalid colors without replacing values", () => {
    const theme = createConsumerTheme("ladle");

    const result = applyEditorStyles(theme, {
      light: {
        primary: "url(https://example.com)",
      },
      dark: {},
    });

    expect(result.issues).toHaveLength(1);
    expect(result.theme).toEqual(theme);
  });

  it.each([
    ["patch", "1.2.4"],
    ["minor", "1.3.0"],
    ["major", "2.0.0"],
  ] as const)("increments %s versions", (release, expected) => {
    expect(nextThemeVersion("1.2.3", release)).toBe(expected);
  });

  it("rejects malformed versions", () => {
    expect(() => nextThemeVersion("latest")).toThrow();
  });

  it("rejects version overflow", () => {
    expect(() => nextThemeVersion("1.2.9007199254740991")).toThrow();
  });
});
