use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use walkdir::WalkDir;
use rand::seq::SliceRandom;
use rand::thread_rng;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileItem {
    pub path: String,
    pub name: String,
    pub size: u64,
    pub is_dir: bool,
    pub is_protected: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ScanResult {
    pub total_items: usize,
    pub eligible_items: Vec<FileItem>,
    pub protected_items: Vec<FileItem>,
    pub items_to_remove: usize,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SnapResult {
    pub removed_count: usize,
    pub remaining_count: usize,
    pub success: bool,
    pub error_message: Option<String>,
}

// Protected patterns - these items will never be deleted
const PROTECTED_PATTERNS: &[&str] = &[
    ".git",
    ".svn",
    ".hg",
    "node_modules",
    ".env",
    ".env.local",
    ".env.production",
    "package-lock.json",
    "yarn.lock",
    "Cargo.lock",
    "target",
    ".vscode",
    ".idea",
    "__pycache__",
    ".DS_Store",
];

// Root/system directories that should never be scanned
const BLOCKED_PATHS: &[&str] = &[
    "/",
    "/bin",
    "/boot",
    "/dev",
    "/etc",
    "/lib",
    "/lib64",
    "/proc",
    "/root",
    "/sbin",
    "/sys",
    "/usr",
    "/var",
    "C:\\Windows",
    "C:\\Program Files",
    "C:\\Program Files (x86)",
    "C:\\ProgramData",
    "C:\\System Volume Information",
];

fn is_protected_item(path: &Path) -> bool {
    let name = path.file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("");
    
    PROTECTED_PATTERNS.iter().any(|pattern| name == *pattern)
}

fn is_blocked_path(path: &Path) -> bool {
    let path_str = path.to_str().unwrap_or("");
    BLOCKED_PATHS.iter().any(|blocked| {
        path_str == *blocked || path_str.starts_with(&format!("{}/", blocked))
    })
}

#[tauri::command]
pub fn scan_directory(path: String) -> Result<ScanResult, String> {
    let dir_path = Path::new(&path);
    
    // Safety check: block system directories
    if is_blocked_path(dir_path) {
        return Err("Cannot operate on system directories".to_string());
    }
    
    if !dir_path.exists() {
        return Err("Directory does not exist".to_string());
    }
    
    if !dir_path.is_dir() {
        return Err("Path is not a directory".to_string());
    }
    
    let mut eligible_items = Vec::new();
    let mut protected_items = Vec::new();
    
    // Walk directory (only direct children, not recursive)
    for entry in fs::read_dir(dir_path).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let entry_path = entry.path();
        let metadata = entry.metadata().map_err(|e| e.to_string())?;
        
        let name = entry_path
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("Unknown")
            .to_string();
        
        let size = if metadata.is_file() {
            metadata.len()
        } else {
            // For directories, calculate total size recursively
            calculate_dir_size(&entry_path)
        };
        
        let is_protected = is_protected_item(&entry_path);
        
        let file_item = FileItem {
            path: entry_path.to_str().unwrap_or("").to_string(),
            name,
            size,
            is_dir: metadata.is_dir(),
            is_protected,
        };
        
        if is_protected {
            protected_items.push(file_item);
        } else {
            eligible_items.push(file_item);
        }
    }
    
    let total_items = eligible_items.len() + protected_items.len();
    let items_to_remove = eligible_items.len() / 2; // floor division
    
    Ok(ScanResult {
        total_items,
        eligible_items,
        protected_items,
        items_to_remove,
    })
}

fn calculate_dir_size(path: &Path) -> u64 {
    WalkDir::new(path)
        .into_iter()
        .filter_map(|entry| entry.ok())
        .filter_map(|entry| entry.metadata().ok())
        .filter(|metadata| metadata.is_file())
        .map(|metadata| metadata.len())
        .sum()
}

#[tauri::command]
pub fn execute_snap(paths: Vec<String>) -> Result<SnapResult, String> {
    let mut removed_count = 0;
    let mut errors = Vec::new();
    
    for path_str in &paths {
        let path = Path::new(path_str);
        
        // Double-check it's not protected
        if is_protected_item(path) || is_blocked_path(path) {
            errors.push(format!("Skipped protected item: {}", path_str));
            continue;
        }
        
        let result = if path.is_dir() {
            fs::remove_dir_all(path)
        } else {
            fs::remove_file(path)
        };
        
        match result {
            Ok(_) => removed_count += 1,
            Err(e) => errors.push(format!("Failed to remove {}: {}", path_str, e)),
        }
    }
    
    let success = errors.is_empty();
    let error_message = if errors.is_empty() {
        None
    } else {
        Some(errors.join("\n"))
    };
    
    Ok(SnapResult {
        removed_count,
        remaining_count: paths.len() - removed_count,
        success,
        error_message,
    })
}

#[tauri::command]
pub fn select_random_half(items: Vec<FileItem>) -> Result<Vec<FileItem>, String> {
    let mut rng = thread_rng();
    let count = items.len() / 2; // floor division
    
    let mut shuffled = items.clone();
    shuffled.shuffle(&mut rng);
    
    Ok(shuffled.into_iter().take(count).collect())
}
