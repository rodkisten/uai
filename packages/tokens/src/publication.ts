import {
  consumers,
  validateTheme,
  type Consumer,
  type ThemeDocument,
} from "./contract";

import { compileThemeStylesheet } from "./compiler";

export interface ThemeRelease {
  schemaVersion: 1;
  consumer: Consumer;
  version: string;
  document: string;
  stylesheet: string;
  documentSha256: string;
  stylesheetSha256: string;
}

export interface ThemeArtifact {
  key: string;
  body: string;
  contentType: string;
  cacheControl: string;
}

export interface ThemePublication {
  release: ThemeRelease;
  artifacts: ThemeArtifact[];
}

export const immutableCache = "public, max-age=31536000, immutable";

export const pointerCache = "no-cache, must-revalidate";

export async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);

  const digest = await crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export function serialize(value: unknown): string {
  return JSON.stringify(value, null, 2) + "\n";
}

function sortTokens(tokens: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(tokens).sort(([left], [right]) => left.localeCompare(right)),
  );
}

export function canonicalTheme(input: ThemeDocument): ThemeDocument {
  const theme = validateTheme(input);

  return {
    ...theme,
    styles: {
      light: sortTokens(theme.styles.light),
      dark: sortTokens(theme.styles.dark),
    },
  };
}

export function releasePrefix(consumer: Consumer, version: string): string {
  if (!consumers.includes(consumer) || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error("Invalid release identity");
  }

  return `${consumer}/${version}`;
}

export function pointerKey(consumer: Consumer): string {
  if (!consumers.includes(consumer)) {
    throw new Error("Invalid consumer");
  }

  return `${consumer}/latest.json`;
}

export function validateRelease(
  input: unknown,
  consumer: Consumer,
): ThemeRelease {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid release");
  }

  const release = input as ThemeRelease;

  if (
    release.schemaVersion !== 1 ||
    release.consumer !== consumer ||
    typeof release.version !== "string"
  ) {
    throw new Error("Invalid release identity");
  }

  const prefix = releasePrefix(consumer, release.version);

  if (
    release.document !== `${prefix}/theme.json` ||
    release.stylesheet !== `${prefix}/theme.css`
  ) {
    throw new Error("Invalid artifact path");
  }

  for (const digest of [release.documentSha256, release.stylesheetSha256]) {
    if (typeof digest !== "string" || !/^[a-f0-9]{64}$/.test(digest)) {
      throw new Error("Invalid artifact digest");
    }
  }

  return release;
}

export async function createPublication(
  input: ThemeDocument,
): Promise<ThemePublication> {
  const theme = canonicalTheme(input);

  const prefix = releasePrefix(theme.consumer, theme.version);

  const document = serialize(theme);
  const stylesheet = compileThemeStylesheet(theme);

  const release: ThemeRelease = {
    schemaVersion: 1,
    consumer: theme.consumer,
    version: theme.version,
    document: `${prefix}/theme.json`,
    stylesheet: `${prefix}/theme.css`,
    documentSha256: await sha256(document),
    stylesheetSha256: await sha256(stylesheet),
  };

  return {
    release,
    artifacts: [
      {
        key: release.document,
        body: document,
        contentType: "application/json",
        cacheControl: immutableCache,
      },
      {
        key: release.stylesheet,
        body: stylesheet,
        contentType: "text/css; charset=utf-8",
        cacheControl: immutableCache,
      },
      {
        key: `${prefix}/release.json`,
        body: serialize(release),
        contentType: "application/json",
        cacheControl: immutableCache,
      },
    ],
  };
}
