#[cfg(not(windows))]
compile_error!("This version requires Windows and fixed local NTFS storage. No unsafe filesystem fallback is provided.");

mod commands;
mod engine;
mod native;
mod policy;
#[cfg(test)]
mod tests;
mod ticket;

use commands::{
    choose_folder, confirm_preview, describe_recovery, discard_preview, review_recovery,
    stop_current, Session,
};
use std::sync::Arc;
use tauri::Manager;

pub fn run() {
    tauri::Builder::default()
        .manage(Arc::new(Session::default()))
        .plugin(tauri_plugin_dialog::init())
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Destroyed = event {
                window.state::<Arc<Session>>().request_stop();
            }
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.state::<Arc<Session>>().request_stop() {
                    api.prevent_close();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            choose_folder,
            confirm_preview,
            describe_recovery,
            discard_preview,
            review_recovery,
            stop_current
        ])
        .run(tauri::generate_context!())
        .expect("could not run Thanos Snap");
}
