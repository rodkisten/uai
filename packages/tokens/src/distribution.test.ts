import { describe, expect, it } from "vitest";

import {
  createConsumerTheme,
  diffThemes,
  publishTheme,
  serveTheme,
} from "./index";

import { MemoryThemeStorage } from "./testing/memory-storage";

async function fixture() {
  const storage = new MemoryThemeStorage();

  const theme = createConsumerTheme("jardim");

  const release = await publishTheme(storage, theme, null);

  function request(path: string, init?: RequestInit) {
    return serveTheme(
      new Request(`https://themes.example.com${path}`, init),
      storage,
    );
  }

  return { request, release, storage };
}

describe("public theme distribution", () => {
  it("serves revalidated latest pointers", async () => {
    const { request } = await fixture();

    const response = await request("/jardim/latest.json");

    expect(response.status).toBe(200);

    expect(response.headers.get("Cache-Control")).toContain("no-cache");
  });

  it("serves immutable versioned CSS", async () => {
    const { request, release } = await fixture();

    const response = await request(`/${release.stylesheet}`);

    expect(response.status).toBe(200);

    expect(response.headers.get("Content-Type")).toContain("text/css");

    expect(response.headers.get("Cache-Control")).toContain("immutable");
  });

  it("supports conditional reads", async () => {
    const { request } = await fixture();

    const first = await request("/jardim/latest.json");

    const response = await request("/jardim/latest.json", {
      headers: {
        "If-None-Match": first.headers.get("ETag")!,
      },
    });

    expect(response.status).toBe(304);
    expect(await response.text()).toBe("");
  });

  it("supports HEAD", async () => {
    const { request } = await fixture();

    const response = await request("/jardim/latest.json", { method: "HEAD" });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
  });

  it("rejects public write operations", async () => {
    const { request } = await fixture();

    const response = await request("/jardim/latest.json", { method: "PUT" });

    expect(response.status).toBe(405);
  });

  it("does not expose administrative paths", async () => {
    const { request } = await fixture();

    expect((await request("/admin/publish")).status).toBe(404);
  });

  it("rejects unknown consumers", async () => {
    const { request } = await fixture();

    expect((await request("/unknown/latest.json")).status).toBe(404);
  });

  it("rejects unexpected object paths", async () => {
    const { request } = await fixture();

    expect((await request("/jardim/secret.json")).status).toBe(404);
  });

  it("does not cache missing releases", async () => {
    const { request } = await fixture();

    const response = await request("/jardim/9.9.9/theme.json");

    expect(response.status).toBe(404);

    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});

describe("theme change intelligence", () => {
  it("detects modified tokens", () => {
    const before = createConsumerTheme("jardim");

    const after = structuredClone(before);

    after.styles.dark.primary = "#123456";

    expect(diffThemes(before, after)).toEqual([
      {
        mode: "dark",
        token: "primary",
        previous: "#f97316",
        next: "#123456",
      },
    ]);
  });

  it("detects removed tokens", () => {
    const before = createConsumerTheme("orb");

    const after = structuredClone(before);

    delete after.styles.dark.primary;

    expect(diffThemes(before, after)).toContainEqual({
      mode: "dark",
      token: "primary",
      previous: "#8b5cf6",
      next: null,
    });
  });

  it("rejects cross-consumer comparisons", () => {
    expect(() =>
      diffThemes(createConsumerTheme("orb"), createConsumerTheme("x3")),
    ).toThrow();
  });
});
