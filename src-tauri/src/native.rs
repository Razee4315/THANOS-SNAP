//! Windows-only boundary. No path-based rename, overwrite, unlink or recursive removal.
use crate::policy::{protected, safe_component, validate_path, RECOVERY_PREFIX};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    fs::{self, File, OpenOptions},
    io::{self, Read},
    mem::{offset_of, size_of},
    os::windows::{ffi::OsStrExt, fs::OpenOptionsExt, io::AsRawHandle},
    path::{Path, PathBuf},
    ptr,
};
use windows_sys::Wdk::Storage::FileSystem::{
    FileRenameInformation, NtSetInformationFile, FILE_RENAME_INFORMATION,
};
use windows_sys::Win32::{
    Foundation::RtlNtStatusToDosError, Foundation::HANDLE, Storage::FileSystem::*,
    System::WindowsProgramming::DRIVE_FIXED, System::IO::IO_STATUS_BLOCK,
};

type Checked<T> = Result<T, String>;
const NO_FOLLOW: u32 = FILE_FLAG_OPEN_REPARSE_POINT | FILE_FLAG_BACKUP_SEMANTICS;
const CLOUD: u32 =
    FILE_ATTRIBUTE_OFFLINE | FILE_ATTRIBUTE_RECALL_ON_OPEN | FILE_ATTRIBUTE_RECALL_ON_DATA_ACCESS;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Identity {
    volume: u32,
    index: u64,
    created: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Stamp {
    pub id: Identity,
    pub size: u64,
    modified: i64,
    changed: i64,
    pub attributes: u32,
    pub links: u32,
}

impl Stamp {
    pub fn same_after_rename(&self, other: &Self) -> bool {
        self.id == other.id
            && self.size == other.size
            && self.modified == other.modified
            && self.attributes == other.attributes
            && self.links == 1
            && other.links == 1
    }
}

fn raw(file: &File) -> HANDLE {
    file.as_raw_handle()
}

fn read_info(file: &File) -> Checked<Stamp> {
    let mut info = BY_HANDLE_FILE_INFORMATION::default();
    let mut basic = FILE_BASIC_INFO::default();
    // SAFETY: both live output structures have the exact sizes required by these calls.
    unsafe {
        if GetFileInformationByHandle(raw(file), &mut info) == 0
            || GetFileInformationByHandleEx(
                raw(file),
                FileBasicInfo,
                (&mut basic as *mut FILE_BASIC_INFO).cast(),
                size_of::<FILE_BASIC_INFO>() as u32,
            ) == 0
        {
            return Err(format!(
                "Windows could not verify a file. {}",
                io::Error::last_os_error()
            ));
        }
    }
    let index = (u64::from(info.nFileIndexHigh) << 32) | u64::from(info.nFileIndexLow);
    if index == 0 || basic.CreationTime == 0 {
        return Err("The file system did not supply a stable identity.".into());
    }
    Ok(Stamp {
        id: Identity {
            volume: info.dwVolumeSerialNumber,
            index,
            created: basic.CreationTime,
        },
        size: (u64::from(info.nFileSizeHigh) << 32) | u64::from(info.nFileSizeLow),
        modified: basic.LastWriteTime,
        changed: basic.ChangeTime,
        attributes: basic.FileAttributes,
        links: info.nNumberOfLinks,
    })
}

fn final_name(file: &File, expected: &Path) -> Checked<()> {
    let mut buf = [0u16; 512];
    // SAFETY: the supplied length is the number of UTF-16 code units in buf.
    let n = unsafe { GetFinalPathNameByHandleW(raw(file), buf.as_mut_ptr(), buf.len() as u32, 0) }
        as usize;
    if n == 0 || n >= buf.len() {
        return Err("Windows could not resolve the exact location.".into());
    }
    let actual = String::from_utf16(&buf[..n]).map_err(|_| "Invalid Windows path.")?;
    let want = expected.to_str().ok_or("Invalid Windows name.")?;
    if actual.strip_prefix(r"\\?\") != Some(want) {
        return Err("The folder or filename resolves to a different location. Choose its original location.".into());
    }
    Ok(())
}

fn wide(path: &Path) -> Vec<u16> {
    path.as_os_str().encode_wide().chain(Some(0)).collect()
}

fn fixed_ntfs(path: &Path) -> Checked<()> {
    let text = path.to_str().ok_or("Invalid path.")?;
    let root = wide(Path::new(&text[..3]));
    let drive = wide(Path::new(&text[..2]));
    let mut fs_name = [0u16; 24];
    let mut device = [0u16; 512];
    // SAFETY: null-terminated inputs and fixed output buffers. Omitted outputs are optional.
    unsafe {
        if QueryDosDeviceW(drive.as_ptr(), device.as_mut_ptr(), device.len() as u32) == 0
            || !String::from_utf16_lossy(&device).starts_with(r"\Device\HarddiskVolume")
            || GetDriveTypeW(root.as_ptr()) != DRIVE_FIXED
            || GetVolumeInformationW(
                root.as_ptr(),
                ptr::null_mut(),
                0,
                ptr::null_mut(),
                ptr::null_mut(),
                ptr::null_mut(),
                fs_name.as_mut_ptr(),
                fs_name.len() as u32,
            ) == 0
            || !String::from_utf16_lossy(&fs_name).starts_with("NTFS\0")
        {
            return Err("Choose a folder on a fixed local NTFS drive. Shares, removable media and mapped paths are blocked.".into());
        }
    }
    Ok(())
}

fn open_directory(path: &Path, for_cleanup: bool) -> Checked<(File, Identity)> {
    let f = OpenOptions::new()
        .access_mode(FILE_READ_ATTRIBUTES | FILE_TRAVERSE | if for_cleanup { DELETE } else { 0 })
        .share_mode(FILE_SHARE_READ | FILE_SHARE_WRITE)
        .custom_flags(NO_FOLLOW)
        .open(path)
        .map_err(|e| format!("Cannot lock the folder. {e}"))?;
    let stamp = read_info(&f)?;
    if stamp.attributes & FILE_ATTRIBUTE_DIRECTORY == 0
        || stamp.attributes
            & (FILE_ATTRIBUTE_REPARSE_POINT | CLOUD | FILE_ATTRIBUTE_SYSTEM | FILE_ATTRIBUTE_HIDDEN)
            != 0
    {
        return Err(
            "A folder is hidden, linked, offline or protected. Choose a regular local folder."
                .into(),
        );
    }
    final_name(&f, path)?;
    Ok((f, stamp.id))
}

pub struct Root {
    pub path: PathBuf,
    pub chain: Vec<Identity>,
    // Deny delete sharing along the entire path for the duration of a scan or move.
    parents: Vec<File>,
}

impl Root {
    pub fn lock(path: &Path) -> Checked<Self> {
        let path = validate_path(path)?;
        fixed_ntfs(&path)?;
        let mut parents = Vec::new();
        let mut chain = Vec::new();
        let dirs: Vec<_> = path.ancestors().collect();
        for dir in dirs.iter().rev().skip(1) {
            let (file, id) = open_directory(dir, false)?;
            for marker in [".git", ".hg", ".svn"] {
                require_absent(
                    &dir.join(marker),
                    "Project repositories are protected. Choose a separate local folder.",
                )?;
            }
            parents.push(file);
            chain.push(id);
        }
        Ok(Self {
            path,
            chain,
            parents,
        })
    }
    pub fn recovery(&self, name: &str, create: bool) -> Checked<Recovery> {
        if !name
            .strip_prefix(RECOVERY_PREFIX)
            .is_some_and(|s| s.len() == 16 && s.bytes().all(|b| b.is_ascii_hexdigit()))
        {
            return Err("Unknown recovery folder.".into());
        }
        let path = self.path.join(name);
        if create {
            fs::create_dir(&path)
                .map_err(|e| format!("Could not create a new recovery folder. {e}"))?;
        }
        let (handle, id) = open_directory(&path, false)?;
        Ok(Recovery { path, id, handle })
    }
}

pub struct Recovery {
    pub path: PathBuf,
    pub id: Identity,
    handle: File,
}

impl Recovery {
    // Called only on the verified, app-created directory after explicit restore.
    // Windows refuses the request if it is not empty. Never targets an individual file.
    pub fn retire_empty(self) -> Checked<()> {
        if read_info(&self.handle)?.id != self.id
            || fs::read_dir(&self.path)
                .map_err(|_| "Could not verify the empty recovery folder.")?
                .next()
                .is_some()
        {
            return Err(
                "The recovery folder still contains items, so it was left in place.".into(),
            );
        }
        // NTFS opens a rename destination without delete sharing. Request DELETE only
        // after all file handles are closed, then reverify identity before cleanup.
        drop(self.handle);
        let (handle, id) = open_directory(&self.path, true)?;
        if id != self.id {
            return Err("The recovery folder changed and was left in place.".into());
        }
        let info = FILE_DISPOSITION_INFO { DeleteFile: true };
        // SAFETY: this handle belongs only to a previously verified directory.
        let result = unsafe {
            SetFileInformationByHandle(
                raw(&handle),
                FileDispositionInfo,
                (&info as *const FILE_DISPOSITION_INFO).cast(),
                size_of::<FILE_DISPOSITION_INFO>() as u32,
            )
        };
        if result == 0 {
            return Err("Windows left the empty recovery folder in place.".into());
        }
        Ok(())
    }
}

pub fn require_absent(path: &Path, reason: &str) -> Checked<()> {
    match fs::symlink_metadata(path) {
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(()),
        Ok(_) => Err(reason.to_owned()),
        Err(e) => Err(format!("Could not check for a conflict. {e}")),
    }
}

pub fn check_name(name: &str) -> Checked<()> {
    if !safe_component(name) || protected(name) {
        Err("A protected or ambiguous file cannot be moved.".into())
    } else {
        Ok(())
    }
}

pub fn inspect(path: &Path) -> Checked<Stamp> {
    let file = OpenOptions::new()
        .access_mode(FILE_READ_ATTRIBUTES)
        .share_mode(FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE)
        .custom_flags(NO_FOLLOW)
        .open(path)
        .map_err(|e| format!("Cannot inspect a file. {e}"))?;
    let stamp = read_info(&file)?;
    if stamp.attributes & FILE_ATTRIBUTE_REPARSE_POINT == 0 {
        final_name(&file, path)?;
    }
    Ok(stamp)
}

pub fn exclusion(name: &str, attr: u32) -> Option<&'static str> {
    if attr & FILE_ATTRIBUTE_REPARSE_POINT != 0 {
        Some("Link or junction")
    } else if attr & FILE_ATTRIBUTE_DIRECTORY != 0 {
        Some("Folder")
    } else if protected(name) {
        Some("Protected file")
    } else if attr & CLOUD != 0 {
        Some("Offline file")
    } else if attr
        & (FILE_ATTRIBUTE_HIDDEN
            | FILE_ATTRIBUTE_SYSTEM
            | FILE_ATTRIBUTE_READONLY
            | FILE_ATTRIBUTE_DEVICE
            | FILE_ATTRIBUTE_ENCRYPTED)
        != 0
    {
        Some("Protected attributes")
    } else {
        None
    }
}

pub struct LockedFile {
    file: File,
    source: PathBuf,
    stamp: Stamp,
}

impl LockedFile {
    pub fn open(folder: &Path, name: &str, expected: &Stamp, moving: bool) -> Checked<Self> {
        check_name(name)?;
        let source = folder.join(name);
        let file = OpenOptions::new()
            .access_mode(FILE_GENERIC_READ | if moving { DELETE } else { 0 })
            .share_mode(FILE_SHARE_READ)
            .custom_flags(FILE_FLAG_OPEN_REPARSE_POINT | FILE_FLAG_SEQUENTIAL_SCAN)
            .open(&source)
            .map_err(|e| {
                format!("Could not lock {name}. Close any apps using it and try again. {e}")
            })?;
        let stamp = read_info(&file)?;
        if &stamp != expected || stamp.links != 1 || exclusion(name, stamp.attributes).is_some() {
            return Err(format!(
                "{name} has changed or is no longer eligible. Review the folder again."
            ));
        }
        final_name(&file, &source)?;
        Ok(Self {
            file,
            source,
            stamp,
        })
    }

    pub fn digest(&mut self, stopped: &impl Fn() -> bool) -> Checked<[u8; 32]> {
        let mut hash = Sha256::new();
        let mut buf = vec![0; 128 * 1024];
        loop {
            if stopped() {
                return Err("Review stopped. No files moved.".into());
            }
            let n = self
                .file
                .read(&mut buf)
                .map_err(|e| format!("Could not verify file contents. {e}"))?;
            if n == 0 {
                break;
            }
            hash.update(&buf[..n]);
        }
        if read_info(&self.file)? != self.stamp {
            return Err("File changed during verification.".into());
        }
        Ok(hash.finalize().into())
    }

    pub fn move_to(
        &self,
        root: &Root,
        recovery: &Recovery,
        restoring: bool,
        name: &str,
    ) -> Checked<()> {
        check_name(name)?;
        if self.source.file_name() != Some(name.as_ref()) || read_info(&self.file)? != self.stamp {
            return Err(format!("{name} changed. The remaining moves were stopped."));
        }
        final_name(&self.file, &self.source)?;
        let (destination, folder, expected) = if restoring {
            (
                root.parents.last().ok_or("Missing destination handle.")?,
                &root.path,
                root.chain.last().ok_or("Missing folder identity.")?,
            )
        } else {
            (&recovery.handle, &recovery.path, &recovery.id)
        };
        let target = read_info(destination)?;
        if &target.id != expected
            || target.attributes
                & (FILE_ATTRIBUTE_REPARSE_POINT
                    | CLOUD
                    | FILE_ATTRIBUTE_HIDDEN
                    | FILE_ATTRIBUTE_SYSTEM)
                != 0
        {
            return Err("The destination folder changed. Further moves were stopped.".into());
        }
        final_name(destination, folder)?;
        let wide = wide(Path::new(name));
        let bytes = size_of::<FILE_RENAME_INFORMATION>() + wide.len() * 2;
        // Store the flexible-array record in pointer-aligned memory. Zero initialization
        // deliberately leaves ReplaceIfExists false. Only a verified directory handle
        // plus a single reviewed filename can be the target of a move.
        let mut storage = vec![0usize; bytes.div_ceil(size_of::<usize>())];
        let info = storage.as_mut_ptr().cast::<FILE_RENAME_INFORMATION>();
        // SAFETY: the UTF-16 buffer including the terminator fits in storage and remains
        // alive until Windows has finished using this synchronous, handle-based request.
        let mut status = IO_STATUS_BLOCK::default();
        let result = unsafe {
            (*info).RootDirectory = raw(destination);
            (*info).FileNameLength = ((wide.len() - 1) * 2) as u32;
            ptr::copy_nonoverlapping(
                wide.as_ptr(),
                info.cast::<u8>()
                    .add(offset_of!(FILE_RENAME_INFORMATION, FileName))
                    .cast::<u16>(),
                wide.len(),
            );
            // Regular FileRenameInformation keeps access checks and no-replace semantics.
            // The source is synchronous. The destination never resolves via a path.
            NtSetInformationFile(
                raw(&self.file),
                &mut status,
                info.cast(),
                bytes as u32,
                FileRenameInformation,
            )
        };
        if result != 0 {
            // SAFETY: map a status code to its corresponding Win32 error for display.
            let error =
                io::Error::from_raw_os_error(unsafe { RtlNtStatusToDosError(result) } as i32);
            return Err(format!("Windows could not move {name}. {error}"));
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn all_reparse_attributes_are_excluded_before_any_file_open() {
        for flag in [
            0,
            FILE_ATTRIBUTE_ARCHIVE,
            FILE_ATTRIBUTE_DIRECTORY,
            FILE_ATTRIBUTE_READONLY,
        ] {
            assert_eq!(
                exclusion("sample.txt", FILE_ATTRIBUTE_REPARSE_POINT | flag),
                Some("Link or junction")
            );
        }
    }
}
