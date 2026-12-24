import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { scanComponent } from "@rodkisten/uai-component-scanner";

const root = join(homedir(), "code");

const projects = [
  "uai",
  "mosaico",
  "userscripts-cf",
  "jardim",
  "orb",
  "rodtui",
  "rodlog",
  "ast-explorer",
  "neno",
  "rea",
  "eita",
  "github",
];

const output =
  process.env.UAI_REPORT_DIR ??
  join(homedir(), ".local/state/uai/audit/latest");

mkdirSync(output, { recursive: true });

const inventory = [];
const repositories = [];
const failures = [];

function git(cwd, args) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function candidate(path) {
  return (
    /\.(tsx|jsx)$/.test(path) &&
    !/\.(test|spec|stories)\./.test(path) &&
    !/(^|\/)(fixtures|e2e|node_modules|dist)\//.test(path)
  );
}

for (const project of projects) {
  const cwd = join(root, project);

  if (!existsSync(cwd)) {
    failures.push({
      project,
      reason: "checkout-missing",
    });
    continue;
  }

  try {
    const sha = git(cwd, ["rev-parse", "HEAD"]);
    const dirty = Boolean(git(cwd, ["status", "--porcelain"]));

    const paths = git(cwd, ["ls-tree", "-r", "--name-only", sha])
      .split("\n")
      .filter(candidate);

    let count = 0;

    for (const path of paths) {
      try {
        const source = git(cwd, ["show", `${sha}:${path}`]);
        const component = scanComponent(path, source);

        if (!component.components.length) {
          continue;
        }

        inventory.push({
          project,
          sha,
          path,
          name: basename(path).replace(/\.[^.]+$/, ""),
          ...component,
        });

        count++;
      } catch (error) {
        failures.push({
          project,
          path,
          reason: String(error).slice(0, 240),
        });
      }
    }

    repositories.push({
      project,
      sha,
      dirty,
      candidates: count,
    });

    console.log(
      `${project}: ${count} components | ${sha.slice(0, 8)} | ${dirty ? "DIRTY (HEAD only)" : "CLEAN"}`,
    );
  } catch (error) {
    failures.push({
      project,
      reason: String(error).slice(0, 240),
    });
  }
}

const groups = Map.groupBy(inventory, (component) => component.name);

const comparisons = [...groups]
  .filter(([, entries]) => entries.length > 1)
  .map(([name, entries]) => ({
    name,
    classification:
      new Set(entries.map((entry) => entry.sourceHash)).size === 1
        ? "source-identical"
        : new Set(entries.map((entry) => entry.astHash)).size === 1
          ? "ast-identical"
          : "review-required",
    candidates: entries.map((entry) => ({
      project: entry.project,
      sha: entry.sha,
      path: entry.path,
      exports: entry.exports,
      props: entry.props,
      variants: entry.variants,
      primitives: entry.primitives,
      portalCalls: entry.portalCalls,
      sourceHash: entry.sourceHash,
      astHash: entry.astHash,
    })),
  }));

const provenance = inventory.map((entry) => ({
  repository: `rodkisten/${entry.project}`,
  commit: entry.sha,
  path: entry.path,
  sourceHash: entry.sourceHash,
  astHash: entry.astHash,
  status: "candidate",
}));

const reports = {
  repositories,
  inventory,
  comparisons,
  provenance,
  failures,
};

for (const [name, value] of Object.entries(reports)) {
  writeFileSync(
    join(output, `${name}.json`),
    JSON.stringify(value, null, 2) + "\n",
  );
}

console.log(
  JSON.stringify({
    repositories: repositories.length,
    components: inventory.length,
    comparisonGroups: comparisons.length,
    identical: comparisons.filter(
      (entry) => entry.classification !== "review-required",
    ).length,
    reviewRequired: comparisons.filter(
      (entry) => entry.classification === "review-required",
    ).length,
    failures: failures.length,
    output,
  }),
);

if (!repositories.some((entry) => entry.project === "uai")) {
  process.exitCode = 1;
}
