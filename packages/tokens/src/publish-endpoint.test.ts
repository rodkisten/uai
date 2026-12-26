import {
  describe,
  expect,
  it,
} from "vitest";

import {
  handlePublish,
} from "../../../apps/theme-distribution/src/publish";

import { createConsumerTheme } from "./presets";
import type {
  StoredArtifact,
  ThemeStorage,
} from "./publisher";
import type { ThemeArtifact } from "./publication";

const secret = "a".repeat(64);
const baseline = createConsumerTheme("x3");

const draft = {
  ...baseline,
  styles: {
    ...baseline.styles,
    dark: {
      ...baseline.styles.dark,
      primary: "#ff0000",
    },
  },
};

function storage(): ThemeStorage {
  const values = new Map<string, StoredArtifact>();
  let revision = 0;

  function write(artifact: ThemeArtifact) {
    values.set(artifact.key, {
      body: artifact.body,
      revision: String(++revision),
    });

    return true;
  }

  return {
    async read(key) {
      return values.get(key) ?? null;
    },
    async create(artifact) {
      if (values.has(artifact.key)) return false;
      return write(artifact);
    },
    async compareAndSet(artifact, expected) {
      const current = values.get(artifact.key);

      if ((current?.revision ?? null) !== expected) {
        return false;
      }

      return write(artifact);
    },
  };
}

function request(
  token = secret,
  body: unknown = { baseline, draft },
) {
  return new Request(
    "https://themes.migos.club/_admin/publish",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
}

describe("authenticated publication", () => {
  it("rejects invalid credentials", async () => {
    const response = await handlePublish(
      request("wrong"),
      storage(),
      secret,
    );

    expect(response.status).toBe(401);
  });

  it("fails closed without a configured secret", async () => {
    const response = await handlePublish(
      request(),
      storage(),
      undefined,
    );

    expect(response.status).toBe(401);
  });

  it("publishes the first release", async () => {
    const target = storage();

    const response = await handlePublish(
      request(),
      target,
      secret,
    );

    expect(response.status).toBe(201);

    const result = await response.json();

    expect(result.theme.version).toBe("0.1.0");

    expect(
      await target.read("x3/latest.json"),
    ).not.toBeNull();

    expect(
      await target.read("x3/0.1.0/theme.css"),
    ).not.toBeNull();
  });

  it("rejects a stale baseline", async () => {
    const target = storage();

    await handlePublish(request(), target, secret);

    const response = await handlePublish(
      request(),
      target,
      secret,
    );

    expect(response.status).toBe(409);
  });

  it("publishes the next version", async () => {
    const target = storage();

    const first = await handlePublish(
      request(),
      target,
      secret,
    );

    const result = await first.json();

    const response = await handlePublish(
      request(secret, {
        baseline: result.theme,
        draft: {
          ...result.theme,
          name: "Updated theme",
        },
      }),
      target,
      secret,
    );

    expect(response.status).toBe(201);

    const next = await response.json();

    expect(next.theme.version).toBe("0.1.1");
  });

  it("rejects cross-consumer publication", async () => {
    const response = await handlePublish(
      request(secret, {
        baseline,
        draft: createConsumerTheme("mosaico"),
      }),
      storage(),
      secret,
    );

    expect(response.status).toBe(400);
  });
});
