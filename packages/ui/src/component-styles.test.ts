/// <reference types="vite/client" />

import { describe, expect, it } from "vitest";
import checkbox from "./components/checkbox.tsx?raw";
import switchSource from "./components/switch.tsx?raw";

describe("canonical control styles", () => {
  for (const [name, source] of [
    ["checkbox", checkbox],
    ["switch", switchSource],
  ] as const) {
    it(`${name} uses portable semantic classes`, () => {
      expect(source).not.toContain("xthree:");
      expect(source).not.toContain("sky-500");
      expect(source).toContain("data-checked:bg-primary");
      expect(source).toContain("focus-visible:ring-ring");
    });
  }

  it("checkbox distinguishes indicator states", () => {
    expect(checkbox).toContain("group-data-indeterminate/indicator:hidden");
    expect(checkbox).toContain("group-data-indeterminate/indicator:block");
  });

  it("switch provides track and thumb states", () => {
    expect(switchSource).toContain("data-unchecked:bg-input");
    expect(switchSource).toContain("data-unchecked:translate-x-0");
    expect(switchSource).toContain("data-checked:translate-x-");
  });
});
