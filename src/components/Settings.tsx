import { useTheme } from '../contexts/ThemeContext';
import { themes, ThemeName } from '../themes';
import WindowControls from './WindowControls';
import logoSvg from '../assets/logo.svg';

interface SettingsProps {
    onClose: () => void;
}

export default function Settings({ onClose }: SettingsProps) {
    const { themeName, setTheme } = useTheme();

    const handleThemeSelect = (theme: ThemeName) => {
        setTheme(theme);
    };

    return (
        <div className="app-container">
            <WindowControls />

            {/* Header */}
            <div
                data-tauri-drag-region
                style={{
                    padding: '48px 24px 24px',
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
                    Settings
                </h1>
                <p style={{ color: 'var(--fg-muted)', fontSize: '0.875rem' }}>
                    Customize your experience
                </p>
            </div>

            <div className="content" style={{ padding: '24px' }}>
                {/* Theme Selection */}
                <section className="animate-fade-in" style={{ marginBottom: '32px' }}>
                    <div style={{ marginBottom: '20px' }}>
                        <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '4px' }}>
                            Appearance
                        </h2>
                        <p style={{ color: 'var(--fg-muted)', fontSize: '0.8125rem' }}>
                            Choose your preferred visual style
                        </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                        {(Object.keys(themes) as ThemeName[]).map((name) => {
                            const theme = themes[name];
                            const isActive = themeName === name;

                            return (
                                <button
                                    key={name}
                                    onClick={() => handleThemeSelect(name)}
                                    className={isActive ? '' : 'secondary'}
                                    style={{
                                        padding: '20px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'flex-start',
                                        gap: '12px',
                                        textAlign: 'left',
                                        height: 'auto',
                                        position: 'relative',
                                        overflow: 'hidden',
                                    }}
                                >
                                    {/* Color preview */}
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                        <div
                                            style={{
                                                width: '20px',
                                                height: '20px',
                                                borderRadius: '50%',
                                                background: theme.colors.background,
                                                border: '2px solid var(--border-primary)',
                                            }}
                                        />
                                        <div
                                            style={{
                                                width: '20px',
                                                height: '20px',
                                                borderRadius: '50%',
                                                background: theme.colors.accent,
                                                border: '2px solid var(--border-primary)',
                                            }}
                                        />
                                        <div
                                            style={{
                                                width: '20px',
                                                height: '20px',
                                                borderRadius: '50%',
                                                background: theme.colors.accentSecondary,
                                                border: '2px solid var(--border-primary)',
                                            }}
                                        />
                                    </div>

                                    <div>
                                        <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: '2px' }}>
                                            {theme.displayName}
                                        </div>
                                        <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                                            {theme.description}
                                        </div>
                                    </div>

                                    {isActive && (
                                        <div
                                            style={{
                                                position: 'absolute',
                                                top: '8px',
                                                right: '8px',
                                                width: '20px',
                                                height: '20px',
                                                borderRadius: '50%',
                                                background: 'var(--bg-primary)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                                <polyline points="20 6 9 17 4 12" />
                                            </svg>
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* Protected Patterns */}
                <section className="animate-fade-in" style={{ marginBottom: '32px', animationDelay: '100ms' }}>
                    <div style={{ marginBottom: '16px' }}>
                        <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '4px' }}>
                            Protected Items
                        </h2>
                        <p style={{ color: 'var(--fg-muted)', fontSize: '0.8125rem' }}>
                            These patterns are always protected from deletion
                        </p>
                    </div>

                    <div
                        className="card"
                        style={{
                            padding: '16px',
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '8px',
                            }}
                        >
                            {['.git', '.svn', 'node_modules', '.env', '.vscode', '.idea', '__pycache__', 'Cargo.lock', 'package-lock.json'].map(pattern => (
                                <span
                                    key={pattern}
                                    style={{
                                        padding: '6px 12px',
                                        background: 'var(--bg-tertiary)',
                                        borderRadius: 'var(--radius-md)',
                                        fontSize: '0.8125rem',
                                        fontFamily: 'var(--font-mono)',
                                        color: 'var(--fg-secondary)',
                                    }}
                                >
                                    {pattern}
                                </span>
                            ))}
                        </div>
                    </div>
                </section>

                {/* About */}
                <section className="animate-fade-in" style={{ marginBottom: '32px', animationDelay: '200ms' }}>
                    <div style={{ marginBottom: '16px' }}>
                        <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '4px' }}>
                            About
                        </h2>
                    </div>

                    <div
                        className="card"
                        style={{
                            padding: '16px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '16px',
                        }}
                    >
                        <img
                            src={logoSvg}
                            alt="Thanos Logo"
                            style={{
                                width: '48px',
                                height: '48px',
                            }}
                        />
                        <div>
                            <div style={{ fontWeight: 600, marginBottom: '2px' }}>Thanos</div>
                            <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>
                                Version 0.1.0 • Perfectly balanced file deletion
                            </div>
                        </div>
                    </div>
                </section>

                {/* Actions */}
                <div
                    style={{
                        display: 'flex',
                        gap: '12px',
                        paddingTop: '16px',
                        borderTop: '1px solid var(--border-primary)',
                    }}
                >
                    <button onClick={onClose} style={{ flex: 1 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        Back to App
                    </button>
                    <button
                        className="secondary"
                        onClick={() => {
                            setTheme('cosmic');
                            localStorage.clear();
                        }}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                            <path d="M3 3v5h5" />
                        </svg>
                        Reset
                    </button>
                </div>
            </div>
        </div>
    );
}
