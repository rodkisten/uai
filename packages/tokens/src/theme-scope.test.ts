/// <reference types="node" />

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./theme.css", import.meta.url), "utf8");

const tokens = [
  "foreground",
  "card-foreground",
  "popover-foreground",
  "secondary-foreground",
  "accent-foreground",
  "destructive-foreground",
];

describe("semantic theme scopes", () => {
  for (const mode of ["light", "dark"]) {
    it(`defines semantic foregrounds in ${mode}`, () => {
      const selector = new RegExp(
        `\\[data-uai-theme\\s*=\\s*["']?${mode}["']?\\s*\\]`,
      );

      const rules = Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g));

      const rule = rules.find((entry) => selector.test(entry[1] ?? ""));

      expect(rule).toBeDefined();

      for (const token of tokens) {
        expect(rule?.[2]).toMatch(new RegExp(`--${token}\\s*:`));
      }
    });
  }
});
