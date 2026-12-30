# Thanos Snap 0.2.0 · Windows verification

**29 December 2026** · Windows x64 · `feature/reversible-snap` · baseline [76bd761](https://github.com/Razee4315/THANOS-SNAP/commit/76bd7617689f12cbae566618fb2aeb4a2297c82c)

The original preview selected a subfolder for recursive deletion. The new preview picked only two of the five eligible files. Cancelling left the fixture unchanged. After confirmation, restart and restore, **all original names and SHA-256 hashes matched**, including the nested duplicate. All filesystem exercises used allowlisted synthetic data outside the checkout. The original app was cancelled before execution.

## Matched Windows captures

Both versions used the same seven direct entries at 900 × 700 logical pixels and 125% display scaling. Names within the random draw vary. Absolute paths are masked.

| State | Original | Rebuilt |
| --- | --- | --- |
| Home | [Original](review/before-home.png) | [Rebuilt](../screenshot/home.png) |
| Review | ![Original preview with a folder among the three removals](review/before-preview.png) | ![New preview with two file picks and the folder excluded](../screenshot/Preview-Change.png) |
| Confirmation | [Original](review/before-confirm.png) | [Rebuilt](../screenshot/confirmation.png) |
| Settings | [Original](review/before-settings.png) | [Rebuilt](../screenshot/setting.png) |

Three layouts were rendered against the same sample. [Orbit](review/01-orbit.png) put the count beside a single inventory with visible reasons for exclusions. This made it easier to compare kept and selected files without leaving the list. [Ledger](review/02-ledger.png) emphasized typography and a wide table. [Twin](review/03-twin.png) separated the two groups and left less space for long names. Orbit became the product design, including the fragmented disk icon, [Daylight](review/daylight-preview.png) and [Nebula](review/nebula-preview.png).

## Desktop and regression checks

| Check | Result |
| --- | --- |
| Portable executable | In `Orbit samples`, only `Orbits.csv` and `Sundial.wav` moved. The [log](../screenshot/result.png) showed 3 kept, 2 skipped, 0 failed and 0 unattempted. `.env` and `Observations\Eclipse.txt` were unchanged. |
| Recovery | After restart the [saved move](../screenshot/recovery.png) reopened the [review](review/after-restore-preview.png). Both files [returned](review/after-restored.png) with their original hashes. The empty recovery folder and receipt were gone. |
| NSIS and MSI | The extracted NSIS app completed a separate round trip with `Atlas.png` and `Eclipse.txt`. The MSI app stopped for a changed or missing file and a [restore collision](review/blocked-overwrite.png). Retry succeeded after separating the conflict. |
| Safety and cancellation | 24 Rust tests passed in each of debug and release. Cases include 0–204 eligible counts, protected names, hard links, real junctions, swapped paths, locked files, late additions, replay, partial failures and interrupted recovery. During [live progress](review/progress.png), [keyboard Stop](review/progress-stop.png) preserved all 550 synthetic hashes. |
| Interface | 6 Bun tests passed with 52 assertions. Three independent reviewers used the real app with separate sample folders and no source access. Their reports led to fixes for focus return and trapping, Escape after filtering, clipped confirmation guidance, a horizontal scrollbar and confusing restore wording. The compact reviewer retested the final portable build and confirmed the earlier issues were resolved. |
| Accessibility | Checked the unpacked ZIP and installer app at 480 × 500 through 1120 × 740. Across 37 states, axe-core 4.14.1 reported zero violations. Two compact scroll areas needed manual contrast review. A separate check of 1,213 active text samples found a minimum of 5.54:1. [Compact confirmation](review/compact-confirm.png), forced colors, reduced motion, pagination and long Unicode names were exercised. |
| OCR | Windows OCR matched 116 of 117 labels on 57 captures. The only mismatch was “Stay here” in the unused Twin concept, visually verified. No personal path matches appeared. |
| Build and integrity | Frozen Bun install, TypeScript, Vite, Rust formatting, Clippy with warnings denied and locked Tauri builds passed. Bun audit checked 66 packages and Cargo audit checked 402 crates without a reported vulnerability. The standalone, ZIP, NSIS and MSI app payloads matched byte for byte. Windows Defender reported no threats on the four artifacts. |

A separate launch without a debugging connection exposed the expected title and four main controls through Windows UI Automation after 1.16 seconds in this run. The app closed with exit code 0.

The executable SHA-256 was `549c5f39307e68a2b65944908b2c66a26daf8df3caaf007745adffc6ad4d35b6`. Local packages, checksums and the offline report are generated outside version control under `out\`.

## Limits

- The OS denied creating a real file symlink with error 1314. No privileges were changed. The file-symlink case was filtered out of both runs. Reparse-attribute rejection, hard links and real junction substitutions passed.
- The installers are unsigned. Their contents were extracted and the actual programs launched. The installation and uninstall wizards were not run. The automated and visual checks did not include a live screen-reader session.
- This version requires fixed local NTFS storage. Recovery uses the same disk. A crash before history is saved, moved or modified items, profile loss or name conflicts can require manual recovery in File Explorer. Keep a separate backup.
