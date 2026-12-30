# Thanos Snap

Pick a folder and see which half survives the draw. Thanos Snap shuffles the eligible files, rounds down, and shows **every choice before anything moves**. Five eligible files give you two picks. With zero or one, there is nothing to move.

![A preview showing the two selected files, three kept files and two exclusions](screenshot/Preview-Change.png)

> **Use a disposable copy and keep a separate backup.** This version moves originals into a local recovery folder on the same disk. Earlier versions could permanently delete files and folders. Their behavior differs from the version described here.

## Try a draw

1. Open **Thanos Snap** on Windows and select **Choose folder**. Pick a small, ordinary folder on a fixed local NTFS drive.
2. Check the full path and review **Move**, **Keep** and **Skipped**. Use **Ctrl+F** to search filenames. Filters only change the view. The selection stays fixed until you cancel the preview.
3. Choose **Review** to see the destination and the full list of picks. To proceed, check the review box, type the exact phrase shown, such as `MOVE 2`, and press **Move 2 files**. Closing the dialog returns to the same selection. Cancelling the preview discards it.
4. Read the operation log. **Stop** requests a halt. A move already in progress may finish. Completed moves stay in recovery, and the log counts failed and unattempted files separately.

Only files directly inside the chosen folder enter the draw. Folders, links, hidden or read-only entries, offline files, dotfiles, executables, common lockfiles, keys and other [protected names](src-tauri/src/policy.rs) are excluded. Thanos Snap never traverses a subfolder to find more candidates.

The app rejects unsafe paths, unsupported storage, known system and sync locations, repository trees, ambiguous names and folders with more than 4,000 direct entries. It reads the selected files to verify their contents, so large files take longer. If the folder changes during review, choose it again and inspect a fresh draw. There is no automatic replacement for a missing pick.

## Get the files back

Choose **Restore files** in the log, or reopen **Recovery** on the home screen under the same Windows account. Use **Review restore**, check the names, then confirm with the separate restore phrase, such as `RESTORE 2`. Existing files block restoration. Resolve any conflicts without overwriting either copy and try again.

The originals are in a visible `Snap Recovery - …` subfolder of the chosen folder. Keep it intact. A complete restore retires the verified empty subfolder. If a crash, changed path, modified file or lost local history prevents automatic restore, open that subfolder in File Explorer. Inspect the originals and move them back manually, keeping both versions of any conflicting file. Losing the disk or deleting that subfolder can lose the originals.

| Choose a folder | Review the move |
| --- | --- |
| ![The home screen with a split orbital illustration](screenshot/home.png) | ![Confirmation listing the picks, destination and required phrase](screenshot/confirmation.png) |
| **Inspect the result** | **Return to a saved move** |
| ![Operation log with separate status counts](screenshot/result.png) | ![Recovery view with a saved move and manual steps](screenshot/recovery.png) |

**Settings** includes Eclipse, Daylight and Nebula themes and a reduced-motion preference. The app also respects the Windows motion preference. Fonts, icons and illustrations are bundled locally.

## Build on Windows

Use Windows x64 with WebView2, Visual Studio C++ build tools and the Windows SDK, stable Rust with the MSVC toolchain, Bun and Node.js. The commands below assume this version of the source is checked out. The [repository](https://github.com/Razee4315/THANOS-SNAP) and [release history](https://github.com/Razee4315/THANOS-SNAP/releases) may contain older builds.

```powershell
git clone https://github.com/Razee4315/THANOS-SNAP.git
cd THANOS-SNAP
bun install --frozen-lockfile --ignore-scripts
bun run test
bun run tauri dev
```

Use the desktop app to exercise the native picker. To build the executable and both installers from the project root, run

```powershell
node .\node_modules\@tauri-apps\cli\tauri.js build --ci --no-binary-patching -- --locked
```

The executable is `src-tauri\target\release\thanos.exe`. Find the NSIS and MSI installers under `src-tauri\target\release\bundle`. The portable executable uses the installed WebView2 runtime. Preferences and recovery history belong to the local Windows profile and do not travel with the executable.

See [Contributing](CONTRIBUTING.md) for the isolated Windows test procedure, [Security](SECURITY.md) for the safeguards and limits, and [Verification](docs/verification.md) for the design comparisons and tested behavior.

## Credits

Created by [Saqlain Abbas](https://github.com/Razee4315) and inspired by [soldatov-ss/thanos](https://github.com/soldatov-ss/thanos). Built with Rust, Tauri and React. Distributed under the [MIT license](LICENSE). [Interface and font notices](public/NOTICES.txt) are included.
