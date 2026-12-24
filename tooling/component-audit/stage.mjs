import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

const previous = process.env.UAI_PREVIOUS_REPORT;
const output = process.env.UAI_REPORT_DIR;

if (!previous || !output) {
  throw new Error("Audit report directories required");
}

const plan = JSON.parse(
  readFileSync(join(previous, "import-plan.json"), "utf8"),
);

const staged = [];
const failures = [];

function sourcePriority(source) {
  if (
    source.project === "mosaico" &&
    source.path.startsWith("packages/shared-ui/")
  ) {
    return 0;
  }

  if (source.project === "mosaico" && source.path.startsWith("apps/x3/")) {
    return 1;
  }

  if (source.project === "mosaico") return 2;
  if (source.project === "orb") return 3;
  if (source.project === "jardim") return 4;
  if (source.project === "userscripts-cf") return 5;

  return 6;
}

function stageSource(group, source) {
  const cwd = join(homedir(), "code", source.project);

  const content = execFileSync(
    "git",
    ["show", `${source.sha}:${source.path}`],
    {
      cwd,
      maxBuffer: 8 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  const fingerprint = createHash("sha256").update(content).digest("hex");

  const destination = join(
    output,
    "sources",
    source.project,
    source.sha,
    source.path,
  );

  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, content);

  return {
    ...source,
    component: group.name,
    classification: group.status,
    priority: sourcePriority(source),
    fingerprint,
    destination,
  };
}

for (const group of plan) {
  for (const source of group.sources) {
    try {
      staged.push(stageSource(group, source));
    } catch (error) {
      failures.push({
        component: group.name,
        project: source.project,
        path: source.path,
        error: String(error).slice(0, 240),
      });
    }
  }
}

staged.sort(
  (a, b) =>
    a.component.localeCompare(b.component) ||
    a.priority - b.priority ||
    a.path.localeCompare(b.path),
);

const groups = Map.groupBy(staged, (source) => source.component);

const review = [...groups].map(([name, sources]) => ({
  name,
  status: sources[0].classification,
  preferredReviewOrder: sources.map((source) => ({
    project: source.project,
    path: source.path,
    sha: source.sha,
    fingerprint: source.fingerprint,
  })),
  requiredChecks: [
    "public-exports",
    "props-and-variants",
    "runtime-behavior",
    "dependency-closure",
    "portal-container",
    "theme-tokens",
    "consumer-regressions",
  ],
}));

for (const [name, data] of Object.entries({
  staged,
  review,
  "staging-failures": failures,
})) {
  writeFileSync(
    join(output, `${name}.json`),
    JSON.stringify(data, null, 2) + "\n",
  );
}

console.log("STAGED SOURCES:", staged.length);
console.log("REVIEW GROUPS:", review.length);
console.log("STAGING FAILURES:", failures.length);

if (failures.length) {
  process.exitCode = 1;
}
