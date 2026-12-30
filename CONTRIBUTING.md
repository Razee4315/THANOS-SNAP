# Contributing to Thanos Snap

Please be respectful and constructive. Search [existing issues](https://github.com/Razee4315/THANOS-SNAP/issues) before opening one. For bugs include the Windows and app versions, steps with synthetic data, expected behavior, actual result and redacted screenshots. Use [private reporting](SECURITY.md) for vulnerabilities.

## Development

Create a feature branch from the version you plan to change. Follow the [Windows setup](README.md#build-on-windows) and run the real app with `bun run tauri dev`. Check the interface and native code from the repository root.

```powershell
bun run test
bun run build
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo clippy --locked --manifest-path src-tauri/Cargo.toml --all-targets --features tauri/custom-protocol -- -D warnings
```

## Filesystem tests

Use a fresh, empty lab on a fixed local NTFS volume, outside all repositories, user home folders, system areas, shared and synced locations. The parent must be an ordinary local directory dedicated to test data. The following example assumes you have prepared `D:\Scratch` for disposable test data.

```powershell
$lab = Join-Path 'D:\Scratch' ('SnapLab-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $lab -ErrorAction Stop
.\scripts\test-windows.ps1 -Lab $lab
```

The script passes only that explicit lab to the Rust tests. Each filesystem case creates a new random child and populates it with synthetic data. Tests leave those cases for inspection and never recursively clean the lab. Without an explicit lab, plain `cargo test` skips the filesystem cases. The script runs junction and hard-link cases by default. Use `-IncludeFileSymlink` only where the current test account already supports file symlink creation. Do not change system privileges for the test.

For a desktop smoke test, create a separate child in the lab with five throwaway files, a synthetic `.env` and one subfolder containing a duplicate filename. Confirm that cancel leaves everything unchanged. Review a fresh selection, move only the displayed two files, restart, then restore and compare the entire original inventory and hashes. Check missing picks and restore collisions without touching any real files.

## Pull requests

- Keep selection, path checks and authorization in Rust. Preserve the exact reviewed set and never follow links, overwrite files or silently switch to permanent removal.
- Use descriptive React components and existing CSS variables. Check keyboard focus, long filenames, all three themes, reduced motion and the 480 × 500 compact window.
- Include relevant test results and update the documentation. Keep screenshots free of personal paths, secrets and private filenames.
- Use short imperative commit subjects and link related issues in the pull request.
