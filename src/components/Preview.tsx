import { FileItem, ScanResult } from '../types';
import WindowControls from './WindowControls';

interface PreviewProps {
    scanResult: ScanResult;
    selectedItems: FileItem[];
    onConfirm: () => void;
    onCancel: () => void;
}

function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i)) + ' ' + sizes[i];
}

export default function Preview({ scanResult, selectedItems, onConfirm, onCancel }: PreviewProps) {
    const remainingItems = scanResult.eligible_items.filter(
        item => !selectedItems.find(selected => selected.path === item.path)
    );

    return (
        <div className="app-container">
            <WindowControls />

            {/* Header */}
            <div
                data-tauri-drag-region
                style={{
                    padding: '48px 24px 24px',
                    textAlign: 'center',
                    borderBottom: '1px solid var(--border-primary)',
                }}
            >
                <h1
                    data-tauri-drag-region
                    style={{
                        fontSize: '1.5rem',
                        fontWeight: 700,
                        marginBottom: '4px',
                        background: 'linear-gradient(135deg, var(--fg-primary) 0%, var(--accent-primary) 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                    }}
                >
                    Preview Changes
                </h1>
                <p style={{ color: 'var(--fg-muted)', fontSize: '0.875rem' }}>
                    Review which items will be affected
                </p>
            </div>

            <div className="content" style={{ padding: '24px' }}>
                {/* Stats Grid */}
                <div
                    className="animate-fade-in"
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '16px',
                        marginBottom: '24px',
                    }}
                >
                    <div className="card stat-card">
                        <div className="stat-label">Total Items</div>
                        <div className="stat-value">{scanResult.total_items}</div>
                    </div>
                    <div className="card stat-card danger">
                        <div className="stat-label">To Remove</div>
                        <div className="stat-value">{selectedItems.length}</div>
                    </div>
                    <div className="card stat-card success">
                        <div className="stat-label">Will Remain</div>
                        <div className="stat-value">
                            {remainingItems.length + scanResult.protected_items.length}
                        </div>
                    </div>
                </div>

                {/* File Lists */}
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '16px',
                        marginBottom: '24px',
                    }}
                >
                    {/* To be removed */}
                    <div className="card" style={{ overflow: 'hidden' }}>
                        <div
                            style={{
                                padding: '16px',
                                borderBottom: '1px solid var(--border-primary)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                            }}
                        >
                            <div
                                style={{
                                    width: '8px',
                                    height: '8px',
                                    borderRadius: '50%',
                                    background: 'var(--danger)',
                                    boxShadow: '0 0 8px var(--danger-glow)',
                                }}
                            />
                            <h3 style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                                To Be Removed ({selectedItems.length})
                            </h3>
                        </div>
                        <div className="file-list" style={{ height: '320px' }}>
                            {selectedItems.map((item, idx) => (
                                <div key={idx} className="file-item">
                                    <div>
                                        <div className="file-name">{item.name}</div>
                                        <div className="file-meta">
                                            <span className={`badge ${item.is_dir ? 'dir' : 'file'}`}>
                                                {item.is_dir ? 'DIR' : 'FILE'}
                                            </span>
                                            <span>{formatBytes(item.size)}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Will remain */}
                    <div className="card" style={{ overflow: 'hidden' }}>
                        <div
                            style={{
                                padding: '16px',
                                borderBottom: '1px solid var(--border-primary)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                            }}
                        >
                            <div
                                style={{
                                    width: '8px',
                                    height: '8px',
                                    borderRadius: '50%',
                                    background: 'var(--success)',
                                    boxShadow: '0 0 8px var(--success-glow)',
                                }}
                            />
                            <h3 style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                                Will Remain ({remainingItems.length + scanResult.protected_items.length})
                            </h3>
                        </div>
                        <div className="file-list" style={{ height: '320px' }}>
                            {remainingItems.map((item, idx) => (
                                <div key={`remain-${idx}`} className="file-item">
                                    <div>
                                        <div className="file-name">{item.name}</div>
                                        <div className="file-meta">
                                            <span className={`badge ${item.is_dir ? 'dir' : 'file'}`}>
                                                {item.is_dir ? 'DIR' : 'FILE'}
                                            </span>
                                            <span>{formatBytes(item.size)}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {scanResult.protected_items.map((item, idx) => (
                                <div key={`protected-${idx}`} className="file-item">
                                    <div>
                                        <div className="file-name">{item.name}</div>
                                        <div className="file-meta">
                                            <span className="badge protected">PROTECTED</span>
                                            <span>{formatBytes(item.size)}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                    <button className="secondary" onClick={onCancel} style={{ minWidth: '140px' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        Cancel
                    </button>
                    <button onClick={onConfirm} style={{ minWidth: '180px' }}>
                        Proceed to Confirmation
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
}
