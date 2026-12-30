//! Rules shared by preview, preflight and recovery. This module does no file I/O.
use std::path::{Path, PathBuf};

pub const RECOVERY_PREFIX: &str = "Snap Recovery - ";
pub const MAX_ENTRIES: usize = 4_000;
const SYSTEM: &[&str] = &[
    "windows",
    "windows.old",
    "winnt",
    "program files",
    "program files (x86)",
    "program files (arm)",
    "programdata",
    "system volume information",
    "$recycle.bin",
    "recovery",
    "appdata",
    "boot",
    "efi",
    "config.msi",
    "perflogs",
    "windowsapps",
    "system32",
    "syswow64",
    "documents and settings",
    "inetpub",
    "msocache",
];
const PROTECTED: &[&str] = &[
    "node_modules",
    "target",
    "__pycache__",
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "cargo.lock",
    "bun.lock",
    "bun.lockb",
    "composer.lock",
    "poetry.lock",
    "pipfile.lock",
    "gemfile.lock",
    "gradle.lockfile",
    "go.sum",
    "package.json",
    "cargo.toml",
    "desktop.ini",
    "thumbs.db",
    "bootmgr",
    "ntuser.dat",
    "pagefile.sys",
    "hiberfil.sys",
    "swapfile.sys",
    "id_rsa",
    "id_ed25519",
];

pub fn safe_component(s: &str) -> bool {
    if s.is_empty()
        || s.ends_with(['.', ' '])
        || s.starts_with(' ')
        || s.contains(['/', '\\', '<', '>', ':', '"', '|', '?', '*'])
        || s.chars().any(|c| {
            c.is_control()
                || matches!(c,
            '\u{061c}' | '\u{200b}'..='\u{200f}' | '\u{202a}'..='\u{202e}' |
            '\u{2060}'..='\u{206f}' | '\u{feff}')
        })
    {
        return false;
    }
    let stem = s
        .split('.')
        .next()
        .unwrap_or("")
        .trim_end()
        .to_ascii_lowercase();
    !matches!(
        stem.as_str(),
        "con" | "prn" | "aux" | "nul" | "clock$" | "conin$" | "conout$"
    ) && !["com", "lpt"].iter().any(|prefix| {
        stem.strip_prefix(prefix).is_some_and(|n| {
            matches!(
                n,
                "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "¹" | "²" | "³"
            )
        })
    })
}

pub fn protected(name: &str) -> bool {
    let n = name.to_lowercase();
    n.starts_with(['.', '$', '~'])
        || n.starts_with("snap recovery")
        || SYSTEM.contains(&n.as_str())
        || PROTECTED.contains(&n.as_str())
        || n.ends_with(".lock")
        || n.ends_with(".lockb")
        || n.ends_with(".env")
        || n.rsplit_once('.').is_some_and(|(_, ext)| {
            matches!(
                ext,
                "sys"
                    | "dll"
                    | "exe"
                    | "com"
                    | "msi"
                    | "lnk"
                    | "url"
                    | "scr"
                    | "bat"
                    | "cmd"
                    | "ps1"
                    | "vbs"
                    | "reg"
                    | "pem"
                    | "key"
                    | "pfx"
                    | "p12"
                    | "kdbx"
                    | "ovpn"
                    | "cer"
                    | "der"
                    | "sqlite"
                    | "db"
            )
        })
}

pub fn validate_path(input: &Path) -> Result<PathBuf, String> {
    let raw = input
        .to_str()
        .ok_or("Choose a folder with a readable name.")?;
    let bytes = raw.as_bytes();
    if bytes.len() <= 3
        || !bytes[0].is_ascii_alphabetic()
        || &bytes[1..3] != b":\\"
        || raw.contains('/')
        || raw.encode_utf16().count() > 210
    {
        return Err("Choose a local subfolder with a short, absolute path. Drives, shares and device paths are blocked.".into());
    }
    let lower = raw.to_lowercase();
    let segments: Vec<_> = lower[3..].split('\\').collect();
    if segments.iter().any(|part| {
        !safe_component(part)
            || protected(part)
            || part.starts_with("onedrive")
            || part.starts_with("dropbox")
            || part.starts_with("google drive")
            || part.starts_with("icloud")
            || part.contains('~')
    }) || (segments[0] == "users" && segments.len() <= 2)
        || (segments.len() == 1
            && matches!(
                segments[0],
                "home" | "public" | "downloads" | "documents" | "desktop"
            ))
    {
        return Err("Choose a regular local subfolder. System, profile, sync and protected locations are blocked.".into());
    }
    for key in [
        "USERPROFILE",
        "PUBLIC",
        "HOMEPATH",
        "SystemRoot",
        "windir",
        "ProgramData",
        "ProgramFiles",
        "ProgramFiles(x86)",
        "ProgramW6432",
        "LOCALAPPDATA",
        "APPDATA",
        "OneDrive",
        "OneDriveCommercial",
        "OneDriveConsumer",
    ] {
        if let Ok(value) = std::env::var(key) {
            let value = value.trim_end_matches('\\').to_lowercase();
            if value.len() < 3 {
                continue;
            }
            let home = matches!(key, "USERPROFILE" | "PUBLIC" | "HOMEPATH");
            let candidate = if key == "HOMEPATH" {
                &lower[2..]
            } else {
                &lower
            };
            if candidate == value
                || (!home && candidate.starts_with(&format!("{value}\\")))
                || (home
                    && candidate.strip_prefix(&value).is_some_and(|s| {
                        matches!(
                            s,
                            "\\desktop"
                                | "\\downloads"
                                | "\\documents"
                                | "\\pictures"
                                | "\\videos"
                                | "\\music"
                        )
                    }))
            {
                return Err(
                    "This location is protected. Choose a separate local subfolder.".into(),
                );
            }
        }
    }
    Ok(input.to_path_buf())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn unsafe_strings_are_rejected_without_touching_disk() {
        for s in [
            r"C:\",
            r"d:\wInDoWs\Logs",
            r"Q:\PRogrAm FILES\tool",
            r"E:\ProgramData\x",
            r"\\server\share\fake",
            r"\\?\C:\example",
            r"\\.\Device",
            r"C:relative",
            r"Q:\Data\..\Users",
            r"X:\Users\Example",
            r"X:\Data\.git\objects",
            r"D:\PROGRA~1\foo",
            r"D:\foo\bar.",
            r"D:\x:y",
            r"D:\x\LPT1.txt",
            r"E:\a\Snap Recovery - tampered",
            r"D:/Data",
            r"D:\Photos\OneDrive - Lab\set",
            r"D:\node_modules\a",
            r"D:\$RECYCLE.BIN\foo",
            r"D:\q\ \p",
        ] {
            assert!(validate_path(Path::new(s)).is_err(), "{s}");
        }
    }
    #[test]
    fn protected_names_are_case_insensitive() {
        for s in [
            ".GIT",
            ".env",
            ".eNv.local",
            ".env.production",
            ".svn",
            ".idea",
            "Node_Modules",
            "target",
            "Cargo.LOCK",
            "__pycache__",
            "package-lock.JSON",
            "YARN.lock",
            "Bun.Lockb",
            "thumbs.db",
            "notes.key",
            "private.pfx",
            "tool.lnk",
            "setup.exe",
        ] {
            assert!(protected(s), "{s}");
        }
        assert!(!protected("Aurora 02.txt"));
        assert!(!safe_component("harmless\u{202e}txt.exe"));
    }
}
