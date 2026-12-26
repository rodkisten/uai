import { describe, expect, it } from "vitest";
import { examples, searchExamples } from "./index";

describe("shared component examples", () => {
  it("uses unique example identifiers", () => {
    expect(new Set(examples.map((example) => example.id)).size).toBe(
      examples.length,
    );
  });

  it("exposes renderable React examples", () => {
    for (const example of examples) {
      expect(typeof example.render).toBe("function");
      expect(example.components.length).toBeGreaterThan(0);
    }
  });

  it("returns all examples for empty search", () => {
    expect(searchExamples("")).toEqual(examples);
  });

  it("searches component names", () => {
    expect(searchExamples("dialog").map((example) => example.id)).toEqual([
      "overlays",
    ]);
  });

  it("supports case insensitive search", () => {
    expect(searchExamples("CODEMIRROR")).toEqual(searchExamples("codemirror"));
  });

  it("filters categories", () => {
    expect(searchExamples("", "overlays").map((example) => example.id)).toEqual(
      ["overlays"],
    );
  });

  it("returns no unknown examples", () => {
    expect(searchExamples("nonexistent-component")).toEqual([]);
  });
});
