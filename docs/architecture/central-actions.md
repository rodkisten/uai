# Central GitHub Actions

UAI consumes shared automation from rodkisten/github.

Canonical reference: `rodkisten/github@main`.

Existing central contracts include setup-node, setup-pnpm,
node-ci, filtered-ci, execute and package-module.

Migration must preserve:

- GitHub Packages authentication under pnpm 12.
- Frozen lockfile and supply-chain policies.
- TypeScript 7 application typechecks.
- Isolated TypeScript 6 AST and ESLint tooling.
- Scanner, utilities and shared UI tests.
- Registry artifact upload and release contracts.

Do not replace a verified workflow with an unverified
central contract. Validate the central action inputs and
outputs before migration.
