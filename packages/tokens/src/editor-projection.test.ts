import { describe, expect, it } from "vitest";
import { tokenNames, validateTheme, validateTokens } from "./contract";
import { createConsumerTheme } from "./presets";
import {
  createEditorProjection,
  projectEditorChanges,
} from "./editor-projection";
import { applyEditorStyles, exportEditorStyles } from "./editor-bridge";

const defaults = {
  light: {
    card: "#ffffff",
    accent: "#eeeeee",
    "font-sans": "Inter, sans-serif",
    spacing: "0.25rem",
    "shadow-opacity": "0.1",
    "unsupported-default": "example",
  },
  dark: {
    card: "#222222",
    accent: "#333333",
    "font-sans": "Inter, sans-serif",
    spacing: "0.25rem",
    "shadow-opacity": "0.2",
    "unsupported-default": "example",
  },
};

describe("expanded theme contract", () => {
  it("preserves existing sparse documents", () => {
    const theme = createConsumerTheme("x3");

    expect(validateTheme(theme)).toEqual(theme);
    expect(tokenNames).toHaveLength(55);
    expect(new Set(tokenNames).size).toBe(tokenNames.length);
  });

  it("round trips typography and shadows", () => {
    const theme = createConsumerTheme("jardim");

    const result = applyEditorStyles(theme, {
      light: {
        "font-sans": '"Inter", sans-serif',
        "font-serif": "Georgia, serif",
        "font-mono": "monospace",
        "tracking-normal": "-0.025em",
        spacing: "0.25rem",
        "shadow-color": "#123456",
        "shadow-offset-x": "-2px",
        "shadow-offset-y": "4px",
        "shadow-blur": "8px",
        "shadow-spread": "-1px",
        "shadow-opacity": "0.15",
      },
      dark: {},
    });

    expect(result.issues).toEqual([]);

    expect(
      applyEditorStyles(result.theme, exportEditorStyles(result.theme)).theme,
    ).toEqual(result.theme);
  });

  it.each([
    ["font-sans", "url(https://example.com)"],
    ["font-sans", "Inter; color: red"],
    ["font-sans", "var(--arbitrary)"],
    ["shadow-opacity", "1.1"],
    ["shadow-opacity", "-0.1"],
    ["shadow-opacity", "NaN"],
    ["shadow-blur", "-1px"],
    ["spacing", "-1rem"],
    ["shadow-color", "url(example.com)"],
    ["shadow-offset-x", "1px; color:red"],
  ])("rejects unsafe %s: %s", (token, value) => {
    expect(() => validateTokens({ [token]: value })).toThrow();
  });
});

describe("materialized editor projection", () => {
  it("does not dirty a freshly opened sparse theme", () => {
    const theme = createConsumerTheme("x3");

    const projection = createEditorProjection(theme, defaults);

    const result = projectEditorChanges(projection, projection.materialized);

    expect(result.theme).toEqual(theme);
    expect(result.changes).toEqual([]);
    expect(result.issues).toEqual([]);
    expect(result.dirty).toBe(false);
  });

  it("captures only actual changes", () => {
    const theme = createConsumerTheme("jardim");

    const projection = createEditorProjection(theme, defaults);

    const edited = structuredClone(projection.materialized);

    edited.light.primary = "#123456";

    const result = projectEditorChanges(projection, edited);

    expect(result.changes).toHaveLength(1);
    expect(result.theme.styles.light.primary).toBe("#123456");
    expect(result.theme.styles.light.card).toBeUndefined();
  });

  it("captures newly edited typography", () => {
    const projection = createEditorProjection(
      createConsumerTheme("orb"),
      defaults,
    );

    const edited = structuredClone(projection.materialized);

    edited.dark["font-sans"] = "Georgia, serif";

    const result = projectEditorChanges(projection, edited);

    expect(result.changes).toHaveLength(1);
    expect(result.issues).toEqual([]);
    expect(result.theme.styles.dark["font-sans"]).toBe("Georgia, serif");
  });

  it("returns to clean after undoing an edit", () => {
    const projection = createEditorProjection(
      createConsumerTheme("mosaico"),
      defaults,
    );

    const edited = structuredClone(projection.materialized);

    edited.light.primary = "#abcdef";

    expect(projectEditorChanges(projection, edited).dirty).toBe(true);

    edited.light.primary = projection.materialized.light.primary;

    expect(projectEditorChanges(projection, edited).dirty).toBe(false);
  });

  it("classifies changed unsupported settings", () => {
    const projection = createEditorProjection(
      createConsumerTheme("x3"),
      defaults,
    );

    const edited = structuredClone(projection.materialized);

    edited.light["unsupported-default"] = "changed";
    edited.dark.primary = "invalid";

    const result = projectEditorChanges(projection, edited);

    expect(result.diagnostics.unsupported).toHaveLength(1);
    expect(result.diagnostics.invalid).toHaveLength(1);
    expect(result.dirty).toBe(false);
  });

  it("does not mutate the source document or defaults", () => {
    const theme = createConsumerTheme("ladle");
    const before = structuredClone(theme);
    const beforeDefaults = structuredClone(defaults);

    const projection = createEditorProjection(theme, defaults);

    projection.materialized.light.primary = "#123456";

    expect(theme).toEqual(before);
    expect(defaults).toEqual(beforeDefaults);
  });
});

describe("typography compatibility", () => {
  it("accepts supported font stacks explicitly", () => {
    expect(
      validateTokens({
        "font-sans": "Inter, sans-serif",
        "font-serif": "Georgia, serif",
        "font-mono": "monospace",
      }),
    ).toEqual({
      "font-sans": "Inter, sans-serif",
      "font-serif": "Georgia, serif",
      "font-mono": "monospace",
    });
  });
});
