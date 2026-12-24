import type { ThemeArtifact } from "../publication";

import type { StoredArtifact, ThemeStorage } from "../publisher";

export class MemoryThemeStorage implements ThemeStorage {
  private readonly objects = new Map<string, StoredArtifact>();

  private revision = 0;

  async read(key: string): Promise<StoredArtifact | null> {
    const value = this.objects.get(key);

    return value ? { ...value } : null;
  }

  async create(artifact: ThemeArtifact): Promise<boolean> {
    if (this.objects.has(artifact.key)) {
      return false;
    }

    this.write(artifact);

    return true;
  }

  async compareAndSet(
    artifact: ThemeArtifact,
    expectedRevision: string | null,
  ): Promise<boolean> {
    const current = this.objects.get(artifact.key);

    if ((current?.revision ?? null) !== expectedRevision) {
      return false;
    }

    this.write(artifact);

    return true;
  }

  private write(artifact: ThemeArtifact) {
    this.revision += 1;

    this.objects.set(artifact.key, {
      body: artifact.body,
      revision: String(this.revision),
    });
  }
}
