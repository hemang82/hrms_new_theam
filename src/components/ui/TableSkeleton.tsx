'use client';

import React from 'react';

interface TableSkeletonProps {
  variant?: 'table' | 'cards';
  rows?: number;
  columns?: number;
  withAvatar?: boolean;
}

export default function TableSkeleton({
  variant = 'table',
  rows = 6,
  columns = 6,
  withAvatar = true,
}: TableSkeletonProps) {
  if (variant === 'cards') {
    return (
      <div className="d-flex flex-column" style={{ gap: '12px' }} aria-busy="true" aria-label="Loading records">
        {Array.from({ length: Math.min(rows, 4) }).map((_, idx) => (
          <div key={idx} className="hrms-card" style={{ padding: '16px' }}>
            <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
              <div className="d-flex align-items-center" style={{ gap: '10px', flex: 1 }}>
                {withAvatar && <span className="hrms-skeleton hrms-skeleton-circle" style={{ width: '38px', height: '38px', flexShrink: 0 }} />}
                <div className="d-flex flex-column" style={{ gap: '6px', flex: 1 }}>
                  <span className="hrms-skeleton" style={{ height: '14px', width: '58%' }} />
                  <span className="hrms-skeleton" style={{ height: '11px', width: '40%' }} />
                </div>
              </div>
              <span className="hrms-skeleton hrms-skeleton-pill" style={{ width: '62px', height: '24px' }} />
            </div>
            <div className="d-flex align-items-center justify-content-between pt-2" style={{ borderTop: '1px solid #F1F5F9' }}>
              <span className="hrms-skeleton" style={{ height: '12px', width: '48%' }} />
              <span className="hrms-skeleton hrms-skeleton-pill" style={{ width: '68px', height: '22px' }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="p-datatable" aria-busy="true" aria-label="Loading table data">
      <div
        className="d-flex align-items-center"
        style={{
          padding: '15px 20px',
          backgroundColor: '#F8FAFC',
          borderBottom: '1px solid var(--border-theme-menu)',
          gap: '20px',
        }}
      >
        {Array.from({ length: columns }).map((_, colIdx) => (
          <div
            key={colIdx}
            style={{ flex: colIdx === 0 ? 1.8 : colIdx === columns - 1 ? 0.9 : 1 }}
          >
            <span className="hrms-skeleton" style={{ height: '11px', width: colIdx === 0 ? '48%' : '62%' }} />
          </div>
        ))}
      </div>

      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className="d-flex align-items-center"
          style={{
            padding: '14px 20px',
            borderBottom: rowIdx === rows - 1 ? 'none' : '1px solid #EEF2F6',
            gap: '20px',
          }}
        >
          {Array.from({ length: columns }).map((_, colIdx) => (
            <div
              key={colIdx}
              style={{ flex: colIdx === 0 ? 1.8 : colIdx === columns - 1 ? 0.9 : 1 }}
            >
              {colIdx === 0 && withAvatar ? (
                <div className="d-flex align-items-center" style={{ gap: '12px' }}>
                  <span className="hrms-skeleton hrms-skeleton-circle" style={{ width: '36px', height: '36px', flexShrink: 0 }} />
                  <div className="d-flex flex-column" style={{ gap: '6px', flex: 1 }}>
                    <span className="hrms-skeleton" style={{ height: '13px', width: '68%' }} />
                    <span className="hrms-skeleton" style={{ height: '11px', width: '50%' }} />
                  </div>
                </div>
              ) : colIdx === columns - 1 ? (
                <div className="d-flex align-items-center" style={{ gap: '6px' }}>
                  <span className="hrms-skeleton" style={{ width: '30px', height: '30px' }} />
                  <span className="hrms-skeleton" style={{ width: '30px', height: '30px' }} />
                </div>
              ) : (
                <span
                  className="hrms-skeleton"
                  style={{
                    height: '13px',
                    width: colIdx % 2 === 0 ? '72%' : '56%',
                  }}
                />
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
