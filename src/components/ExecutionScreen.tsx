import WindowControls from './WindowControls';

export default function ExecutionScreen() {
    return (
        <div className="app-container">
            <WindowControls />

            <div className="content flex flex-col items-center justify-center" style={{ padding: '48px 24px' }}>
                <div
                    className="animate-fade-in-up"
                    style={{ textAlign: 'center', maxWidth: '400px' }}
                >
                    {/* Animated Snap Icon */}
                    <div
                        className="animate-pulse"
                        style={{
                            width: '120px',
                            height: '120px',
                            margin: '0 auto 32px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--purple-primary) 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 0 60px var(--accent-glow), 0 0 100px var(--purple-glow)',
                        }}
                    >
                        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="var(--bg-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                        </svg>
                    </div>

                    <h1
                        style={{
                            fontSize: '2rem',
                            fontWeight: 800,
                            marginBottom: '8px',
                            background: 'linear-gradient(135deg, var(--fg-primary) 0%, var(--accent-primary) 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                        }}
                    >
                        The Snap
                    </h1>

                    <p style={{ color: 'var(--fg-secondary)', marginBottom: '24px' }}>
                        Removing items...
                    </p>

                    {/* Loading Bar */}
                    <div
                        style={{
                            width: '100%',
                            height: '4px',
                            background: 'var(--bg-tertiary)',
                            borderRadius: '2px',
                            overflow: 'hidden',
                            marginBottom: '24px',
                        }}
                    >
                        <div
                            style={{
                                width: '40%',
                                height: '100%',
                                background: 'linear-gradient(90deg, var(--accent-primary) 0%, var(--purple-primary) 100%)',
                                borderRadius: '2px',
                                animation: 'shimmer 1.5s ease-in-out infinite',
                                backgroundSize: '200% 100%',
                            }}
                        />
                    </div>

                    <p style={{ color: 'var(--fg-muted)', fontSize: '0.8125rem' }}>
                        Do not close this window
                    </p>
                </div>
            </div>
        </div>
    );
}
