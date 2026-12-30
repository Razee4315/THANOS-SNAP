# Run only with a deliberately created, disposable directory outside any checkout.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Lab,
    [switch]$IncludeFileSymlink
)
$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'Windows NTFS is required' }
if ($Lab -notmatch '^[A-Za-z]:\\(?:[^\\]+\\)+SnapLab-[A-Fa-f0-9]{7,}$') {
    throw 'Pass the full path of a dedicated SnapLab-<hex> subfolder.'
}
$folder = Get-Item -LiteralPath $Lab -Force
if (-not $folder.PSIsContainer -or $folder.FullName -cne $Lab -or ($folder.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    throw 'The test lab must be a real local directory at the exact location provided.'
}
$previous = $env:THANOS_TEST_ROOT
try {
    $env:THANOS_TEST_ROOT = $folder.FullName
    $filters = @('--include-ignored', '--test-threads=1')
    if (-not $IncludeFileSymlink) {
        Write-Host 'Skipping OS file-symlink creation. Junction, hard-link and reparse-policy tests still run.'
        $filters += @('--skip', 'file_symlink_cannot_replace_previewed_file')
    }
    $manifest = Join-Path $PSScriptRoot '..\src-tauri\Cargo.toml'
    cargo test --locked --manifest-path $manifest --lib -- @filters
    if ($LASTEXITCODE -ne 0) { throw "Rust tests failed with exit code $LASTEXITCODE" }
}
finally {
    $env:THANOS_TEST_ROOT = $previous
}
