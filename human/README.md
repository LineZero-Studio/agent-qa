# Human-editable Defaults

These files are for developer experience only. They are intended to make common product copy and UI defaults easy for a human to edit without hunting through application internals.

They are not a user-facing settings system.

Files:

- `copy.ts`: labels, warnings, confirmation text, empty states, and share text.
- `ui-defaults.ts`: behavior and layout defaults used by the extension.
- `theme.css`: CSS variables for visual defaults.

Implementation should validate these values during build or startup and fail fast with clear errors when values are invalid.
