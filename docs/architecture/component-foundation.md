# UAI Component Foundation

UAI is the canonical destination, not automatically the
preferred implementation source.

## Sources

- Mosaico Studio
- Mosaico X3
- Mosaico shared-ui
- Userscripts CF
- Jardim
- Orb
- Existing UAI registry

## Import rules

- Preserve public contracts and consumer behavior.
- Compare immutable Git revisions.
- Treat identical hashes as deduplication candidates.
- Treat AST differences as review requirements.
- Never infer implementation superiority from file size.
- Preserve Base UI and Radix contracts.
- Abstract portal containers through consumer configuration.
- Express visual differences through tokens and variants.
- Never rewrite consumer classes during builds.
- Preserve existing logger, summary and CI exports.
- Publish internal packages through GitHub Packages.

## Upstream provenance

Every imported component must retain repository, revision,
source path, source fingerprint and AST fingerprint.

A candidate is not an approved import.

## Scanner limitations

The initial scanner uses syntactic AST analysis.
It does not prove semantic or behavioral equivalence.
Inherited props, aliased exports and compound components
require additional semantic analysis and tests.

Dirty consumer checkouts are audited at committed HEAD.
No consumer files are modified.
