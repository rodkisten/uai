import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { reviewEntry } from "./review.mjs";

test("review contains source hashes and never permits application", () => {
  const directory = mkdtempSync(join(tmpdir(), "uai-review-"));

  try {
    const path = join(directory, "button.tsx");

    writeFileSync(path, "export const Button = 1;");

    const entry = reviewEntry({
      component: "button",
      status: "local-only",
      snapshots: {
        base: path,
        local: path,
        upstream: path,
      },
      candidate: null,
      conflicts: [],
      changes: [],
    });

    assert.equal(entry.id, "button");
    assert.equal(entry.applyAllowed, false);
    assert.equal(entry.files.candidate, null);

    assert.equal(entry.files.base.sha256, entry.files.local.sha256);
  } finally {
    rmSync(directory, {
      recursive: true,
      force: true,
    });
  }
});
