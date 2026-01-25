import { getCurrentWindow } from '@tauri-apps/api/window';

interface WindowControlsProps {
    onOpenSettings?: () => void;
}

export default function WindowControls({ onOpenSettings }: WindowControlsProps) {
    const appWindow = getCurrentWindow();

    const handleMinimize = () => appWindow.minimize();
    const handleMaximize = () => appWindow.toggleMaximize();
    const handleClose = () => appWindow.close();

    const buttonStyle: React.CSSProperties = {
        width: '46px',
        height: '36px',
        padding: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'transparent',
        border: 'none',
        color: 'var(--fg-secondary)',
        cursor: 'pointer',
        transition: 'all 150ms ease',
        borderRadius: 0,
        boxShadow: 'none',
    };

    return (
        <>
            {/* Drag region - covers the entire top area except buttons */}
            <div
                data-tauri-drag-region
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: onOpenSettings ? '184px' : '138px', // Leave space for buttons
                    height: '40px',
                    zIndex: 9998,
                    WebkitAppRegion: 'drag',
                    cursor: 'grab',
                } as React.CSSProperties}
            />

            {/* Window controls container */}
            <div
                style={{
                    position: 'fixed',
                    top: 0,
                    right: 0,
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    zIndex: 9999,
                }}
            >
                {onOpenSettings && (
                    <button
                        onClick={onOpenSettings}
                        style={{
                            ...buttonStyle,
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.color = 'var(--fg-primary)';
                            e.currentTarget.style.background = 'var(--bg-tertiary)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.color = 'var(--fg-secondary)';
                            e.currentTarget.style.background = 'transparent';
                        }}
                        title="Settings"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="3" />
                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                        </svg>
                    </button>
                )}

                <button
                    onClick={handleMinimize}
                    style={buttonStyle}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.color = 'var(--fg-primary)';
                        e.currentTarget.style.background = 'var(--bg-tertiary)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--fg-secondary)';
                        e.currentTarget.style.background = 'transparent';
                    }}
                    title="Minimize"
                >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <rect x="2" y="5.5" width="8" height="1" fill="currentColor" />
                    </svg>
                </button>

                <button
                    onClick={handleMaximize}
                    style={buttonStyle}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.color = 'var(--fg-primary)';
                        e.currentTarget.style.background = 'var(--bg-tertiary)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--fg-secondary)';
                        e.currentTarget.style.background = 'transparent';
                    }}
                    title="Maximize"
                >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <rect x="2" y="2" width="8" height="8" stroke="currentColor" strokeWidth="1" fill="none" />
                    </svg>
                </button>

                <button
                    onClick={handleClose}
                    style={buttonStyle}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.color = '#fff';
                        e.currentTarget.style.background = '#e81123';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--fg-secondary)';
                        e.currentTarget.style.background = 'transparent';
                    }}
                    title="Close"
                >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M2 2L10 10M10 2L2 10" stroke="currentColor" strokeWidth="1.2" />
                    </svg>
                </button>
            </div>
        </>
    );
}
