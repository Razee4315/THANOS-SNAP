import { useState } from 'react';

interface ConfirmationModalProps {
    itemCount: number;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function ConfirmationModal({ itemCount, onConfirm, onCancel }: ConfirmationModalProps) {
    const [inputValue, setInputValue] = useState('');
    const isValid = inputValue === 'SNAP';

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isValid) {
            onConfirm();
        }
    };

    return (
        <div className="modal-backdrop">
            <div
                className="animate-fade-in-up"
                style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: 'var(--radius-xl)',
                    padding: '40px',
                    maxWidth: '440px',
                    width: '90%',
                    boxShadow: '0 25px 80px rgba(0, 0, 0, 0.6), 0 0 100px rgba(239, 68, 68, 0.1)',
                }}
            >
                {/* Header with Icon */}
                <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                    {/* Animated Warning Ring */}
                    <div
                        style={{
                            width: '72px',
                            height: '72px',
                            margin: '0 auto 20px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(239, 68, 68, 0.05) 100%)',
                            border: '2px solid rgba(239, 68, 68, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            position: 'relative',
                        }}
                    >
                        {/* Inner glow */}
                        <div
                            className="animate-pulse"
                            style={{
                                position: 'absolute',
                                inset: '-4px',
                                borderRadius: '50%',
                                background: 'radial-gradient(circle, rgba(239, 68, 68, 0.2) 0%, transparent 70%)',
                            }}
                        />
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'relative' }}>
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                            <line x1="12" y1="9" x2="12" y2="13" />
                            <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                    </div>

                    <h2 style={{ fontSize: '1.375rem', fontWeight: 700, marginBottom: '6px' }}>
                        Final Confirmation
                    </h2>
                    <p style={{ color: 'var(--fg-muted)', fontSize: '0.875rem' }}>
                        This action is irreversible
                    </p>
                </div>

                {/* Stats Card */}
                <div
                    style={{
                        background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(239, 68, 68, 0.02) 100%)',
                        border: '1px solid rgba(239, 68, 68, 0.15)',
                        borderRadius: 'var(--radius-lg)',
                        padding: '24px',
                        marginBottom: '24px',
                        textAlign: 'center',
                    }}
                >
                    <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                        Items to be deleted
                    </div>
                    <div
                        style={{
                            fontSize: '3.5rem',
                            fontWeight: 800,
                            fontFamily: 'var(--font-display)',
                            lineHeight: 1,
                            color: 'var(--danger)',
                            textShadow: '0 0 40px var(--danger-glow)',
                        }}
                    >
                        {itemCount}
                    </div>
                </div>

                {/* Warning Banner */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 14px',
                        background: 'rgba(239, 68, 68, 0.08)',
                        borderRadius: 'var(--radius-md)',
                        marginBottom: '24px',
                    }}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span style={{ color: 'var(--fg-secondary)', fontSize: '0.8125rem' }}>
                        These items will be <strong style={{ color: 'var(--danger)' }}>permanently deleted</strong>. No recovery possible.
                    </span>
                </div>

                {/* Confirmation Form */}
                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '20px' }}>
                        <label
                            style={{
                                display: 'block',
                                marginBottom: '10px',
                                fontSize: '0.8125rem',
                                color: 'var(--fg-secondary)',
                            }}
                        >
                            Type <strong style={{ color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>SNAP</strong> to confirm deletion
                        </label>
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value.toUpperCase())}
                            placeholder="SNAP"
                            autoFocus
                            style={{
                                textAlign: 'center',
                                textTransform: 'uppercase',
                                fontWeight: 600,
                                letterSpacing: '0.25em',
                                fontSize: '1.125rem',
                                padding: '14px 16px',
                                background: 'var(--bg-primary)',
                                borderColor: isValid ? 'var(--success)' : 'var(--border-primary)',
                                boxShadow: isValid ? '0 0 0 3px var(--success-glow)' : 'none',
                            }}
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button
                            type="button"
                            className="secondary"
                            onClick={onCancel}
                            style={{ flex: 1, padding: '14px 20px' }}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M19 12H5M12 19l-7-7 7-7" />
                            </svg>
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!isValid}
                            style={{
                                flex: 1,
                                padding: '14px 20px',
                                background: isValid
                                    ? 'linear-gradient(135deg, var(--danger) 0%, #dc2626 100%)'
                                    : 'var(--bg-tertiary)',
                                color: isValid ? 'white' : 'var(--fg-muted)',
                                boxShadow: isValid ? '0 0 30px var(--danger-glow)' : 'none',
                                cursor: isValid ? 'pointer' : 'not-allowed',
                            }}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                            </svg>
                            Execute Snap
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
