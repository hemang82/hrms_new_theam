'use client';

import React from 'react';

interface BrandLogoProps {
    size?: 'sm' | 'md' | 'lg';
}

const SIZE_CONFIG = {
    sm: {
        icon: 36,
        gap: 9,
        titleSize: '15.5px',
        titleTracking: '0.08em',
        subSize: '7.5px',
        subTracking: '0.08em',
    },
    md: {
        icon: 42,
        gap: 11,
        titleSize: '18.5px',
        titleTracking: '0.085em',
        subSize: '8.5px',
        subTracking: '0.095em',
    },
    lg: {
        icon: 48,
        gap: 12,
        titleSize: '21px',
        titleTracking: '0.09em',
        subSize: '9.5px',
        subTracking: '0.1em',
    },
};

export default function BrandLogo({ size = 'sm' }: BrandLogoProps) {
    const cfg = SIZE_CONFIG[size];

    return (
        <span
            className="d-inline-flex align-items-center text-nowrap"
            style={{
                gap: `${cfg.gap}px`,
                fontFamily: 'var(--font-sans), "Manrope", system-ui, sans-serif',
                lineHeight: 1,
                userSelect: 'none',
            }}
        >
            <img
                src="/dist/images/logos/hrms_icon.png"
                width={cfg.icon}
                height={cfg.icon}
                alt="Tracewave"
                draggable={false}
                style={{
                    width: `${cfg.icon}px`,
                    height: `${cfg.icon}px`,
                    objectFit: 'contain',
                    display: 'block',
                    flexShrink: 0,
                }}
            />
            <span className="d-flex flex-column justify-content-center" style={{ gap: '3px', minWidth: 0 }}>
                <span
                    style={{
                        fontSize: cfg.titleSize,
                        fontWeight: 700,
                        letterSpacing: cfg.titleTracking,
                        color: '#1B4965',
                        lineHeight: 1.05,
                    }}
                >
                    TRACEWAVE
                </span>
                <span
                    style={{
                        fontSize: cfg.subSize,
                        fontWeight: 600,
                        letterSpacing: cfg.subTracking,
                        color: '#1F7494',
                        lineHeight: 1.1,
                    }}
                >
                    TRANSPARENCY PVT. LTD.
                </span>
            </span>
        </span>
    );
}
