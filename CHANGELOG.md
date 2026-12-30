# Changelog

## Unreleased

### Changed

- The Windows 0.2 build draws half of eligible top-level files, rounded down. It moves only the reviewed files into a visible local recovery folder and never selects folders.
- The native picker, single-use preview, typed confirmation, identity and content checks and no-overwrite renames replace the permanent deletion command.
- The operation log distinguishes moved, restored, kept, skipped, failed and unattempted files. Stop and partial failures leave completed moves available for recovery.
- The new workspace includes filename search, status filters, keyboard navigation, an original split-orbit icon and illustration, three themes, compact layouts and reduced motion.
- The storage boundary currently supports Windows fixed local NTFS volumes. Unsupported targets fail closed.
- Ordinary CI builds and tests with read-only permissions. It no longer creates tags or releases.

### Added

- Saved moves using Windows-protected receipts, a separate restore review and manual File Explorer guidance.
- Guarded Windows fixture tests for links, changed paths, cancellation, interruption, conflicts and restoration. Frontend tests cover selection display, confirmation and local history.

## 0.1.0 — 2026-01-26

The [initial version](https://github.com/Razee4315/THANOS-SNAP/releases) introduced random removal, protected patterns, a preview, confirmation, execution and summary screens, custom window controls and three themes. That version could permanently delete files and folders. Its operations cannot be recovered through the new app.
