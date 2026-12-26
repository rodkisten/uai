import { describe, expect, it } from "vitest";

import {
  activateRelease,
  createConsumerTheme,
  createPublication,
  importTweakcnStyles,
  pointerKey,
  publishTheme,
  ThemeLoader,
  type ThemeDocument,
} from "./index";

import { MemoryThemeStorage } from "./testing/memory-storage";

function theme(version = "1.0.0"): ThemeDocument {
  return {
    ...createConsumerTheme("jardim"),
    version,
  };
}

async function revision(storage: MemoryThemeStorage) {
  return (await storage.read(pointerKey("jardim")))?.revision ?? null;
}

describe("Tweakcn styles import", () => {
  it("normalizes CSS variable names", () => {
    const result = importTweakcnStyles(
      {
        light: {
          "--primary": "#ffffff",
        },
        dark: {
          primary: "#000000",
        },
      },
      theme(),
    );

    expect(result.theme.styles.light.primary).toBe("#ffffff");

    expect(result.issues).toEqual([]);
  });

  it("reports unsupported tokens", () => {
    const result = importTweakcnStyles(
      {
        light: {
          "unsupported-example-token": "Inter",
        },
        dark: {},
      },
      theme(),
    );

    expect(result.issues).toContainEqual({
      mode: "light",
      token: "unsupported-example-token",
      reason: "unsupported",
    });
  });

  it("reports unsafe CSS values", () => {
    const result = importTweakcnStyles(
      {
        light: {
          primary: "red; } body {}",
        },
        dark: {},
      },
      theme(),
    );

    expect(result.issues[0]?.reason).toBe("invalid");
  });

  it("reports duplicate normalized names", () => {
    const result = importTweakcnStyles(
      {
        light: {
          primary: "#ffffff",
          "--primary": "#000000",
        },
        dark: {},
      },
      theme(),
    );

    expect(result.issues[0]?.reason).toBe("duplicate");
  });
});

describe("theme publication", () => {
  it("creates deterministic immutable artifacts", async () => {
    const first = await createPublication(theme());

    const second = await createPublication(theme());

    expect(first).toEqual(second);
    expect(first.artifacts).toHaveLength(3);
  });

  it("publishes a version and activates its pointer", async () => {
    const storage = new MemoryThemeStorage();

    const release = await publishTheme(storage, theme(), null);

    const pointer = await storage.read(pointerKey("jardim"));

    expect(JSON.parse(pointer?.body ?? "{}")).toEqual(release);
  });

  it("allows idempotent immutable artifact writes", async () => {
    const storage = new MemoryThemeStorage();

    await publishTheme(storage, theme(), null);

    await expect(
      publishTheme(storage, theme(), await revision(storage)),
    ).resolves.toMatchObject({
      version: "1.0.0",
    });
  });

  it("rejects changes to a published version", async () => {
    const storage = new MemoryThemeStorage();

    await publishTheme(storage, theme(), null);

    const changed = theme();

    changed.styles.dark.primary = "#123456";

    await expect(
      publishTheme(storage, changed, await revision(storage)),
    ).rejects.toThrow("Immutable artifact conflict");
  });

  it("rejects stale publication revisions", async () => {
    const storage = new MemoryThemeStorage();

    await publishTheme(storage, theme(), null);

    await expect(publishTheme(storage, theme("1.1.0"), null)).rejects.toThrow(
      "Concurrent theme publication",
    );
  });

  it("rolls back to a verified previous release", async () => {
    const storage = new MemoryThemeStorage();

    await publishTheme(storage, theme(), null);

    await publishTheme(storage, theme("1.1.0"), await revision(storage));

    const release = await activateRelease(
      storage,
      "jardim",
      "1.0.0",
      await revision(storage),
    );

    expect(release.version).toBe("1.0.0");
  });

  it("rejects nonexistent rollback versions", async () => {
    const storage = new MemoryThemeStorage();

    await expect(
      activateRelease(storage, "jardim", "9.9.9", null),
    ).rejects.toThrow("Release not found");
  });
});

function storageFetcher(storage: MemoryThemeStorage): typeof fetch {
  return async (input) => {
    const url = new URL(String(input));

    const object = await storage.read(url.pathname.slice(1));

    return new Response(object?.body ?? "", {
      status: object ? 200 : 404,
    });
  };
}

describe("remote theme loader", () => {
  it("loads and verifies a remote release", async () => {
    const storage = new MemoryThemeStorage();

    await publishTheme(storage, theme(), null);

    const loader = new ThemeLoader({
      baseUrl: "https://themes.example.com",
      consumer: "jardim",
      fallback: theme("0.1.0"),
      fetcher: storageFetcher(storage),
    });

    const loaded = await loader.load();

    expect(loaded.source).toBe("remote");
    expect(loaded.theme.version).toBe("1.0.0");
  });

  it("uses fallback when the network is unavailable", async () => {
    const loader = new ThemeLoader({
      baseUrl: "https://themes.example.com",
      consumer: "jardim",
      fallback: theme("0.1.0"),
      fetcher: async () => {
        throw new Error("Offline");
      },
    });

    const loaded = await loader.load();

    expect(loaded.source).toBe("fallback");
    expect(loaded.theme.version).toBe("0.1.0");
  });

  it("preserves last known good theme", async () => {
    const storage = new MemoryThemeStorage();

    await publishTheme(storage, theme(), null);

    let offline = false;

    const fetcher = storageFetcher(storage);

    const loader = new ThemeLoader({
      baseUrl: "https://themes.example.com",
      consumer: "jardim",
      fallback: theme("0.1.0"),
      fetcher: async (...args) => {
        if (offline) {
          throw new Error("Offline");
        }

        return fetcher(...args);
      },
    });

    expect((await loader.load()).source).toBe("remote");

    offline = true;

    const loaded = await loader.load();

    expect(loaded.source).toBe("cache");
    expect(loaded.theme.version).toBe("1.0.0");
  });

  it("supports pinned release versions", async () => {
    const storage = new MemoryThemeStorage();

    await publishTheme(storage, theme(), null);

    await publishTheme(storage, theme("2.0.0"), await revision(storage));

    const loader = new ThemeLoader({
      baseUrl: "https://themes.example.com",
      consumer: "jardim",
      version: "1.0.0",
      fallback: theme("0.1.0"),
      fetcher: storageFetcher(storage),
    });

    expect((await loader.load()).theme.version).toBe("1.0.0");
  });

  it("rejects tampered theme documents", async () => {
    const storage = new MemoryThemeStorage();

    await publishTheme(storage, theme(), null);

    const fetcher = storageFetcher(storage);

    const loader = new ThemeLoader({
      baseUrl: "https://themes.example.com",
      consumer: "jardim",
      fallback: theme("0.1.0"),
      fetcher: async (input, init) => {
        if (String(input).endsWith("/theme.json")) {
          return new Response("{}");
        }

        return fetcher(input, init);
      },
    });

    const loaded = await loader.load();

    expect(loaded.source).toBe("fallback");
    expect(loaded.error).toBe("Theme digest mismatch");
  });
});
