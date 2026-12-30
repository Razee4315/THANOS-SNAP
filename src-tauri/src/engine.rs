//! A preview owns its selection. IPC callers cannot pass paths, file lists or counts.
use crate::{
    native::{self, Identity, LockedFile, Root, Stamp},
    policy::{safe_component, MAX_ENTRIES, RECOVERY_PREFIX},
    ticket,
};
use rand::{rngs::OsRng, seq::SliceRandom, Rng};
use serde::{Deserialize, Serialize};
use std::{
    collections::HashSet,
    fs,
    os::windows::{ffi::OsStrExt, fs::MetadataExt},
    path::{Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};

type Checked<T> = Result<T, String>;

#[derive(Debug, Clone, Copy, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Operation {
    Move,
    Restore,
}

#[derive(Debug, Clone, PartialEq, Eq)]
struct Entry {
    name: String,
    size: u64,
    stamp: Option<Stamp>,
    reason: Option<&'static str>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct Candidate {
    name: String,
    stamp: Stamp,
    digest: [u8; 32],
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct Receipt {
    root: PathBuf,
    chain: Vec<Identity>,
    folder: String,
    folder_id: Identity,
    files: Vec<Candidate>,
    created: u64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Summary {
    target: String,
    folder: String,
    count: usize,
    created: u64,
}

fn read_receipt(token: &str) -> Checked<Receipt> {
    let r: Receipt = ticket::unseal(token)?;
    crate::policy::validate_path(&r.root)?;
    if r.files.is_empty() || r.files.len() > MAX_ENTRIES / 2 || r.chain.is_empty() {
        return Err("This recovery record is incomplete.".into());
    }
    let mut names = HashSet::new();
    for f in &r.files {
        native::check_name(&f.name)?;
        if !names.insert(f.name.to_lowercase()) {
            return Err("Duplicate recovery names.".into());
        }
    }
    Ok(r)
}

pub fn describe(token: &str) -> Checked<Summary> {
    let r = read_receipt(token)?;
    Ok(Summary {
        target: r.root.display().to_string(),
        folder: r.folder,
        count: r.files.len(),
        created: r.created,
    })
}

#[derive(Debug)]
pub struct Plan {
    pub id: String,
    operation: Operation,
    root: PathBuf,
    chain: Vec<Identity>,
    listing: Vec<Entry>,
    selected: Vec<Candidate>,
    recovery: String,
    previous: Option<Receipt>,
}

#[derive(Debug, Serialize)]
pub struct Item {
    pub name: String,
    size: u64,
    pub status: &'static str,
    pub reason: Option<&'static str>,
}

#[derive(Debug, Serialize)]
pub struct Preview {
    id: String,
    operation: Operation,
    target: String,
    pub recovery: String,
    pub items: Vec<Item>,
    pub selected: usize,
    pub eligible: usize,
    pub skipped: usize,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Outcome {
    operation: Operation,
    pub moved: usize,
    pub restored: usize,
    pub kept: usize,
    pub skipped: usize,
    pub failed: usize,
    pub not_attempted: usize,
    pub issue: Option<String>,
    pub receipt: Option<String>,
    pub items: Vec<Item>,
}

#[derive(Debug, Clone, Serialize)]
pub struct Progress {
    pub phase: &'static str,
    pub done: usize,
    pub total: usize,
}

pub struct Task<'a> {
    pub stopped: &'a dyn Fn() -> bool,
    pub report: &'a dyn Fn(Progress),
}

impl Task<'_> {
    fn check(&self) -> Checked<()> {
        if (self.stopped)() {
            Err("Stopped before moving files.".into())
        } else {
            Ok(())
        }
    }
    fn emit(&self, phase: &'static str, done: usize, total: usize) {
        (self.report)(Progress { phase, done, total })
    }
}

fn inventory(path: &Path, task: &Task<'_>) -> Checked<Vec<Entry>> {
    task.emit("Checking folder", 0, 0);
    let mut entries = Vec::new();
    let mut names = HashSet::new();
    for next in fs::read_dir(path).map_err(|e| format!("Cannot read this folder. {e}"))? {
        task.check()?;
        if entries.len() >= MAX_ENTRIES {
            return Err(format!("Choose a smaller folder with at most {MAX_ENTRIES} items. No partial selections are allowed."));
        }
        let entry = next.map_err(|e| format!("Could not read the complete folder. {e}"))?;
        let name = entry
            .file_name()
            .into_string()
            .map_err(|_| "A filename could not be displayed safely.")?;
        if !safe_component(&name) || !names.insert(name.to_lowercase()) {
            return Err(
                "This folder has ambiguous or duplicate names. Choose another folder.".into(),
            );
        }
        // DirEntry::metadata never traverses a link and directory contents are never counted.
        let metadata = entry
            .metadata()
            .map_err(|e| format!("Could not verify {name}. {e}"))?;
        let mut reason = native::exclusion(&name, metadata.file_attributes());
        let mut stamp = None;
        if reason.is_none() {
            if !metadata.is_file() {
                return Err(format!("{name} is not a regular file."));
            }
            let info = native::inspect(&entry.path())?;
            if info.attributes != metadata.file_attributes() || info.size != metadata.len() {
                return Err("The folder changed during review. Choose it again.".into());
            }
            if info.links != 1 {
                reason = Some("Hard link")
            } else if entry.path().as_os_str().encode_wide().count()
                + if path
                    .file_name()
                    .is_some_and(|n| n.to_string_lossy().starts_with(RECOVERY_PREFIX))
                {
                    0
                } else {
                    RECOVERY_PREFIX.len() + 17
                }
                >= 260
            {
                reason = Some("Path too long")
            } else {
                stamp = Some(info)
            }
        }
        entries.push(Entry {
            name,
            size: metadata.len(),
            reason,
            stamp,
        });
    }
    entries.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(entries)
}

pub(crate) fn draw(count: usize) -> Vec<usize> {
    let mut indices: Vec<_> = (0..count).collect();
    indices.shuffle(&mut OsRng);
    indices.truncate(count / 2);
    indices.sort_unstable();
    indices
}

fn random_id() -> String {
    format!("{:032x}", OsRng.gen::<u128>())
}

pub fn preview(path: &Path, task: &Task<'_>) -> Checked<Plan> {
    let root = Root::lock(path)?;
    let listing = inventory(&root.path, task)?;
    let eligible: Vec<_> = listing
        .iter()
        .filter_map(|e| e.stamp.as_ref().map(|s| (&e.name, s)))
        .collect();
    let mut selected = Vec::new();
    for i in draw(eligible.len()) {
        task.check()?;
        task.emit("Reading selected files", selected.len(), eligible.len() / 2);
        let (name, stamp) = eligible[i];
        let mut file = LockedFile::open(path, name, stamp, false)?;
        let digest = file.digest(&task.stopped)?;
        selected.push(Candidate {
            name: name.clone(),
            stamp: stamp.clone(),
            digest,
        });
    }
    task.check()?;
    Ok(Plan {
        id: random_id(),
        operation: Operation::Move,
        root: root.path,
        chain: root.chain,
        listing,
        selected,
        recovery: format!("{RECOVERY_PREFIX}{:016X}", OsRng.gen::<u64>()),
        previous: None,
    })
}

fn unchanged(chain: &[Identity], root: &Root) -> Checked<()> {
    if root.chain != chain {
        return Err(
            "The original folder has changed location or identity. Nothing was moved.".into(),
        );
    }
    Ok(())
}

fn verify_destinations(root: &Path, files: &[Candidate]) -> Checked<()> {
    for file in files {
        native::require_absent(&root.join(&file.name),&format!(
            "{} already exists in the original folder. Keep both copies separate and resolve the conflict before retrying.",file.name))?;
    }
    Ok(())
}

pub fn restore_preview(token: &str, task: &Task<'_>) -> Checked<Plan> {
    let receipt = read_receipt(token)?;
    let root = Root::lock(&receipt.root)?;
    unchanged(&receipt.chain, &root)?;
    let recovery = root.recovery(&receipt.folder, false)?;
    if recovery.id != receipt.folder_id {
        return Err("This is not the original recovery folder.".into());
    }
    let listing = inventory(&recovery.path, task)?;
    if listing.len() != receipt.files.len() {
        return Err(
            "Recovery contents changed. Check the files in Explorer before retrying.".into(),
        );
    }
    let mut selected = receipt.files.clone();
    verify_destinations(&root.path, &selected)?;
    for (index, (item, file)) in listing.iter().zip(&mut selected).enumerate() {
        task.check()?;
        task.emit("Checking recovery files", index, listing.len());
        let now = item
            .stamp
            .as_ref()
            .ok_or("A recovery file is no longer eligible.")?;
        // A successful NTFS rename updates ChangeTime. Verify identity, original write time,
        // contents and attributes, then pin the new ChangeTime for the confirmation step.
        if item.name != file.name
            || !file.stamp.same_after_rename(now)
            || LockedFile::open(&recovery.path, &item.name, now, false)?.digest(&task.stopped)?
                != file.digest
        {
            return Err(format!(
                "{} changed after the move. Inspect the recovery folder in Explorer.",
                item.name
            ));
        }
        file.stamp = now.clone();
    }
    Ok(Plan {
        id: random_id(),
        operation: Operation::Restore,
        root: root.path,
        chain: root.chain,
        listing,
        selected,
        recovery: receipt.folder.clone(),
        previous: Some(receipt),
    })
}

impl Plan {
    pub fn view(&self) -> Preview {
        let chosen: HashSet<_> = self.selected.iter().map(|e| e.name.as_str()).collect();
        let mut items: Vec<_> = self
            .listing
            .iter()
            .map(|e| Item {
                name: e.name.clone(),
                size: e.size,
                reason: e.reason,
                status: if e.reason.is_some() {
                    "skipped"
                } else if self.operation == Operation::Restore {
                    "restore"
                } else if chosen.contains(e.name.as_str()) {
                    "move"
                } else {
                    "keep"
                },
            })
            .collect();
        items.sort_by_key(|i| match i.status {
            "move" | "restore" => 0,
            "keep" => 1,
            _ => 2,
        });
        let skipped = items.iter().filter(|i| i.status == "skipped").count();
        Preview {
            id: self.id.clone(),
            operation: self.operation,
            target: self.root.display().to_string(),
            recovery: self.recovery.clone(),
            eligible: items.len() - skipped,
            selected: chosen.len(),
            skipped,
            items,
        }
    }

    pub fn authorize(&self, id: &str, phrase: &str, accepted: bool) -> Checked<()> {
        let verb = match self.operation {
            Operation::Move => "MOVE",
            Operation::Restore => "RESTORE",
        };
        if self.id != id
            || !accepted
            || self.selected.is_empty()
            || phrase != format!("{verb} {}", self.selected.len())
        {
            return Err("This confirmation does not match the active preview.".into());
        }
        Ok(())
    }

    fn lock_sources(&self, source: &Path, task: &Task<'_>) -> Checked<Vec<LockedFile>> {
        if inventory(source, task)? != self.listing {
            return Err(
                "The folder changed since preview. No files moved. Review the folder again.".into(),
            );
        }
        let mut locked = Vec::with_capacity(self.selected.len());
        for item in &self.selected {
            task.check()?;
            task.emit("Verifying the selection", locked.len(), self.selected.len());
            let mut file = LockedFile::open(source, &item.name, &item.stamp, true)?;
            if file.digest(&task.stopped)? != item.digest {
                return Err(format!(
                    "{} changed since preview. No files moved.",
                    item.name
                ));
            }
            locked.push(file)
        }
        // Hashing large files can take time. Recheck parent identities, repository
        // markers and the complete source list while all selected handles are held.
        // A change during verification invalidates this draw, just like an earlier edit.
        task.check()?;
        unchanged(&self.chain, &Root::lock(&self.root)?)?;
        if inventory(source, task)? != self.listing {
            return Err(
                "The folder changed during verification. No files moved. Review it again.".into(),
            );
        }
        task.check()?;
        Ok(locked)
    }

    pub fn perform(self, task: &Task<'_>) -> Checked<Outcome> {
        let root = Root::lock(&self.root)?;
        unchanged(&self.chain, &root)?;
        let restoring = self.operation == Operation::Restore;
        let (sources, recovery) = if let Some(r) = &self.previous {
            let recovery = root.recovery(&self.recovery, false)?;
            if r.folder_id != recovery.id {
                return Err("Recovery folder changed since preview.".into());
            }
            verify_destinations(&root.path, &self.selected)?;
            (self.lock_sources(&recovery.path, task)?, recovery)
        } else {
            (
                self.lock_sources(&root.path, task)?,
                root.recovery(&self.recovery, true)?,
            )
        };

        let mut done = 0;
        let mut failed = 0;
        let mut issue = None;
        let phase = if restoring {
            "Restoring files"
        } else {
            "Moving to recovery"
        };
        for (file, candidate) in sources.iter().zip(&self.selected) {
            task.emit(phase, done, sources.len());
            if (task.stopped)() {
                issue = Some("Stopped at your request. The remaining files were not moved.".into());
                break;
            }
            if let Err(e) = file.move_to(&root, &recovery, restoring, &candidate.name) {
                failed = 1;
                issue = Some(e);
                break;
            }
            done += 1;
        }
        task.emit(phase, done, sources.len());
        drop(sources);
        // Nothing below this point may turn a partial result into a generic failure.
        let remaining = if restoring {
            &self.selected[done..]
        } else {
            &self.selected[..done]
        };
        let receipt = if remaining.is_empty() {
            if let Err(e) = recovery.retire_empty() {
                issue = Some(format!("{} {e}", issue.unwrap_or_default()).trim().into());
            }
            None
        } else {
            let r = Receipt {
                root: self.root.clone(),
                chain: self.chain.clone(),
                folder: self.recovery.clone(),
                folder_id: recovery.id.clone(),
                files: remaining.to_vec(),
                created: self.previous.as_ref().map_or_else(
                    || {
                        SystemTime::now()
                            .duration_since(UNIX_EPOCH)
                            .unwrap_or_default()
                            .as_secs()
                    },
                    |r| r.created,
                ),
            };
            match ticket::seal(&r) {
                Ok(t) => Some(t),
                Err(_) => {
                    issue = Some(
                        format!(
                            "{} Could not save a receipt. Recover the files manually in Explorer.",
                            issue.unwrap_or_default()
                        )
                        .trim()
                        .into(),
                    );
                    None
                }
            }
        };
        let mut view = self.view();
        for (i, item) in view.items.iter_mut().enumerate() {
            item.status = match item.status {
                "keep" => "kept",
                "skipped" => "skipped",
                _ if i < done && restoring => "restored",
                _ if i < done => "moved",
                _ if i == done && failed == 1 => "failed",
                _ => "unattempted",
            };
        }
        Ok(Outcome {
            operation: self.operation,
            moved: if restoring { 0 } else { done },
            restored: if restoring { done } else { 0 },
            kept: view.eligible - view.selected,
            skipped: view.skipped,
            failed,
            not_attempted: self.selected.len() - done - failed,
            issue,
            receipt,
            items: view.items,
        })
    }
}
