# UAI Theme Runtime

## Contract

Theme documents contain a schema version, identity,
semantic version, consumer and light/dark token maps.

Token maps are partial overrides of the shared UAI
stylesheet.

Only explicitly supported tokens are accepted.

CSS injection and external resource references are
rejected by the token validator.

The initial validator supports a restricted set of
color syntaxes and dimension units. Browser-level
color validity and contrast checks remain separate.

## Runtime

Theme variables are mounted on an HTMLElement or
the host element of a ShadowRoot.

A runtime handle owns one target, supports updates
and restores previous inline values on disposal.

The shared component stylesheet must already be
loaded in the corresponding document or shadow root.

## Consumers

Initial presets exist for Mosaico, X3, Jardim, Orb,
Userscripts and Ladle.

These presets are provisional preview defaults,
not migrations of existing production themes.

## Preview

Ladle provides an interactive Theme Studio story
using actual UAI components.

The preview supports consumer selection, mode,
colors, radius and CSS export.

## Tweakcn

The fork remains an independent repository.

Structural discovery records editor, theme, preview,
store and export modules at an immutable revision.

The next integration step will adapt the verified
Tweakcn theme model to the UAI contract.

## Publication

Remote theme storage, authenticated publishing,
version manifests, cache policy and rollback are
not enabled yet.
