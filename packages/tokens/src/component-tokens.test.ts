import { describe, expect, it } from "vitest";
import { componentTokenRegistry } from "./component-tokens";
import { validateTokens } from "./contract";

describe("component tokens", () => {
  it("preserves sparse legacy themes", () => {
    expect(validateTokens({ primary: "#123456" })).toEqual({
      primary: "#123456",
    });
  });

  it("accepts all registered component controls", () => {
    const values = Object.fromEntries(
      Object.values(componentTokenRegistry)
        .flat()
        .map((control) => [
          control.token,
          control.type === "color" ? "#123456" : "32px",
        ]),
    );

    expect(validateTokens(values)).toEqual(values);
  });

  it("rejects arbitrary component variables", () => {
    expect(() =>
      validateTokens({
        "uai-unknown-background": "#123456",
      }),
    ).toThrow();
  });

  it("rejects unsafe component values", () => {
    expect(() =>
      validateTokens({
        "uai-button-background": "url(https://example.com)",
      }),
    ).toThrow();

    expect(() =>
      validateTokens({
        "uai-input-height": "32px; color: red",
      }),
    ).toThrow();
  });
});
