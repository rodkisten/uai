import { describe, expect, it, vi } from "vitest";

import { R2ThemeStorage, type R2ThemeBucket } from "./r2-storage";

import { serveTheme } from "./distribution";

function fixture() {
  const bucket: R2ThemeBucket = {
    get: vi.fn(async () => null),
    put: vi.fn(async () => {
      throw new Error("Unexpected public write");
    }),
  };

  return {
    bucket,
    storage: new R2ThemeStorage(bucket),
  };
}

describe("public worker security", () => {
  it.each(["POST", "PUT", "PATCH", "DELETE"])(
    "rejects %s without writes",
    async (method) => {
      const { bucket, storage } = fixture();

      const response = await serveTheme(
        new Request("https://themes.example.com/admin/publish", { method }),
        storage,
      );

      expect(response.status).toBe(405);
      expect(bucket.put).not.toHaveBeenCalled();
    },
  );

  it.each([
    "/admin/publish",
    "/admin/rollback",
    "/jardim/private.json",
    "/jardim/1.0.0/private.json",
    "/unknown/latest.json",
    "/jardim/1.0.0/theme.json/extra",
  ])("rejects unexpected path %s", async (path) => {
    const { bucket, storage } = fixture();

    const response = await serveTheme(
      new Request(`https://themes.example.com${path}`),
      storage,
    );

    expect(response.status).toBe(404);
    expect(bucket.get).not.toHaveBeenCalled();
    expect(bucket.put).not.toHaveBeenCalled();
  });

  it("handles unavailable storage", async () => {
    const { bucket, storage } = fixture();

    vi.mocked(bucket.get).mockRejectedValueOnce(
      new Error("Storage unavailable"),
    );

    const response = await serveTheme(
      new Request("https://themes.example.com/jardim/latest.json"),
      storage,
    );

    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});
