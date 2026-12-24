import { fingerprint, indexSource, parse } from "./ast.mjs";

function equal(left, right) {
  return left?.fingerprint === right?.fingerprint;
}

export function classify(base, local, upstream) {
  const localChanged = !equal(base, local);
  const upstreamChanged = !equal(base, upstream);

  if (equal(local, upstream)) {
    return "identical";
  }

  if (!localChanged) {
    return "upstream-only";
  }

  if (!upstreamChanged) {
    return "local-only";
  }

  return "conflict";
}

function selectUnit(status, local, upstream) {
  if (status === "upstream-only") {
    return upstream;
  }

  return local;
}

function mergeUnit(key, base, local, upstream) {
  const status = classify(base, local, upstream);

  return {
    key,
    status,
    selected: selectUnit(status, local, upstream),
    base: base?.text ?? null,
    local: local?.text ?? null,
    upstream: upstream?.text ?? null,
  };
}

function mergeIndexes(base, local, upstream) {
  const keys = new Set([
    ...local.units.keys(),
    ...upstream.units.keys(),
    ...base.units.keys(),
  ]);

  return [...keys].map((key) =>
    mergeUnit(
      key,
      base.units.get(key),
      local.units.get(key),
      upstream.units.get(key),
    ),
  );
}

function structuralIssues(base, local, upstream) {
  return [
    ...base.issues.map((issue) => ({ side: "base", ...issue })),
    ...local.issues.map((issue) => ({ side: "local", ...issue })),
    ...upstream.issues.map((issue) => ({ side: "upstream", ...issue })),
  ];
}

function order(index) {
  return [...index.units.keys()].join("\0");
}

function orderingChanged(base, other) {
  return order(base) !== order(other);
}

function result(status, source, conflicts = []) {
  return {
    status,
    source,
    conflicts,
  };
}

export function mergeThreeWay(baseSource, localSource, upstreamSource) {
  const baseHash = fingerprint(baseSource);
  const localHash = fingerprint(localSource);
  const upstreamHash = fingerprint(upstreamSource);

  if (localHash === upstreamHash) {
    return result("identical", localSource);
  }

  if (baseHash === upstreamHash) {
    return result("local-only", localSource);
  }

  if (baseHash === localHash) {
    return result("upstream-only", upstreamSource);
  }

  const base = indexSource(baseSource);
  const local = indexSource(localSource);
  const upstream = indexSource(upstreamSource);

  const issues = structuralIssues(base, local, upstream);

  if (issues.length) {
    return result("review-required", null, issues);
  }

  if (orderingChanged(base, local) || orderingChanged(base, upstream)) {
    return result("review-required", null, [
      {
        kind: "statement-order-or-membership-changed",
      },
    ]);
  }

  const changes = mergeIndexes(base, local, upstream);

  const conflicts = changes.filter((item) => item.status === "conflict");

  if (conflicts.length) {
    return result("conflict", null, conflicts);
  }

  const merged =
    changes.map((item) => item.selected?.text ?? "").join("") + local.trailing;

  parse(merged);

  return {
    ...result("merged", merged),
    changes: changes.map(({ key, status }) => ({ key, status })),
  };
}
