# Theme Studio upstream architecture

## Tweakcn

Upstream: jnsahaj/tweakcn.
Fork: rodkisten/tweakcn.
License: Apache-2.0.

The verified upstream revision and fork identity are
recorded in the upstream manifest.

UAI integrates through explicit component and theme
contracts. The Tweakcn application remains a separate
Git repository with its upstream history preserved.

## Shadcn

Candidate mappings reference immutable upstream commits.

Primitive families are identified using AST imports.

A structural match or compatible primitive family does
not establish historical provenance or compatibility.

The original provenance manifest remains authoritative.

## Review

Review entries contain base, local, upstream and
optional candidate sources, with SHA256 hashes.

The data contract is prepared for a future Pierre Diff
adapter. No candidate can be applied automatically.

## Remaining integration

- Tweakcn editor and preview integration.
- Shared theme runtime and token validation.
- Interactive Pierre Diff review.
- Historical shadcn baseline verification.
- Comment-preserving semantic merge improvements.
