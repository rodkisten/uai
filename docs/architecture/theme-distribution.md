# Theme distribution adapter

The R2ThemeStorage adapter implements ThemeStorage
using conditional object writes.

Immutable object creation uses etagDoesNotMatch "*".

Pointer replacement uses etagMatches with the
previous revision.

The public distribution handler accepts only known
consumer names, release versions and artifact names.

Versioned responses are immutable. Latest pointers
require revalidation. Missing artifacts are not cached.

Public write methods and administrative paths are
not exposed by the distribution handler.

Theme diffs report token additions, removals and
modifications independently for light and dark modes.

The R2 regression suite uses a simulated bucket.
Production binding compatibility and real conditional
write behavior require Cloudflare integration tests.

The Worker deployment, bucket, custom domain and
administrative authentication are separate steps.

The Tweakcn source discovery report identifies actual
editor exports before modifying the upstream fork.
