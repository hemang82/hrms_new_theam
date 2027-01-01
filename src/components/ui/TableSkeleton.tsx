'use client';

import React from 'react';

export type SkeletonColumnType =
  | 'index'
  | 'avatar'
  | 'text'
  | 'compact'
  | 'date'
  | 'pill'
  | 'actions';

interface TableSkeletonProps {
  variant?: 'table' | 'cards';
  rows?: number;
  columns?: number;
  schema?: SkeletonColumnType[];
  withAvatar?: boolean;
  actionsCount?: number;
  cardBadge?: boolean;
  cardActionsCount?: number;
}

const COLUMN_META: Record<
  SkeletonColumnType,
  { flex: number; minWidth: string; headerWidth: string }
> = {
  index: { flex: 0.45, minWidth: '56px', headerWidth: '28px' },
  avatar: { flex: 2.1, minWidth: '210px', headerWidth: '72px' },
  text: { flex: 1.25, minWidth: '130px', headerWidth: '68%' },
  compact: { flex: 0.6, minWidth: '64px', headerWidth: '38px' },
  date: { flex: 0.95, minWidth: '112px', headerWidth: '64px' },
  pill: { flex: 0.85, minWidth: '104px', headerWidth: '56px' },
  actions: { flex: 0.95, minWidth: '116px', headerWidth: '58px' },
};

function renderCell(type: SkeletonColumnType, rowIdx: number, colIdx: number, actionsCount: number) {
  switch (type) {
    case 'index':
      return <span className="hrms-skeleton" style={{ height: '13px', width: '24px' }} />;

    case 'avatar':
      return (
        <div className="d-flex align-items-center" style={{ gap: '10px' }}>
          <span
            className="hrms-skeleton hrms-skeleton-circle"
            style={{ width: '34px', height: '34px', flexShrink: 0 }}
          />
          <div className="d-flex flex-column" style={{ gap: '6px', flex: 1, minWidth: 0 }}>
            <span
              className="hrms-skeleton"
              style={{ height: '13px', width: rowIdx % 2 === 0 ? '72%' : '58%' }}
            />
            <span
              className="hrms-skeleton"
              style={{ height: '10px', width: rowIdx % 2 === 0 ? '48%' : '42%' }}
            />
          </div>
        </div>
      );

    case 'compact':
      return (
        <span
          className="hrms-skeleton"
          style={{ height: '13px', width: rowIdx % 2 === 0 ? '36px' : '28px' }}
        />
      );

    case 'date':
      return <span className="hrms-skeleton" style={{ height: '13px', width: '82px' }} />;

    case 'pill':
      return (
        <span
          className="hrms-skeleton hrms-skeleton-pill"
          style={{ height: '24px', width: rowIdx % 2 === 0 ? '78px' : '68px' }}
        />
      );

    case 'actions':
      return (
        <div className="d-inline-flex align-items-center" style={{ gap: '6px' }}>
          {Array.from({ length: actionsCount }).map((_, i) => (
            <span
              key={i}
              className="hrms-skeleton"
              style={{ width: '30px', height: '30px', borderRadius: '8px' }}
            />
          ))}
        </div>
      );

    case 'text':
    default:
      return (
        <span
          className="hrms-skeleton"
          style={{
            height: '13px',
            width: (rowIdx + colIdx) % 3 === 0 ? '76%' : (rowIdx + colIdx) % 2 === 0 ? '62%' : '50%',
          }}
        />
      );
  }
}

export default function TableSkeleton({
  variant = 'table',
  rows = 6,
  columns = 6,
  schema,
  withAvatar = true,
  actionsCount = 2,
  cardBadge = true,
  cardActionsCount = 2,
}: TableSkeletonProps) {
  if (variant === 'cards') {
    return (
      <div className="d-flex flex-column" style={{ gap: '12px' }} aria-busy="true" aria-label="Loading records">
        {Array.from({ length: Math.min(rows, 5) }).map((_, idx) => (
          <div key={idx} className="hrms-card" style={{ padding: '14px', borderRadius: '12px' }}>
            <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
              <div className="d-flex align-items-center" style={{ gap: '10px', flex: 1, minWidth: 0 }}>
                {withAvatar && (
                  <span
                    className="hrms-skeleton hrms-skeleton-circle"
                    style={{ width: '36px', height: '36px', flexShrink: 0 }}
                  />
                )}
                <div className="d-flex flex-column" style={{ gap: '6px', flex: 1, minWidth: 0 }}>
                  <span
                    className="hrms-skeleton"
                    style={{ height: '14px', width: idx % 2 === 0 ? '62%' : '52%' }}
                  />
                  <span
                    className="hrms-skeleton"
                    style={{ height: '11px', width: idx % 2 === 0 ? '42%' : '36%' }}
                  />
                </div>
              </div>
              {cardBadge && (
                <span
                  className="hrms-skeleton hrms-skeleton-pill"
                  style={{ width: '68px', height: '24px', flexShrink: 0 }}
                />
              )}
            </div>
            <div
              className="d-flex align-items-center justify-content-between pt-2"
              style={{ borderTop: '1px solid #F1F5F9', gap: '8px' }}
            >
              <span
                className="hrms-skeleton"
                style={{ height: '12px', width: idx % 2 === 0 ? '46%' : '38%' }}
              />
              <div className="d-inline-flex align-items-center" style={{ gap: '6px' }}>
                {Array.from({ length: cardActionsCount }).map((_, i) => (
                  <span
                    key={i}
                    className="hrms-skeleton"
                    style={{ width: '30px', height: '28px', borderRadius: '7px' }}
                  />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  const resolvedSchema: SkeletonColumnType[] =
    schema && schema.length > 0
      ? schema
      : Array.from({ length: columns }).map((_, idx) => {
          if (idx === 0 && withAvatar) return 'avatar';
          if (idx === columns - 1) return 'actions';
          return 'text';
        });

  const minTableWidth = resolvedSchema.reduce(
    (sum, col) => sum + parseInt(COLUMN_META[col].minWidth, 10),
    0
  );

  return (
    <div className="p-datatable" aria-busy="true" aria-label="Loading table data">
      <div className="table-responsive">
        <div style={{ minWidth: `${minTableWidth}px` }}>
          <div
            className="d-flex align-items-center"
            style={{
              padding: '14px 20px',
              backgroundColor: '#FFFFFF',
              borderBottom: '1px solid var(--border-theme-menu)',
              gap: '16px',
            }}
          >
            {resolvedSchema.map((type, colIdx) => {
              const meta = COLUMN_META[type];
              return (
                <div
                  key={colIdx}
                  style={{ flex: meta.flex, minWidth: meta.minWidth }}
                >
                  <span
                    className="hrms-skeleton"
                    style={{ height: '11px', width: meta.headerWidth }}
                  />
                </div>
              );
            })}
          </div>

          {Array.from({ length: rows }).map((_, rowIdx) => (
            <div
              key={rowIdx}
              className="d-flex align-items-center"
              style={{
                padding: '13px 20px',
                borderBottom: rowIdx === rows - 1 ? 'none' : '1px solid #EEF2F6',
                gap: '16px',
              }}
            >
              {resolvedSchema.map((type, colIdx) => {
                const meta = COLUMN_META[type];
                return (
                  <div
                    key={colIdx}
                    style={{ flex: meta.flex, minWidth: meta.minWidth }}
                  >
                    {renderCell(type, rowIdx, colIdx, actionsCount)}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
