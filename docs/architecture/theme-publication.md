# Theme publication

## Public distribution

Proposed origin: https://themes.migos.club

Object keys:

- {consumer}/{version}/theme.json
- {consumer}/{version}/theme.css
- {consumer}/{version}/release.json
- {consumer}/latest.json

Versioned objects are immutable.

Latest pointers use revalidation instead of immutable
caching.

## Publication protocol

1. Validate and canonicalize the theme.
2. Compile CSS.
3. Calculate SHA256 digests.
4. Create immutable objects conditionally.
5. Verify artifact integrity.
6. Activate the latest pointer with compare-and-set.

A failed pointer update must not overwrite another
publisher's release.

Unreferenced immutable artifacts may remain after
failed publication. Cleanup is a separate operation.

## Rollback

Rollback activates a previously verified release.

No versioned artifact is overwritten.

## Storage

The ThemeStorage interface defines conditional creation,
reads and compare-and-set.

The memory adapter is the reference implementation
used by the regression suite.

A Cloudflare R2 adapter must implement these semantics
using conditional object operations, not a separate
read followed by an unconditional write.

Production storage is not provisioned by this change.

## Authentication

The future administrative publisher must be protected
by Cloudflare Access and server-side authorization.

R2 write credentials must never reach browsers.

Only validated theme artifacts are publicly readable.

## Runtime

The remote loader supports HTTPS, pinned releases,
latest pointers, request timeouts, integrity checks,
last-known-good memory cache and bundled fallback.

The loader consumes validated JSON rather than injecting
arbitrary remote CSS.

Persistent offline caching and polling are future
extensions.

## Tweakcn

The import adapter accepts light and dark style maps.

Unsupported, invalid and duplicate tokens are reported.

The adapter must not silently publish a partial import.

The actual editor integration remains subject to the
verified upstream state and export contracts.

## Notifications

After successful activation, a future Orbot integration
may dispatch theme.published events with consumer,
version, schemaVersion and changedTokens.

Dispatch failure must not corrupt the active pointer.
