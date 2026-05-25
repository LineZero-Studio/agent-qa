# Code Reuse Inventory

## Status

Completed

## Goal

Identify exactly which files from `legacy-qa-extension` will be copied, adapted, or discarded.

## Dependencies

- Repo workspace

## Scope

- Review old extension, API, and contract package files.
- Produce a short reuse map in project docs or implementation notes.
- Mark modules as copy, adapt, reference-only, or discard.
- Identify old concepts that must be removed: immutable sessions, forks, canonical versions, and old `@qa-notes/*` imports.

## Out Of Scope

- Performing the actual copy.
- Refactoring copied source.

## Acceptance Criteria

- There is a documented reuse map in `docs/code-reuse-inventory.md`.
- The map identifies source paths in `legacy-qa-extension`.
- The map calls out old product assumptions that must not survive into Agent QA.

## Verification

- Reuse map created and ready to review before extension migration starts.
