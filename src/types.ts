// TypeScript interfaces strictly mirroring Rust structs

export interface FileItem {
  path: string;
  name: string;
  size: number;
  is_dir: boolean;
  is_protected: boolean;
}

export interface ScanResult {
  total_items: number;
  eligible_items: FileItem[];
  protected_items: FileItem[];
  items_to_remove: number;
}

export interface SnapResult {
  removed_count: number;
  remaining_count: number;
  success: boolean;
  error_message: string | null;
}

export type AppScreen =
  | 'SELECT_FOLDER'
  | 'PREVIEW'
  | 'CONFIRM'
  | 'EXECUTING'
  | 'SUMMARY'
  | 'SETTINGS';
