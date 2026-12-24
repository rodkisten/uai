import { validateTheme, type Consumer, type ThemeDocument } from "./contract";

import {
  pointerKey,
  releasePrefix,
  sha256,
  validateRelease,
} from "./publication";

export interface ThemeLoaderOptions {
  baseUrl: string;
  consumer: Consumer;
  fallback: ThemeDocument;
  version?: string;
  timeoutMs?: number;
  fetcher?: typeof fetch;
}

export interface LoadedTheme {
  theme: ThemeDocument;
  source: "remote" | "cache" | "fallback";
  error?: string;
}

function normalizeBase(input: string): URL {
  const url = new URL(input);

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("Invalid theme distribution URL");
  }

  if (!url.pathname.endsWith("/")) {
    url.pathname += "/";
  }

  return url;
}

async function readRemote(
  fetcher: typeof fetch,
  base: URL,
  key: string,
  signal: AbortSignal,
  cache: RequestCache,
): Promise<string> {
  const url = new URL(key, base);

  if (url.origin !== base.origin) {
    throw new Error("Invalid artifact origin");
  }

  const response = await fetcher(url, {
    signal,
    cache,
    redirect: "error",
    credentials: "omit",
  });

  if (!response.ok) {
    throw new Error(`Theme request failed: ${response.status}`);
  }

  const body = await response.text();

  if (body.length > 65536) {
    throw new Error("Theme artifact too large");
  }

  return body;
}

export class ThemeLoader {
  private cached?: ThemeDocument;

  private readonly base: URL;

  private readonly fallback: ThemeDocument;

  private readonly options: ThemeLoaderOptions;

  constructor(options: ThemeLoaderOptions) {
    this.base = normalizeBase(options.baseUrl);
    this.options = options;
    this.fallback = validateTheme(options.fallback);

    if (this.fallback.consumer !== options.consumer) {
      throw new Error("Fallback consumer mismatch");
    }
  }

  private async remote(signal: AbortSignal): Promise<ThemeDocument> {
    const { consumer, version, fetcher = fetch } = this.options;

    const key = version
      ? `${releasePrefix(consumer, version)}/release.json`
      : pointerKey(consumer);

    const manifest = await readRemote(
      fetcher,
      this.base,
      key,
      signal,
      version ? "default" : "no-cache",
    );

    const release = validateRelease(JSON.parse(manifest), consumer);

    if (version && release.version !== version) {
      throw new Error("Pinned version mismatch");
    }

    const document = await readRemote(
      fetcher,
      this.base,
      release.document,
      signal,
      "default",
    );

    if ((await sha256(document)) !== release.documentSha256) {
      throw new Error("Theme digest mismatch");
    }

    const theme = validateTheme(JSON.parse(document));

    if (theme.consumer !== consumer || theme.version !== release.version) {
      throw new Error("Theme identity mismatch");
    }

    return theme;
  }

  async load(): Promise<LoadedTheme> {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      this.options.timeoutMs ?? 5000,
    );

    try {
      const theme = await this.remote(controller.signal);

      this.cached = theme;

      return {
        theme,
        source: "remote",
      };
    } catch (error) {
      return {
        theme: this.cached ?? this.fallback,
        source: this.cached ? "cache" : "fallback",
        error: error instanceof Error ? error.message : "Theme load failed",
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}
