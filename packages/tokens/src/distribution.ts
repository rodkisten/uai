import { consumers, type Consumer } from "./contract";

import { immutableCache, pointerCache } from "./publication";

import type { ThemeStorage } from "./publisher";

interface DistributionPath {
  key: string;
  contentType: string;
  cacheControl: string;
}

function validConsumer(value: string): value is Consumer {
  return consumers.some((consumer) => consumer === value);
}

function resolvePath(pathname: string): DistributionPath | null {
  const parts = pathname.slice(1).split("/");

  const [consumer, version, filename] = parts;

  if (!consumer || !validConsumer(consumer)) {
    return null;
  }

  if (parts.length === 2 && version === "latest.json") {
    return {
      key: `${consumer}/latest.json`,
      contentType: "application/json",
      cacheControl: pointerCache,
    };
  }

  if (
    parts.length !== 3 ||
    !version ||
    !/^\d+\.\d+\.\d+$/.test(version) ||
    !filename ||
    !["theme.json", "theme.css", "release.json"].includes(filename)
  ) {
    return null;
  }

  return {
    key: `${consumer}/${version}/${filename}`,
    contentType: filename.endsWith(".css")
      ? "text/css; charset=utf-8"
      : "application/json",
    cacheControl: immutableCache,
  };
}

function errorResponse(status: number, message: string): Response {
  return Response.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

function artifactHeaders(path: DistributionPath, revision: string): Headers {
  return new Headers({
    "Content-Type": path.contentType,
    "Cache-Control": path.cacheControl,
    ETag: `"${revision}"`,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Expose-Headers": "ETag",
    "X-Content-Type-Options": "nosniff",
  });
}

export async function serveTheme(
  request: Request,
  storage: ThemeStorage,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return errorResponse(405, "Method not allowed");
  }

  const pathname = new URL(request.url).pathname;

  if (pathname === "/health") {
    return new Response(
      request.method === "HEAD"
        ? null
        : JSON.stringify({
            status: "ok",
            service: "uai-themes",
          }),
      {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const path = resolvePath(pathname);

  if (!path) {
    return errorResponse(404, "Theme artifact not found");
  }

  try {
    const artifact = await storage.read(path.key);

    if (!artifact) {
      return errorResponse(404, "Theme artifact not found");
    }

    const headers = artifactHeaders(path, artifact.revision);

    if (request.headers.get("If-None-Match") === headers.get("ETag")) {
      return new Response(null, {
        status: 304,
        headers,
      });
    }

    return new Response(request.method === "HEAD" ? null : artifact.body, {
      headers,
    });
  } catch {
    return errorResponse(503, "Theme storage unavailable");
  }
}
