import { type Consumer, type ThemeDocument } from "./contract";

import {
  createPublication,
  pointerCache,
  pointerKey,
  releasePrefix,
  serialize,
  sha256,
  validateRelease,
  type ThemeArtifact,
  type ThemeRelease,
} from "./publication";

export interface StoredArtifact {
  body: string;
  revision: string;
}

export interface ThemeStorage {
  read: (key: string) => Promise<StoredArtifact | null>;

  create: (artifact: ThemeArtifact) => Promise<boolean>;

  compareAndSet: (
    artifact: ThemeArtifact,
    expectedRevision: string | null,
  ) => Promise<boolean>;
}

async function putImmutable(storage: ThemeStorage, artifact: ThemeArtifact) {
  if (await storage.create(artifact)) {
    return;
  }

  const existing = await storage.read(artifact.key);

  if (existing?.body !== artifact.body) {
    throw new Error(`Immutable artifact conflict: ${artifact.key}`);
  }
}

async function verifyArtifact(
  storage: ThemeStorage,
  key: string,
  digest: string,
) {
  const artifact = await storage.read(key);

  if (!artifact || (await sha256(artifact.body)) !== digest) {
    throw new Error(`Artifact integrity failure: ${key}`);
  }
}

export async function activateRelease(
  storage: ThemeStorage,
  consumer: Consumer,
  version: string,
  expectedRevision: string | null,
): Promise<ThemeRelease> {
  const prefix = releasePrefix(consumer, version);

  const stored = await storage.read(`${prefix}/release.json`);

  if (!stored) {
    throw new Error("Release not found");
  }

  const release = validateRelease(JSON.parse(stored.body), consumer);

  if (release.version !== version) {
    throw new Error("Release version mismatch");
  }

  await Promise.all([
    verifyArtifact(storage, release.document, release.documentSha256),
    verifyArtifact(storage, release.stylesheet, release.stylesheetSha256),
  ]);

  const updated = await storage.compareAndSet(
    {
      key: pointerKey(consumer),
      body: serialize(release),
      contentType: "application/json",
      cacheControl: pointerCache,
    },
    expectedRevision,
  );

  if (!updated) {
    throw new Error("Concurrent theme publication");
  }

  return release;
}

export async function publishTheme(
  storage: ThemeStorage,
  theme: ThemeDocument,
  expectedRevision: string | null,
): Promise<ThemeRelease> {
  const publication = await createPublication(theme);

  for (const artifact of publication.artifacts) {
    await putImmutable(storage, artifact);
  }

  return activateRelease(
    storage,
    publication.release.consumer,
    publication.release.version,
    expectedRevision,
  );
}
