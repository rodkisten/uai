# Tweakcn integration

UAI owns the canonical theme contract, validation,
versioning, distribution and shared components.

The Tweakcn fork remains responsible for visual editing.

## Bridge

- exportEditorStyles: canonical theme to editor styles.
- mergeEditorStyles: preserve unsupported editor settings.
- applyEditorStyles: validate edits and calculate token diff.
- nextThemeVersion: propose an explicit release version.

Unsupported tokens are reported rather than silently
becoming part of the UAI distribution contract.

## Preview

The Ladle ThemeBridge story uses real UAI components,
the production ThemeLoader and scoped theme runtime.

Drafts are local. Loading a theme does not publish it.
The public distribution Worker remains read-only.

## Upstream integration

The fork integration must bind the bridge to the actual
editor store and preserve upstream behavior.

Do not duplicate the editor, replace generated CSS
classes or create a second canonical theme schema.

The authenticated publisher and rollback UI are separate
from the public distribution service.
