//! All filesystem tests require a named, existing, out-of-tree SnapLab. Only a new,
//! random directory beneath that lab can be populated. No recursive test cleanup.
use crate::{
    engine::{self, Plan, Task},
    native::Root,
};
use rand::{rngs::OsRng, Rng};
use std::{
    cell::Cell,
    collections::BTreeMap,
    env,
    fs::{self, OpenOptions},
    os::windows::fs::OpenOptionsExt,
    path::{Path, PathBuf},
};

pub fn quiet() -> Task<'static> {
    Task {
        stopped: &|| false,
        report: &|_| {},
    }
}

pub fn fixture(count: usize) -> PathBuf {
    let lab = PathBuf::from(
        env::var_os("THANOS_TEST_ROOT")
            .expect("Use scripts/test-windows.ps1 with an explicit SnapLab directory."),
    );
    let name = lab.file_name().and_then(|n| n.to_str()).unwrap_or("");
    assert!(name
        .strip_prefix("SnapLab-")
        .is_some_and(|s| s.len() >= 7 && s.bytes().all(|c| c.is_ascii_hexdigit())));
    assert!(!lab.starts_with(Path::new(env!("CARGO_MANIFEST_DIR")).parent().unwrap()));
    let guard = Root::lock(&lab).expect("Must be an ordinary, local, out-of-tree lab");
    let root = guard.path.join(format!("case-{:016x}", OsRng.gen::<u64>()));
    assert_eq!(root.parent(), Some(guard.path.as_path()));
    fs::create_dir(&root).unwrap();
    for i in 0..count {
        fs::write(
            root.join(format!("sample-{i:02}.txt")),
            format!("test file {i}"),
        )
        .unwrap();
    }
    root
}

fn list(path: &Path) -> BTreeMap<String, Vec<u8>> {
    fs::read_dir(path)
        .unwrap()
        .map(|it| {
            let e = it.unwrap();
            let t = e.file_type().unwrap();
            assert!(t.is_dir() || t.is_file());
            (
                e.file_name().into_string().unwrap(),
                if t.is_file() {
                    fs::read(e.path()).unwrap()
                } else {
                    vec![]
                },
            )
        })
        .collect()
}

fn plan(path: &Path) -> Plan {
    engine::preview(path, &quiet()).unwrap()
}
fn chosen(p: &Plan) -> Vec<String> {
    p.view()
        .items
        .into_iter()
        .filter(|i| i.status == "move")
        .map(|i| i.name)
        .collect()
}
fn moved(root: &Path) -> String {
    let p = plan(root);
    p.authorize(&p.id, &format!("MOVE {}", p.view().selected), true)
        .unwrap();
    let outcome = p.perform(&quiet()).unwrap();
    assert_eq!(outcome.failed, 0, "{:?}", outcome.issue);
    outcome.receipt.unwrap()
}

#[test]
fn odd_even_single_and_empty_sets_have_unique_in_bounds_indices() {
    for size in 0..205 {
        let indices = engine::draw(size);
        assert_eq!(indices.len(), size / 2);
        assert!(indices.windows(2).all(|pair| pair[0] < pair[1]));
        assert!(indices.iter().all(|&n| n < size));
    }
}

#[test]
fn forged_receipts_cannot_authorize_a_restore() {
    assert!(engine::restore_preview("untrusted", &quiet()).is_err());
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn zero_one_and_all_protected_never_authorize_a_move() {
    for n in [0, 1] {
        let root = fixture(n);
        fs::write(root.join(".ENV.local"), "synthetic").unwrap();
        fs::write(root.join("yaRN.lOcK"), "synthetic").unwrap();
        let p = plan(&root);
        assert_eq!(
            (p.view().eligible, p.view().selected, p.view().skipped),
            (n, 0, 2)
        );
        assert!(p.authorize(&p.id, "MOVE 0", true).is_err());
    }
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn five_files_two_moves_cancel_untouched_nested_duplicate_and_restore() {
    let root = fixture(5);
    fs::write(root.join(".env"), "synthetic").unwrap();
    let nested = root.join("nested");
    fs::create_dir(&nested).unwrap();
    fs::write(nested.join("sample-00.txt"), "different duplicate").unwrap();
    fs::write(nested.join(".env.production"), "nested protected").unwrap();
    let original = list(&root);
    let untouched = list(&nested);
    drop(plan(&root));
    assert_eq!(list(&root), original);
    let p = plan(&root);
    let selection = chosen(&p);
    assert_eq!(selection, chosen(&p));
    assert_eq!(
        (p.view().eligible, p.view().selected, p.view().skipped),
        (5, 2, 2)
    );
    let recovery = root.join(p.view().recovery);
    let outcome = p.perform(&quiet()).unwrap();
    assert_eq!(
        (
            outcome.moved,
            outcome.kept,
            outcome.skipped,
            outcome.failed,
            outcome.not_attempted
        ),
        (2, 3, 2, 0, 0),
        "{:?}",
        outcome.issue
    );
    let changed = list(&root);
    assert_eq!(changed.len(), 6);
    assert!(changed.contains_key(".env") && changed.contains_key("nested"));
    let held = list(&recovery);
    assert_eq!(held.keys().cloned().collect::<Vec<_>>(), selection);
    for name in selection {
        assert!(!changed.contains_key(&name));
        assert_eq!(held[&name], original[&name]);
    }
    let receipt = outcome.receipt.unwrap();
    let mut tampered = receipt.clone();
    tampered.replace_range(12..14, "!!");
    assert!(engine::restore_preview(&tampered, &quiet()).is_err());
    let restore = engine::restore_preview(&receipt, &quiet()).unwrap();
    assert!(restore.authorize(&restore.id, "MOVE 2", true).is_err());
    restore.authorize(&restore.id, "RESTORE 2", true).unwrap();
    let result = restore.perform(&quiet()).unwrap();
    assert_eq!(result.restored, 2);
    assert_eq!(result.issue, None);
    assert!(result.receipt.is_none());
    assert_eq!(list(&root), original);
    assert_eq!(list(&nested), untouched);
    assert!(engine::restore_preview(&receipt, &quiet()).is_err());
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn stale_changed_missing_replaced_and_added_entries_never_redraw() {
    for change in [
        "same-size edit",
        "missing",
        "same bytes replacement",
        "new file",
        "changed keep",
        "protected",
    ] {
        let root = fixture(5);
        let p = plan(&root);
        let name = &chosen(&p)[0];
        let path = root.join(name);
        match change {
            "same-size edit" => fs::write(&path, "NEW bytes 0").unwrap(),
            "missing" => fs::rename(&path, root.join(".held")).unwrap(),
            "same bytes replacement" => {
                fs::create_dir(root.join("other")).unwrap();
                fs::rename(&path, root.join("other").join(name)).unwrap();
                fs::copy(root.join("other").join(name), &path).unwrap();
            }
            "changed keep" => {
                let keep = p
                    .view()
                    .items
                    .into_iter()
                    .find(|i| i.status == "keep")
                    .unwrap();
                fs::write(root.join(keep.name), "changed").unwrap();
            }
            "new file" => fs::write(root.join("new.txt"), "synthetic").unwrap(),
            _ => fs::rename(&path, root.join(".env")).unwrap(),
        }
        let before = list(&root);
        assert!(p.perform(&quiet()).is_err(), "{change}");
        assert_eq!(before, list(&root));
    }
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn replaced_folder_with_same_file_names_is_not_the_previewed_folder() {
    let outer = fixture(0);
    let path = outer.join("review");
    fs::create_dir(&path).unwrap();
    for name in ["a", "b"] {
        fs::write(path.join(name), "fake").unwrap();
    }
    let p = plan(&path);
    fs::rename(&path, outer.join("previous")).unwrap();
    fs::create_dir(&path).unwrap();
    for name in ["a", "b"] {
        fs::write(path.join(name), "fake").unwrap();
    }
    let before = list(&path);
    assert!(p.perform(&quiet()).is_err());
    assert_eq!(list(&path), before);
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn hard_links_are_never_candidates() {
    let root = fixture(2);
    fs::hard_link(root.join("sample-00.txt"), root.join("alias.txt")).unwrap();
    let view = plan(&root).view();
    assert_eq!((view.eligible, view.skipped, view.selected), (1, 2, 0));
    assert_eq!(
        view.items
            .iter()
            .filter(|e| e.reason == Some("Hard link"))
            .count(),
        2
    );
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn junctions_are_excluded_and_cannot_replace_ancestor_or_source() {
    let lab = fixture(0);
    let root = lab.join("input");
    let other = lab.join("other");
    fs::create_dir(&root).unwrap();
    fs::create_dir(&other).unwrap();
    fs::write(other.join("sentinel.txt"), "untouched").unwrap();
    let before = list(&other);
    for name in ["a", "b", "c", "d"] {
        fs::write(root.join(name), "fixture").unwrap();
    }
    junction::create(&other, root.join("shortcut")).unwrap();
    let p = plan(&root);
    assert_eq!(p.view().skipped, 1);
    assert!(engine::preview(&root.join("shortcut"), &quiet()).is_err());
    let source = root.join(&chosen(&p)[0]);
    fs::rename(&source, lab.join("held")).unwrap();
    junction::create(&other, &source).unwrap();
    assert!(p.perform(&quiet()).is_err());
    let p = plan(&root);
    fs::rename(&root, lab.join("old")).unwrap();
    junction::create(&other, &root).unwrap();
    assert!(p.perform(&quiet()).is_err());
    assert_eq!(list(&other), before);
}

#[test]
#[ignore = "requires unprivileged symlink capability and an explicit synthetic SnapLab"]
fn file_symlink_cannot_replace_previewed_file() {
    let lab = fixture(0);
    let root = lab.join("input");
    fs::create_dir(&root).unwrap();
    for name in ["a", "b", "c", "d"] {
        fs::write(root.join(name), "fixture").unwrap();
    }
    let other = lab.join("outside.txt");
    fs::write(&other, "untouched").unwrap();
    let p = plan(&root);
    let source = root.join(&chosen(&p)[0]);
    fs::rename(&source, lab.join("held")).unwrap();
    std::os::windows::fs::symlink_file(&other, &source)
        .expect("Windows needs symlink permission. Do not elevate to run this test.");
    assert!(p.perform(&quiet()).is_err());
    let p = plan(&root);
    assert_eq!(p.view().skipped, 1);
    assert_eq!(fs::read_to_string(other).unwrap(), "untouched");
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn access_denied_stops_preflight_without_a_partial_move_then_retry_works() {
    let root = fixture(4);
    let p = plan(&root);
    let before = list(&root);
    let file = OpenOptions::new()
        .read(true)
        .share_mode(0)
        .open(root.join(&chosen(&p)[1]))
        .unwrap();
    assert!(p.perform(&quiet()).is_err());
    drop(file);
    assert_eq!(list(&root), before);
    let token = moved(&root);
    engine::restore_preview(&token, &quiet())
        .unwrap()
        .perform(&quiet())
        .unwrap();
    assert_eq!(list(&root), before);
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn restore_refuses_overwrite_before_and_after_review_then_retries() {
    let root = fixture(4);
    let before = list(&root);
    let token = moved(&root);
    let restore = engine::restore_preview(&token, &quiet()).unwrap();
    let destination = root.join(&restore.view().items[0].name);
    fs::write(&destination, "new file").unwrap();
    assert!(restore.perform(&quiet()).is_err());
    assert!(engine::restore_preview(&token, &quiet()).is_err());
    assert_eq!(fs::read_to_string(&destination).unwrap(), "new file");
    fs::rename(&destination, root.join("saved.txt")).unwrap();
    let outcome = engine::restore_preview(&token, &quiet())
        .unwrap()
        .perform(&quiet())
        .unwrap();
    assert_eq!(outcome.restored, 2);
    for (name, content) in before {
        assert_eq!(fs::read(root.join(name)).unwrap(), content);
    }
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn partial_failure_stops_at_first_conflict_without_overwriting_or_substituting() {
    let root = fixture(7);
    let p = plan(&root);
    let folder = root.join(p.view().recovery);
    let names = chosen(&p);
    let conflict = folder.join(&names[1]);
    let outcome = p
        .perform(&Task {
            stopped: &|| false,
            report: &|p| {
                if p.phase == "Moving to recovery" && p.done == 1 && !conflict.exists() {
                    fs::write(&conflict, "created by another process").unwrap();
                }
            },
        })
        .unwrap();
    assert_eq!(
        (
            outcome.moved,
            outcome.kept,
            outcome.failed,
            outcome.not_attempted
        ),
        (1, 4, 1, 1)
    );
    assert_eq!(
        fs::read_to_string(&conflict).unwrap(),
        "created by another process"
    );
    assert!(root.join(&names[1]).exists() && root.join(&names[2]).exists());
    let token = outcome.receipt.unwrap();
    assert!(engine::restore_preview(&token, &quiet()).is_err());
    fs::rename(&conflict, root.join("unrelated.txt")).unwrap();
    assert_eq!(
        engine::restore_preview(&token, &quiet())
            .unwrap()
            .perform(&quiet())
            .unwrap()
            .restored,
        1
    );
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn stopping_mid_move_and_mid_restore_updates_the_receipt() {
    let root = fixture(8);
    let before = list(&root);
    let stopped = Cell::new(false);
    let task = Task {
        stopped: &|| stopped.get(),
        report: &|progress| {
            if (progress.phase == "Moving to recovery" && progress.done == 2)
                || (progress.phase == "Restoring files" && progress.done == 1)
            {
                stopped.set(true);
            }
        },
    };
    let outcome = plan(&root).perform(&task).unwrap();
    assert_eq!(
        (outcome.moved, outcome.failed, outcome.not_attempted),
        (2, 0, 2)
    );
    stopped.set(false);
    let partial = engine::restore_preview(&outcome.receipt.unwrap(), &quiet())
        .unwrap()
        .perform(&task)
        .unwrap();
    assert_eq!(
        (partial.restored, partial.failed, partial.not_attempted),
        (1, 0, 1)
    );
    let last = engine::restore_preview(&partial.receipt.unwrap(), &quiet())
        .unwrap()
        .perform(&quiet())
        .unwrap();
    assert_eq!(last.restored, 1);
    assert_eq!(list(&root), before);
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn modified_recovery_file_is_never_silently_restored() {
    let root = fixture(5);
    let receipt = moved(&root);
    let restore = engine::restore_preview(&receipt, &quiet()).unwrap();
    let view = restore.view();
    fs::write(
        root.join(view.recovery).join(&view.items[0].name),
        "updated",
    )
    .unwrap();
    assert!(restore.perform(&quiet()).is_err());
    assert!(engine::restore_preview(&receipt, &quiet()).is_err());
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn zero_byte_and_unicode_files_round_trip_with_protected_siblings() {
    let root = fixture(0);
    for n in ["zero.txt", "stars-Δ.csv", "星の記録.txt", "ملف تجريبي.txt"] {
        fs::write(root.join(n), []).unwrap();
    }
    for n in [
        "example.key",
        "ReadOnly.txt",
        "package-lock.json",
        ".ENV.local",
    ] {
        fs::write(root.join(n), "synthetic protected file").unwrap();
    }
    let readonly = root.join("ReadOnly.txt");
    let mut flags = fs::metadata(&readonly).unwrap().permissions();
    flags.set_readonly(true);
    fs::set_permissions(&readonly, flags).unwrap();
    let before = list(&root);
    let p = plan(&root);
    assert_eq!(
        (p.view().eligible, p.view().selected, p.view().skipped),
        (4, 2, 4)
    );
    let result = p.perform(&quiet()).unwrap();
    assert_eq!((result.moved, result.kept, result.skipped), (2, 2, 4));
    let restored = engine::restore_preview(&result.receipt.unwrap(), &quiet())
        .unwrap()
        .perform(&quiet())
        .unwrap();
    assert_eq!(restored.restored, 2);
    assert_eq!(list(&root), before);
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn recovery_replaced_by_junction_does_not_redirect_restore() {
    let lab = fixture(0);
    let root = lab.join("input");
    let other = lab.join("other");
    fs::create_dir(&root).unwrap();
    fs::create_dir(&other).unwrap();
    for name in ["a.txt", "b.txt", "c.txt", "d.txt"] {
        fs::write(root.join(name), "synthetic").unwrap();
        fs::write(other.join(name), "unrelated synthetic").unwrap();
    }
    let other_before = list(&other);
    let token = moved(&root);
    let restore = engine::restore_preview(&token, &quiet()).unwrap();
    let recovery = root.join(restore.view().recovery);
    let held = lab.join("held");
    let recovery_before = list(&recovery);
    fs::rename(&recovery, &held).unwrap();
    junction::create(&other, &recovery).unwrap();
    assert!(restore.perform(&quiet()).is_err());
    assert!(engine::restore_preview(&token, &quiet()).is_err());
    assert_eq!(list(&other), other_before);
    assert_eq!(list(&held), recovery_before);
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn planted_recovery_destination_is_never_reused() {
    let root = fixture(5);
    let p = plan(&root);
    let folder = root.join(p.view().recovery);
    fs::create_dir(&folder).unwrap();
    fs::write(folder.join("unrelated.txt"), "fixture").unwrap();
    let before = list(&root);
    let held = list(&folder);
    assert!(p.perform(&quiet()).is_err());
    assert_eq!(list(&root), before);
    assert_eq!(list(&folder), held);
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn repository_marker_ancestor_and_protected_subtree_stop_before_preview() {
    let root = fixture(0);
    for folder in ["node_modules", "Example"] {
        let base = root.join(folder);
        let child = base.join("deep");
        fs::create_dir(&base).unwrap();
        fs::create_dir(&child).unwrap();
        if folder == "Example" {
            fs::write(base.join(".git"), "synthetic marker only").unwrap();
        }
        assert!(engine::preview(&child, &quiet()).is_err());
    }
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn cancelling_during_verification_creates_no_recovery_folder() {
    let root = fixture(5);
    let before = list(&root);
    let stop = Cell::new(false);
    let task = Task {
        stopped: &|| stop.get(),
        report: &|p| {
            if p.phase == "Verifying the selection" {
                stop.set(true);
            }
        },
    };
    assert!(plan(&root).perform(&task).is_err());
    assert_eq!(list(&root), before);
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn changes_during_preflight_invalidate_the_entire_selection() {
    for marker in [false, true] {
        let parent = fixture(0);
        let root = parent.join("Scene");
        fs::create_dir(&root).unwrap();
        for name in ["a.txt", "b.txt", "c.txt", "d.txt"] {
            fs::write(root.join(name), "synthetic").unwrap();
        }
        let preview = plan(&root);
        let additional = if marker {
            parent.join(".git")
        } else {
            root.join("late.txt")
        };
        let injected = Cell::new(false);
        let result = preview.perform(&Task {
            stopped: &|| false,
            report: &|p| {
                if p.phase == "Verifying the selection" && !injected.replace(true) {
                    fs::write(&additional, "synthetic race").unwrap();
                }
            },
        });
        assert!(injected.get() && result.is_err());
        assert_eq!(
            fs::read_dir(&root).unwrap().count(),
            if marker { 4 } else { 5 }
        );
        for name in ["a.txt", "b.txt", "c.txt", "d.txt"] {
            assert_eq!(fs::read_to_string(root.join(name)).unwrap(), "synthetic");
        }
    }
}

#[test]
#[ignore = "requires an explicit synthetic SnapLab"]
fn restore_rechecks_every_recovery_entry_after_verifying_the_files() {
    let root = fixture(5);
    let receipt = moved(&root);
    let restore = engine::restore_preview(&receipt, &quiet()).unwrap();
    let folder = root.join(restore.view().recovery);
    let before = list(&root);
    let inserted = Cell::new(false);
    let result = restore.perform(&Task {
        stopped: &|| false,
        report: &|p| {
            if p.phase == "Verifying the selection" && !inserted.replace(true) {
                fs::write(folder.join("late.txt"), "synthetic race").unwrap();
            }
        },
    });
    assert!(inserted.get() && result.is_err());
    assert_eq!(list(&root), before);
    assert_eq!(fs::read_dir(&folder).unwrap().count(), 3);
    fs::rename(folder.join("late.txt"), root.join("late.txt")).unwrap();
    let retry = engine::restore_preview(&receipt, &quiet()).unwrap();
    assert_eq!(retry.perform(&quiet()).unwrap().restored, 2);
    assert_eq!(
        fs::read_to_string(root.join("late.txt")).unwrap(),
        "synthetic race"
    );
}
