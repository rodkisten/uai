import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = fileURLToPath(new URL("../../", import.meta.url));

function fingerprint(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function snapshot(directory) {
  const files = readdirSync(directory)
    .filter((name) => /\.(ts|tsx)$/.test(name))
    .filter((name) => !name.includes(".stories."))
    .sort();

  return Object.fromEntries(
    files.map((name) => [name, fingerprint(join(directory, name))]),
  );
}

function runGenerator(cwd, args = []) {
  return execFileSync(
    process.execPath,
    [join(root, "tooling/component-intelligence/generate.mjs"), ...args],
    { cwd, stdio: "pipe" },
  );
}

function createFixture(directory) {
  cpSync(join(root, "packages/ui"), join(directory, "packages/ui"), {
    recursive: true,
    filter: (path) => !path.split("/").includes("node_modules"),
  });

  cpSync(
    join(root, "apps/ladle/src/stories"),
    join(directory, "apps/ladle/src/stories"),
    { recursive: true },
  );

  symlinkSync(
    join(root, "node_modules"),
    join(directory, "node_modules"),
    "dir",
  );
}

test("generation preserves component sources", () => {
  const directory = mkdtempSync(join(tmpdir(), "uai-generator-"));

  try {
    createFixture(directory);

    const components = join(directory, "packages/ui/src/components");

    const before = snapshot(components);

    runGenerator(directory);

    assert.deepEqual(snapshot(components), before);

    runGenerator(directory, ["--check"]);

    const manifest = readFileSync(
      join(directory, "apps/ladle/src/stories/generated.stories.tsx"),
      "utf8",
    );

    assert(manifest.includes("@rodkisten/uai-ui/stories/"));

    assert(!manifest.includes("../../../../packages/"));
  } finally {
    rmSync(directory, {
      recursive: true,
      force: true,
    });
  }
});
