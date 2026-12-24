import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { fingerprint, hash } from "./ast.mjs";

const root = resolve(".");
const output = resolve(process.argv[2]);

const provenance = JSON.parse(
  readFileSync("packages/ui/provenance.json", "utf8"),
);

function git(directory, args) {
  return execFileSync("git", ["-C", directory, ...args], {
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 8 * 1024 * 1024,
  });
}

function repositoryPath(item) {
  const name = item.repository.split("/").at(-1);

  assert(/^[a-zA-Z0-9_-]+$/.test(name), "Invalid repository name");

  return name === "uai" ? root : join(homedir(), "code", name);
}

function sourceAt(directory, sha, path) {
  assert(/^[a-f0-9]{40}$/.test(sha));
  assert(!path.startsWith("/"));
  assert(!path.split("/").includes(".."));

  return git(directory, ["show", `${sha}:${path}`]).toString("utf8");
}

function upstreamRef(directory) {
  return git(directory, ["rev-parse", "refs/remotes/origin/main"])
    .toString("utf8")
    .trim();
}

function saveSource(component, name, source) {
  const path = join(output, "sources", component, `${name}.tsx`);

  mkdirSync(dirname(path), {
    recursive: true,
  });

  writeFileSync(path, source);

  return path;
}

function snapshot(item) {
  assert(/^[a-z0-9-]+$/.test(item.component), "Invalid component name");

  const directory = repositoryPath(item);

  assert(existsSync(directory), `Missing repository: ${item.repository}`);

  const base = sourceAt(directory, item.sha, item.path);

  assert.equal(hash(base), item.sourceHash, "Original source hash mismatch");

  const local = readFileSync(item.destination, "utf8");

  assert.equal(hash(local), item.currentHash, "Local source hash mismatch");

  const upstreamSha = upstreamRef(directory);

  const upstream = sourceAt(directory, upstreamSha, item.path);

  return {
    component: item.component,
    repository: item.repository,
    originalSha: item.sha,
    upstreamSha,
    sourcePath: item.path,
    destination: item.destination,
    hashes: {
      base: hash(base),
      local: hash(local),
      upstream: hash(upstream),
    },
    fingerprints: {
      base: fingerprint(base),
      local: fingerprint(local),
      upstream: fingerprint(upstream),
    },
    snapshots: {
      base: saveSource(item.component, "base", base),
      local: saveSource(item.component, "local", local),
      upstream: saveSource(item.component, "upstream", upstream),
    },
  };
}

mkdirSync(output, { recursive: true });

const snapshots = [];
const failures = [];

for (const item of provenance) {
  try {
    snapshots.push(snapshot(item));
  } catch (error) {
    failures.push({
      component: item.component,
      repository: item.repository,
      reason: error.message,
    });
  }
}

writeFileSync(
  join(output, "snapshots.json"),
  JSON.stringify(snapshots, null, 2) + "\n",
);

writeFileSync(
  join(output, "snapshot-failures.json"),
  JSON.stringify(failures, null, 2) + "\n",
);

console.log(`SNAPSHOTS: ${snapshots.length}`);
console.log(`UNRESOLVED: ${failures.length}`);
