import { SnapResult } from '../types';
import WindowControls from './WindowControls';

interface SummaryProps {
    result: SnapResult;
    onReset: () => void;
}

export default function Summary({ result, onReset }: SummaryProps) {
    const isSuccess = result.success;

    return (
        <div className="app-container">
            <WindowControls />

            <div className="content flex flex-col items-center justify-center" style={{ padding: '48px 24px' }}>
                <div
                    className="animate-fade-in-up"
                    style={{ textAlign: 'center', maxWidth: '500px' }}
                >
                    {/* Status Icon */}
                    <div
                        style={{
                            width: '100px',
                            height: '100px',
                            margin: '0 auto 32px',
                            borderRadius: '50%',
                            background: isSuccess
                                ? 'linear-gradient(135deg, var(--success) 0%, #16a34a 100%)'
                                : 'linear-gradient(135deg, var(--accent-primary) 0%, #b45309 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: isSuccess
                                ? '0 0 60px var(--success-glow)'
                                : '0 0 60px var(--accent-glow)',
                        }}
                    >
                        {isSuccess ? (
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12" />
                            </svg>
                        ) : (
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <line x1="12" y1="8" x2="12" y2="12" />
                                <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                        )}
                    </div>

                    <h1
                        style={{
                            fontSize: '2rem',
                            fontWeight: 800,
                            marginBottom: '8px',
                            background: isSuccess
                                ? 'linear-gradient(135deg, var(--fg-primary) 0%, var(--success) 100%)'
                                : 'linear-gradient(135deg, var(--fg-primary) 0%, var(--accent-primary) 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                        }}
                    >
                        {isSuccess ? 'Balance Achieved' : 'Partial Completion'}
                    </h1>

                    <p style={{ color: 'var(--fg-secondary)', marginBottom: '32px' }}>
                        {isSuccess
                            ? 'The snap has been executed successfully'
                            : 'Some items could not be removed'
                        }
                    </p>

                    {/* Stats */}
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '16px',
                            marginBottom: '32px',
                        }}
                    >
                        <div className="card stat-card danger">
                            <div className="stat-label">Removed</div>
                            <div className="stat-value">{result.removed_count}</div>
                        </div>
                        <div className="card stat-card success">
                            <div className="stat-label">Remaining</div>
                            <div className="stat-value">{result.remaining_count}</div>
                        </div>
                    </div>

                    {/* Error Message */}
                    {result.error_message && (
                        <div
                            style={{
                                marginBottom: '32px',
                                padding: '16px',
                                background: 'rgba(239, 68, 68, 0.1)',
                                border: '1px solid rgba(239, 68, 68, 0.2)',
                                borderRadius: 'var(--radius-md)',
                                textAlign: 'left',
                            }}
                        >
                            <div
                                style={{
                                    fontWeight: 600,
                                    marginBottom: '8px',
                                    color: 'var(--danger)',
                                    fontSize: '0.875rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                }}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="15" y1="9" x2="9" y2="15" />
                                    <line x1="9" y1="9" x2="15" y2="15" />
                                </svg>
                                Errors
                            </div>
                            <pre
                                style={{
                                    whiteSpace: 'pre-wrap',
                                    fontSize: '0.75rem',
                                    color: 'var(--fg-secondary)',
                                    fontFamily: 'var(--font-mono)',
                                    maxHeight: '120px',
                                    overflowY: 'auto',
                                }}
                            >
                                {result.error_message}
                            </pre>
                        </div>
                    )}

                    {/* Action */}
                    <button onClick={onReset} style={{ minWidth: '200px' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                        </svg>
                        Select New Directory
                    </button>
                </div>
            </div>
        </div>
    );
}
