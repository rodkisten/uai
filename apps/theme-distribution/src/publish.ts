import {
  validateTheme,
} from "@rodkisten/uai-tokens/contract";
import {
  nextThemeVersion,
} from "@rodkisten/uai-tokens/editor-bridge";
import {
  publishTheme,
  type ThemeStorage,
} from "@rodkisten/uai-tokens/publisher";
import {
  pointerKey,
  validateRelease,
  canonicalTheme,
  serialize,
} from "@rodkisten/uai-tokens/publication";

const maxBody = 65536;

function json(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

async function authorized(
  request: Request,
  secret: string | undefined,
) {
  if (!secret || secret.length < 32) return false;

  const header = request.headers.get("Authorization");

  if (!header?.startsWith("Bearer ")) return false;

  const encoder = new TextEncoder();

  const digest = (value: string) =>
    crypto.subtle.digest(
      "SHA-256",
      encoder.encode(value),
    );

  const [actual, expected] = await Promise.all([
    digest(header.slice(7)),
    digest(secret),
  ]);

  const left = new Uint8Array(actual);
  const right = new Uint8Array(expected);

  let difference = 0;

  for (let i = 0; i < left.length; i++) {
    difference |= left[i] ^ right[i];
  }

  return difference === 0;
}

async function readPayload(request: Request) {
  const reader = request.body?.getReader();

  if (!reader) throw new Error("Missing body");

  const decoder = new TextDecoder();
  let body = "";
  let size = 0;

  try {
    while (true) {
      const chunk = await reader.read();

      if (chunk.done) break;

      size += chunk.value.byteLength;

      if (size > maxBody) {
        await reader.cancel();
        throw new Error("Body too large");
      }

      body += decoder.decode(chunk.value, {
        stream: true,
      });
    }

    body += decoder.decode();

    const value = JSON.parse(body);

    return {
      baseline: validateTheme(value.baseline),
      draft: validateTheme(value.draft),
    };
  } finally {
    reader.releaseLock();
  }
}

export async function handlePublish(
  request: Request,
  storage: ThemeStorage,
  secret: string | undefined,
): Promise<Response> {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  if (!(await authorized(request, secret))) {
    return json({ error: "Unauthorized" }, 401);
  }

  let payload: Awaited<ReturnType<typeof readPayload>>;

  try {
    payload = await readPayload(request);
  } catch {
    return json({ error: "Invalid theme payload" }, 400);
  }

  const { baseline, draft } = payload;

  if (baseline.consumer !== draft.consumer) {
    return json({ error: "Consumer mismatch" }, 400);
  }

  try {
    const pointer = await storage.read(
      pointerKey(draft.consumer),
    );

    let version = "0.1.0";

    if (pointer) {
      const release = validateRelease(
        JSON.parse(pointer.body),
        draft.consumer,
      );

      const document = await storage.read(
        release.document,
      );

      if (!document) {
        return json({
          error: "Published document unavailable",
        }, 503);
      }

      const published = canonicalTheme(
        validateTheme(JSON.parse(document.body)),
      );

      if (
        serialize(published) !==
        serialize(canonicalTheme(baseline))
      ) {
        return json({
          error: "Published theme changed",
          version: release.version,
        }, 409);
      }

      version = nextThemeVersion(release.version);
    }

    const theme = canonicalTheme({
      ...draft,
      version,
    });

    const release = await publishTheme(
      storage,
      theme,
      pointer?.revision ?? null,
    );

    return json({ theme, release }, 201);
  } catch (error) {
    if (
      error instanceof Error &&
      /concurrent|immutable|already exists/i.test(
        error.message,
      )
    ) {
      return json({
        error: "Concurrent publication",
      }, 409);
    }

    return json({
      error: "Publication unavailable",
    }, 503);
  }
}
