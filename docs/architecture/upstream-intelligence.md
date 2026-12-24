# UAI Upstream Intelligence

## Ownership

UAI owns component provenance, comparison, merge proposals,
theme contracts and upstream synchronization tooling.

Code Standards owns centralized CI/CD workflow migration.

## Three-way comparison

Each imported component records its original repository,
commit, path, source hash and current local hash.

The upstream engine compares three immutable inputs:

- Original imported source.
- Current UAI implementation.
- Source from the upstream repository reference.

Original source hashes must match before comparison.

## Merge policy

The AST engine identifies top-level declarations independently
of indentation and whitespace between syntax tokens.

Independent changes to existing declarations can be merged
into a candidate.

Concurrent changes to the same declaration, ambiguous
identities, unsupported statements and structural changes
require review.

Candidates are never written into active component files.

A syntactically valid candidate is not proof of behavioral
compatibility. Import adaptation, semantic validation,
typechecking and regression tests remain mandatory.

## Upstream providers

Imported Mosaico components retain Mosaico provenance.

Direct shadcn tracking requires an explicit mapping to
the correct style, primitive implementation and upstream
revision.

Tweakcn will be maintained as a separate Git fork after
repository and license verification.

## Review

Reports contain original, local and upstream snapshots,
candidate sources, commit identifiers and conflict metadata.

These artifacts provide the input for a future Pierre Diff
review interface.

No automatic application or publication is enabled.
