import { describe, expect, it } from "vitest";
import { deriveShadowTokens } from "./shadows";
import { compileTheme } from "./compiler";
import { createConsumerTheme } from "./presets";

describe("canonical shadow derivation", () => {
  it("does not modify legacy sparse themes", () => {
    expect(deriveShadowTokens({})).toEqual({});
  });

  it("derives all shadow aliases", () => {
    const result = deriveShadowTokens({
      "shadow-color": "#123456",
      "shadow-opacity": "0.2",
    });

    expect(Object.keys(result)).toHaveLength(8);
    expect(result.shadow).toBe(result["shadow-sm"]);
    expect(result["shadow-md"]).toContain("#123456");
    expect(result["shadow-md"]).toContain("20%");
  });

  it("clamps derived opacity", () => {
    const result = deriveShadowTokens({
      "shadow-opacity": "1",
    });

    expect(result["shadow-2xl"]).toContain("100%");
    expect(result["shadow-2xl"]).not.toContain("250%");
  });

  it("preserves signed offsets and spread", () => {
    const result = deriveShadowTokens({
      "shadow-offset-x": "-2px",
      "shadow-spread": "-1px",
    });

    expect(result["shadow-md"]).toContain("-2px");
    expect(result["shadow-md"]).toContain("calc(-1px - 1px)");
  });

  it("compiles shadow declarations", () => {
    const theme = createConsumerTheme("jardim");

    theme.styles.light["shadow-color"] = "#123456";
    theme.styles.light["shadow-opacity"] = "0.2";

    const css = compileTheme(theme, "light");

    expect(css).toContain("--shadow-md:");
    expect(css).toContain("--shadow-color: #123456;");
  });
});
