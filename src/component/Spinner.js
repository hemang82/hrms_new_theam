import React from 'react';

export default function Spinner({ message, isActive = true }) {
    if (!isActive) return null;
    return (
        <div className="hrms-spinner-overlay" role="status" aria-live="polite" aria-label={message || 'Loading'}>
            <div className="hrms-spinner-card">
                <div className="hrms-spinner-ring-wrap">
                    <span className="hrms-spinner-ring" />
                    <img
                        src="/dist/images/logos/hrms_icon.png"
                        alt="HRMS"
                        className="hrms-spinner-logo"
                    />
                </div>
                {message && <p className="hrms-spinner-text">{message}</p>}
            </div>
        </div>
    );
}
