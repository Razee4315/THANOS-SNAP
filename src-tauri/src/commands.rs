use crate::engine::{self, Outcome, Plan, Preview, Progress, Summary, Task};
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex,
};
use tauri::{ipc::Channel, State, Window};
use tauri_plugin_dialog::DialogExt;

type Checked<T> = Result<T, String>;
type Shared = Arc<Session>;

#[derive(Default)]
pub struct Session {
    preview: Mutex<Option<Plan>>,
    busy: AtomicBool,
    stop: AtomicBool,
}

impl Session {
    fn access(&self) -> Checked<std::sync::MutexGuard<'_, Option<Plan>>> {
        self.preview
            .lock()
            .map_err(|_| "Restart the app to start a fresh preview.".into())
    }
    fn save(&self, plan: Plan) -> Checked<Preview> {
        let view = plan.view();
        *self.access()? = Some(plan);
        Ok(view)
    }
    pub fn request_stop(&self) -> bool {
        if self.busy.load(Ordering::SeqCst) {
            self.stop.store(true, Ordering::SeqCst);
            true
        } else {
            false
        }
    }
    fn take_authorized(&self, id: &str, phrase: &str, accepted: bool) -> Checked<Plan> {
        let mut active = self.access()?;
        let plan = active
            .as_ref()
            .ok_or("This preview expired. Choose the folder again.")?;
        plan.authorize(id, phrase, accepted)?;
        active.take().ok_or("This preview expired.".into())
    }
    pub fn discard(&self, id: &str) -> Checked<()> {
        let mut active = self.access()?;
        if active.as_ref().is_some_and(|plan| plan.id == id) {
            *active = None;
        }
        Ok(())
    }
}

struct Busy(Shared);
impl Drop for Busy {
    fn drop(&mut self) {
        self.0.busy.store(false, Ordering::SeqCst);
    }
}

async fn run<T: Send + 'static>(
    state: Shared,
    progress: Channel<Progress>,
    work: impl FnOnce(&Session, &Task<'_>) -> Checked<T> + Send + 'static,
) -> Checked<T> {
    if state.busy.swap(true, Ordering::SeqCst) {
        return Err("Finish the current review first.".into());
    }
    let guard = Busy(state);
    guard.0.stop.store(false, Ordering::SeqCst);
    let job = tauri::async_runtime::spawn_blocking(move || {
        let session = &guard.0;
        let task = Task {
            stopped: &|| session.stop.load(Ordering::SeqCst),
            report: &|p| {
                if progress.send(p).is_err() {
                    session.request_stop();
                }
            },
        };
        work(session, &task)
    });
    job.await.map_err(|_| {
        "The operation was interrupted. Inspect the original folder and any Snap Recovery folder in Explorer.".to_string()
    })?
}

// Folder authority starts at the OS picker, never from a string sent by the webview.
#[tauri::command]
pub async fn choose_folder(
    window: Window,
    state: State<'_, Shared>,
    progress: Channel<Progress>,
) -> Checked<Option<Preview>> {
    run(state.inner().clone(), progress, move |session, task| {
        *session.access()? = None;
        let path = window
            .dialog()
            .file()
            .set_parent(&window)
            .set_title("Choose a folder to preview")
            .blocking_pick_folder();
        let Some(path) = path else { return Ok(None) };
        let path = path.into_path().map_err(|_| "Choose a local folder.")?;
        session.save(engine::preview(&path, task)?).map(Some)
    })
    .await
}

#[tauri::command]
pub fn describe_recovery(receipt: String) -> Checked<Summary> {
    engine::describe(&receipt)
}

#[tauri::command]
pub async fn review_recovery(
    receipt: String,
    state: State<'_, Shared>,
    progress: Channel<Progress>,
) -> Checked<Preview> {
    run(state.inner().clone(), progress, move |session, task| {
        *session.access()? = None;
        session.save(engine::restore_preview(&receipt, task)?)
    })
    .await
}

#[tauri::command]
pub fn discard_preview(id: String, state: State<'_, Shared>) -> Checked<()> {
    state.discard(&id)
}

#[tauri::command]
pub fn stop_current(state: State<'_, Shared>) -> bool {
    state.request_stop()
}

#[tauri::command]
pub async fn confirm_preview(
    id: String,
    phrase: String,
    accepted: bool,
    state: State<'_, Shared>,
    progress: Channel<Progress>,
) -> Checked<Outcome> {
    run(state.inner().clone(), progress, move |session, task| {
        session
            .take_authorized(&id, &phrase, accepted)?
            .perform(task)
    })
    .await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::tests::{fixture, quiet};

    #[test]
    #[ignore = "requires an explicit synthetic SnapLab"]
    fn cancellation_and_single_use_are_enforced_in_rust() {
        let root = fixture(4);
        let session = Session::default();
        let plan = engine::preview(&root, &quiet()).unwrap();
        let id = plan.id.clone();
        session.save(plan).unwrap();
        assert!(session.take_authorized("forged", "MOVE 2", true).is_err());
        assert!(session.take_authorized(&id, "MOVE 3", true).is_err());
        assert!(session.take_authorized(&id, "MOVE 2", false).is_err());
        session.discard(&id).unwrap();
        assert!(session.take_authorized(&id, "MOVE 2", true).is_err());
        assert_eq!(std::fs::read_dir(&root).unwrap().count(), 4);
        let plan = engine::preview(&root, &quiet()).unwrap();
        let id = plan.id.clone();
        session.save(plan).unwrap();
        assert!(session.take_authorized(&id, "MOVE 2", true).is_ok());
        assert!(session.take_authorized(&id, "MOVE 2", true).is_err());
    }
}
