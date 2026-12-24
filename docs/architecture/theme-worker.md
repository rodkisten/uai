# Theme distribution Worker

Workspace: apps/theme-distribution

Proposed Worker: uai-theme-distribution

Proposed bucket: uai-themes

Binding: THEMES

Proposed origin: https://themes.migos.club

The public Worker delegates to the distribution handler.
Only GET and HEAD are supported.

The R2 bucket must remain private. Administrative writes
require a separate authenticated boundary.

Production deployment requires official binding types,
real conditional-write tests, custom domain validation,
TLS, cache revalidation and CORS checks.

The current workspace is a read-only Worker bootstrap.
Cloudflare resources are not provisioned by this change.

Workspace registration uses a structural YAML parser
installed outside the repository. Existing workspace
configuration and build permissions are preserved.
