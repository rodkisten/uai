import { describe, expect, it } from "vitest";

import {
  compileDeclarations,
  compileThemeStylesheet,
  createConsumerTheme,
  mountTheme,
  resolveThemeMode,
  validateTheme,
  validateTokens,
} from "./index";

describe("theme contract", () => {
  it("validates consumer presets", () => {
    const theme = createConsumerTheme("jardim");

    expect(validateTheme(theme)).toEqual(theme);
  });

  it("rejects unsupported tokens", () => {
    expect(() =>
      validateTokens({
        unknown: "#ffffff",
      }),
    ).toThrow();
  });

  it("rejects CSS injection", () => {
    expect(() =>
      validateTokens({
        primary: "red; } body { display:none",
      }),
    ).toThrow();
  });

  it("rejects external CSS URLs", () => {
    expect(() =>
      validateTokens({
        primary: "url(https://example.com)",
      }),
    ).toThrow();
  });

  it("rejects invalid dimensions", () => {
    expect(() =>
      validateTokens({
        radius: "url(example)",
      }),
    ).toThrow();
  });

  it("accepts OKLCH and dimensions", () => {
    expect(
      validateTokens({
        primary: "oklch(0.7 0.2 40)",
        radius: "0.5rem",
      }),
    ).toEqual({
      primary: "oklch(0.7 0.2 40)",
      radius: "0.5rem",
    });
  });

  it("rejects invalid consumers", () => {
    expect(() =>
      validateTheme({
        ...createConsumerTheme("x3"),
        consumer: "unknown",
      }),
    ).toThrow();
  });

  it("rejects unsupported schema versions", () => {
    expect(() =>
      validateTheme({
        ...createConsumerTheme("x3"),
        schemaVersion: 2,
      }),
    ).toThrow();
  });
});

describe("CSS compiler", () => {
  it("produces deterministic declarations", () => {
    expect(
      compileDeclarations({
        primary: "#ffffff",
        background: "#000000",
      }),
    ).toBe(
      compileDeclarations({
        background: "#000000",
        primary: "#ffffff",
      }),
    );
  });

  it("generates scoped light and dark styles", () => {
    const css = compileThemeStylesheet(createConsumerTheme("x3"));

    expect(css).toContain('[data-uai-consumer="x3"]');

    expect(css).toContain('[data-uai-theme="dark"]');

    expect(css).toContain(":host(");
  });
});

function fakeElement() {
  const properties = new Map<string, { value: string; priority: string }>();

  const attributes = new Map<string, string>();

  const element = {
    style: {
      setProperty(name: string, value: string, priority = "") {
        properties.set(name, { value, priority });
      },
      getPropertyValue(name: string) {
        return properties.get(name)?.value ?? "";
      },
      getPropertyPriority(name: string) {
        return properties.get(name)?.priority ?? "";
      },
      removeProperty(name: string) {
        properties.delete(name);
      },
    },
    setAttribute(name: string, value: string) {
      attributes.set(name, value);
    },
    getAttribute(name: string) {
      return attributes.get(name) ?? null;
    },
    removeAttribute(name: string) {
      attributes.delete(name);
    },
  };

  return element as unknown as HTMLElement;
}

describe("theme runtime", () => {
  it("resolves system preference", () => {
    expect(resolveThemeMode("system", true)).toBe("dark");
    expect(resolveThemeMode("system", false)).toBe("light");
    expect(resolveThemeMode("light", true)).toBe("light");
  });

  it("applies theme to the target only", () => {
    const target = fakeElement();
    const other = fakeElement();

    const handle = mountTheme(target, createConsumerTheme("jardim"), "dark");

    expect(target.style.getPropertyValue("--primary")).toBe("#f97316");

    expect(other.style.getPropertyValue("--primary")).toBe("");

    handle.dispose();
  });

  it("restores previous inline styles", () => {
    const target = fakeElement();

    target.style.setProperty("--primary", "#123456", "important");

    const handle = mountTheme(target, createConsumerTheme("x3"), "dark");

    handle.dispose();

    expect(target.style.getPropertyValue("--primary")).toBe("#123456");

    expect(target.style.getPropertyPriority("--primary")).toBe("important");
  });

  it("updates modes and removes stale tokens", () => {
    const target = fakeElement();

    const theme = createConsumerTheme("orb");

    const handle = mountTheme(target, theme, "dark");

    handle.update(
      {
        ...theme,
        styles: {
          light: {},
          dark: {},
        },
      },
      "light",
    );

    expect(target.style.getPropertyValue("--primary")).toBe("");

    expect(target.getAttribute("data-uai-theme")).toBe("light");

    handle.dispose();
  });

  it("rejects duplicate owners", () => {
    const target = fakeElement();
    const theme = createConsumerTheme("x3");

    const handle = mountTheme(target, theme, "dark");

    expect(() => mountTheme(target, theme, "light")).toThrow();

    handle.dispose();
  });

  it("supports a ShadowRoot host target", () => {
    const host = fakeElement();

    const shadow = {
      host,
    } as unknown as ShadowRoot;

    const handle = mountTheme(shadow, createConsumerTheme("x3"), "dark");

    expect(host.getAttribute("data-uai-consumer")).toBe("x3");

    handle.dispose();

    expect(host.getAttribute("data-uai-consumer")).toBeNull();
  });
});
