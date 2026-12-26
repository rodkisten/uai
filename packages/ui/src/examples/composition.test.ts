/// <reference types="vite/client" />

import { describe, expect, it } from "vitest";

import actions from "./actions.tsx?raw";
import layout from "./layout.tsx?raw";
import overlays from "./overlays.tsx?raw";

describe("shared Base UI examples", () => {
  for (const [name, source] of [
    ["layout", layout],
    ["overlays", overlays],
  ] as const) {
    it(`uses Base UI composition in ${name}`, () => {
      expect(source).not.toMatch(/\basChild\b/);
      expect(source).toContain("render=");
    });
  }

  it("uses array values for ToggleGroup", () => {
    expect(actions).toMatch(/defaultValue=\{\s*\[\s*["']left["']\s*\]\s*\}/);
  });
});
