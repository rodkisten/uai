import type { ThemeArtifact } from "./publication";

import type { StoredArtifact, ThemeStorage } from "./publisher";

export interface R2ThemeObject {
  etag: string;
  text: () => Promise<string>;
}

export interface R2ThemePutOptions {
  onlyIf: { etagDoesNotMatch: string } | { etagMatches: string };
  httpMetadata: {
    contentType: string;
    cacheControl: string;
  };
}

export interface R2ThemeBucket {
  get: (key: string) => Promise<R2ThemeObject | null>;

  put: (
    key: string,
    value: string,
    options: R2ThemePutOptions,
  ) => Promise<{ etag: string } | null>;
}

export class R2ThemeStorage implements ThemeStorage {
  constructor(private readonly bucket: R2ThemeBucket) {}

  async read(key: string): Promise<StoredArtifact | null> {
    const object = await this.bucket.get(key);

    if (!object) {
      return null;
    }

    return {
      body: await object.text(),
      revision: object.etag,
    };
  }

  async create(artifact: ThemeArtifact): Promise<boolean> {
    return this.compareAndSet(artifact, null);
  }

  async compareAndSet(
    artifact: ThemeArtifact,
    expectedRevision: string | null,
  ): Promise<boolean> {
    const onlyIf =
      expectedRevision === null
        ? { etagDoesNotMatch: "*" }
        : { etagMatches: expectedRevision };

    const result = await this.bucket.put(artifact.key, artifact.body, {
      onlyIf,
      httpMetadata: {
        contentType: artifact.contentType,
        cacheControl: artifact.cacheControl,
      },
    });

    return result !== null;
  }
}
