import { describe, expect, it, vi } from "vitest";

import { R2ThemeStorage, type R2ThemeBucket } from "./r2-storage";

import {
  createConsumerTheme,
  createPublication,
  publishTheme,
  activateRelease,
  pointerKey,
} from "./index";

function bucketFixture() {
  const objects = new Map<string, { body: string; etag: string }>();

  let revision = 0;

  const get = vi.fn<R2ThemeBucket["get"]>(async (key) => {
    const object = objects.get(key);

    return object
      ? {
          etag: object.etag,
          text: async () => object.body,
        }
      : null;
  });

  const put = vi.fn<R2ThemeBucket["put"]>(async (key, body, options) => {
    const current = objects.get(key);

    const condition = options.onlyIf;

    if ("etagDoesNotMatch" in condition && current) {
      return null;
    }

    if ("etagMatches" in condition && current?.etag !== condition.etagMatches) {
      return null;
    }

    revision += 1;

    const etag = String(revision);

    objects.set(key, { body, etag });

    return { etag };
  });

  return { get, put };
}

describe("R2 theme storage", () => {
  it("uses atomic conditional creation", async () => {
    const bucket = bucketFixture();

    const storage = new R2ThemeStorage(bucket);

    const publication = await createPublication(createConsumerTheme("jardim"));

    const artifact = publication.artifacts[0]!;

    expect(await storage.create(artifact)).toBe(true);

    expect(await storage.create(artifact)).toBe(false);

    expect(bucket.put).toHaveBeenCalledWith(artifact.key, artifact.body, {
      onlyIf: {
        etagDoesNotMatch: "*",
      },
      httpMetadata: {
        contentType: artifact.contentType,
        cacheControl: artifact.cacheControl,
      },
    });
  });

  it("publishes through the storage contract", async () => {
    const storage = new R2ThemeStorage(bucketFixture());

    const theme = createConsumerTheme("x3");

    const release = await publishTheme(storage, theme, null);

    const pointer = await storage.read(pointerKey("x3"));

    expect(JSON.parse(pointer!.body)).toEqual(release);
  });

  it("rejects concurrent pointer updates", async () => {
    const storage = new R2ThemeStorage(bucketFixture());

    const theme = createConsumerTheme("x3");

    await publishTheme(storage, theme, null);

    const current = await storage.read(pointerKey("x3"));

    const results = await Promise.allSettled([
      publishTheme(
        storage,
        {
          ...theme,
          version: "1.0.0",
        },
        current!.revision,
      ),
      publishTheme(
        storage,
        {
          ...theme,
          version: "2.0.0",
        },
        current!.revision,
      ),
    ]);

    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
  });

  it("rolls back using the current R2 revision", async () => {
    const storage = new R2ThemeStorage(bucketFixture());

    const theme = createConsumerTheme("orb");

    await publishTheme(storage, theme, null);

    const initial = await storage.read(pointerKey("orb"));

    await publishTheme(
      storage,
      {
        ...theme,
        version: "1.0.0",
      },
      initial!.revision,
    );

    const current = await storage.read(pointerKey("orb"));

    const restored = await activateRelease(
      storage,
      "orb",
      theme.version,
      current!.revision,
    );

    expect(restored.version).toBe(theme.version);
  });
});
