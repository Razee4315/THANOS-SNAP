# Security policy

## Report a vulnerability privately

Please email [saqlainrazee@gmail.com](mailto:saqlainrazee@gmail.com) with the affected version, Windows build, impact and steps to reproduce using synthetic files. Include a suggested fix if you have one. Redact personal paths and file contents. Please keep the report private while we investigate. We will respond within 48 hours and work with you to address the issue.

## Scope

This document describes the 0.2 Windows code. Historical 0.1 builds can permanently delete directories. Do not use them for reversible moves. This utility cannot decide which files matter to you. Try it on disposable copies and keep an independent backup.

## How a move is authorized

- The native folder picker supplies the target. The webview cannot send a path or list of filenames to the move command. Rust holds one active preview and requires its identifier, the review acknowledgement and the exact action and count. A successful authorization consumes the preview.
- The native boundary requires a fixed local NTFS volume. It checks every directory component without following reparse points, verifies resolved paths and identities and denies delete sharing along the chain. Drive roots, UNC and device paths, system areas, profile roots, known sync paths and repository markers are blocked. See [path policy](src-tauri/src/policy.rs).
- The draw includes only eligible, single-link regular files at the top level. Subfolders and protected entries stay out of the draw. Ambiguous names or an incomplete scan stop review.
- Before moving anything, the app checks the inventory, locks all selected sources, verifies identity, metadata and SHA-256 content, then rechecks the parent chain and inventory. Each move uses the held source and a verified [directory-relative Windows rename](https://learn.microsoft.com/en-us/windows-hardware/drivers/ddi/ntifs/ns-ntifs-_file_rename_information) without replacement.
- A stop or first error halts subsequent moves. The log distinguishes completed, kept, skipped, failed and unattempted items. A failed verification never triggers a redraw or permanent fallback. There is no recursive delete, file purge or unattended mode.

## Recovery and privacy

Recovery keeps the original files and filenames in a visible recovery subfolder inside the selected folder. The operation is a sequence of individual renames. Interrupting it can leave files split between the two folders. The app can retire only its own verified empty recovery directory after a restore or a move that transferred no files.

WebView2 local storage holds appearance settings and opaque receipts protected with [Windows DPAPI](https://learn.microsoft.com/en-us/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata) for the current Windows user. Receipts include paths, identities, metadata and checksums. They contain no copies of the files. The app needs no remote service to select, move or restore files. Local protection does not defend against malicious software running as the same Windows user.

Restoration needs a separate review and confirmation. It verifies the original destination, recovery directory, names, identities and contents and refuses collisions. Keep the recovery directory intact. Moving folders, clearing application data, changing accounts, a crash before saving the receipt or running out of local storage can prevent automatic restore. In File Explorer, look in the original folder for `Snap Recovery - …` and return the files manually. Preserve both copies on a conflict. A separate backup is the only protection against loss of the recovery folder or disk.

The name and sync rules cover known cases only. Avoid shared or actively synchronized folders and locations used by other applications. A local move can still disrupt a program that expects the original path.
