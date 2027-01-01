'use client';

import React from 'react';
import { FiInbox, FiRotateCcw } from 'react-icons/fi';

interface EmptyStateProps {
    title?: string;
    description?: string;
    icon?: React.ReactNode;
    onReset?: () => void;
    resetLabel?: string;
    action?: React.ReactNode;
    compact?: boolean;
}

export default function EmptyState({
    title = 'No records found',
    description = 'Try adjusting your search or filter criteria.',
    icon,
    onReset,
    resetLabel = 'Reset filters',
    action,
    compact = false,
}: EmptyStateProps) {
    return (
        <div
            className="d-flex flex-column align-items-center justify-content-center text-center"
            style={{
                padding: compact ? '28px 16px' : '40px 20px',
                gap: '10px',
            }}
        >
            <span
                className="d-inline-flex align-items-center justify-content-center rounded-circle"
                style={{
                    width: compact ? '44px' : '52px',
                    height: compact ? '44px' : '52px',
                    backgroundColor: '#EAF4F8',
                    border: '1px solid rgba(31, 116, 148, 0.18)',
                    color: '#1F7494',
                }}
            >
                {icon || <FiInbox size={compact ? 20 : 24} />}
            </span>
            <div>
                <div
                    style={{
                        fontSize: compact ? '14px' : '15px',
                        fontWeight: 600,
                        color: '#0F172A',
                        marginBottom: '3px',
                    }}
                >
                    {title}
                </div>
                {description && (
                    <div
                        style={{
                            fontSize: '12.5px',
                            fontWeight: 500,
                            color: '#64748B',
                            maxWidth: '320px',
                            lineHeight: 1.45,
                        }}
                    >
                        {description}
                    </div>
                )}
            </div>
            {(onReset || action) && (
                <div className="d-flex flex-wrap align-items-center justify-content-center mt-1" style={{ gap: '8px' }}>
                    {onReset && (
                        <button
                            type="button"
                            onClick={onReset}
                            className="btn btn-light d-inline-flex align-items-center"
                            style={{
                                height: '34px',
                                minHeight: '34px',
                                padding: '0 13px',
                                borderRadius: '9px',
                                fontSize: '12.5px',
                                fontWeight: 600,
                                gap: '6px',
                            }}
                        >
                            <FiRotateCcw size={13} />
                            <span>{resetLabel}</span>
                        </button>
                    )}
                    {action}
                </div>
            )}
        </div>
    );
}
