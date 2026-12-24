import assert from "node:assert/strict";
import test from "node:test";

test("error suffix preserves regex semantics", () => {
  const cases = [
    ["", false],
    ["Error", true],
    ["TypeError", true],
    ["RangeError", true],
    ["CustomError", true],
    ["ErrorFactory", false],
    ["error", false],
    ["Error\n", false],
    ["Error\r", false],
    ["Error\u2028", false],
    ["Error ", false],
    ["Custom Error", true],
  ];

  for (const [name, expected] of cases) {
    assert.equal(name.endsWith("Error"), expected, JSON.stringify(name));
  }
});

test("file tree icon classification preserves precedence", () => {
  function original(node, open) {
    return node.folder
      ? open
        ? "FolderOpen"
        : "Folder"
      : /\.json$/i.test(node.name)
        ? "FileJson"
        : /\.(tsx?|jsx?|css|ya?ml|py|sh|go|rs)$/i.test(node.name)
          ? "FileCode"
          : "File";
  }

  function extracted(node, open) {
    if (node.folder) {
      return open ? "FolderOpen" : "Folder";
    }

    if (/\.json$/i.test(node.name)) return "FileJson";

    if (/\.(tsx?|jsx?|css|ya?ml|py|sh|go|rs)$/i.test(node.name)) {
      return "FileCode";
    }

    return "File";
  }

  for (const name of [
    "package.json",
    "Button.tsx",
    "style.css",
    "config.YAML",
    "main.go",
    "README.md",
    "unknown",
  ]) {
    for (const folder of [true, false]) {
      for (const open of [true, false]) {
        const node = { name, folder };

        assert.equal(extracted(node, open), original(node, open));
      }
    }
  }
});

test("accessibility description preserves all combinations", () => {
  function describe(field, id, error) {
    return (
      [field.description ? id + "-description" : "", error ? id + "-error" : ""]
        .filter(Boolean)
        .join(" ") || undefined
    );
  }

  const id = "field-1";

  assert.equal(describe({}, id, undefined), undefined);

  assert.equal(
    describe({ description: "Help" }, id, undefined),
    "field-1-description",
  );

  assert.equal(describe({}, id, "Required"), "field-1-error");

  assert.equal(
    describe({ description: "Help" }, id, "Required"),
    "field-1-description field-1-error",
  );
});
