import { open } from '@tauri-apps/plugin-dialog';
import WindowControls from './WindowControls';
import logoSvg from '../assets/logo.svg';

interface FolderSelectProps {
    onFolderSelected: (path: string) => void;
    onOpenSettings: () => void;
}

export default function FolderSelect({ onFolderSelected, onOpenSettings }: FolderSelectProps) {
    const handleSelectFolder = async () => {
        const selected = await open({
            directory: true,
            multiple: false,
            title: 'Select Directory',
        });

        if (selected && typeof selected === 'string') {
            onFolderSelected(selected);
        }
    };

    return (
        <div className="app-container">
            <WindowControls onOpenSettings={onOpenSettings} />

            <div className="content flex flex-col items-center justify-center" style={{ padding: '48px 24px' }}>
                {/* Hero Section */}
                <div
                    className="animate-fade-in-up"
                    style={{
                        maxWidth: '560px',
                        textAlign: 'center',
                    }}
                >
                    {/* Logo */}
                    <div
                        style={{
                            width: '100px',
                            height: '100px',
                            margin: '0 auto 24px',
                            filter: 'drop-shadow(0 0 30px rgba(107, 70, 193, 0.4))',
                        }}
                    >
                        <img
                            src={logoSvg}
                            alt="Thanos Logo"
                            style={{
                                width: '100%',
                                height: '100%',
                            }}
                        />
                    </div>

                    {/* Wordmark */}
                    <h1
                        style={{
                            fontSize: '2.75rem',
                            fontWeight: 800,
                            letterSpacing: '-0.04em',
                            marginBottom: '8px',
                            background: 'linear-gradient(135deg, var(--fg-primary) 0%, var(--accent-primary) 50%, var(--purple-primary) 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                        }}
                    >
                        THANOS
                    </h1>

                    {/* Version badge */}
                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 12px',
                            background: 'var(--bg-tertiary)',
                            borderRadius: 'var(--radius-md)',
                            fontSize: '0.75rem',
                            color: 'var(--fg-muted)',
                            marginBottom: '40px',
                        }}
                    >
                        <span style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            background: 'var(--success)',
                            boxShadow: '0 0 8px var(--success-glow)',
                        }} />
                        v0.1.0
                    </div>

                    {/* Tagline */}
                    <h2
                        style={{
                            fontSize: '1.5rem',
                            fontWeight: 600,
                            color: 'var(--fg-primary)',
                            marginBottom: '16px',
                            lineHeight: 1.3,
                        }}
                    >
                        Perfectly balanced, as all things should be.
                    </h2>

                    {/* Description */}
                    <p
                        style={{
                            fontSize: '1rem',
                            color: 'var(--fg-secondary)',
                            lineHeight: 1.6,
                            marginBottom: '40px',
                        }}
                    >
                        Select a directory to begin.
                        <br />
                        Exactly half of the eligible items will be removed.
                    </p>

                    {/* CTA Button */}
                    <button
                        onClick={handleSelectFolder}
                        className="animate-glow"
                        style={{
                            padding: '16px 32px',
                            fontSize: '1rem',
                        }}
                    >
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                        </svg>
                        Select Directory
                    </button>
                </div>

                {/* Decorative element */}
                <div
                    style={{
                        position: 'absolute',
                        bottom: '32px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        display: 'flex',
                        gap: '8px',
                    }}
                >
                    {[...Array(3)].map((_, i) => (
                        <div
                            key={i}
                            style={{
                                width: '4px',
                                height: '4px',
                                borderRadius: '50%',
                                background: 'var(--fg-muted)',
                                opacity: 0.4,
                            }}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
