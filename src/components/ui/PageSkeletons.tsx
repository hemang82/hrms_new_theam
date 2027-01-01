'use client';

import React from 'react';

interface CardGridSkeletonProps {
  variant: 'holiday' | 'birthday' | 'saturday';
  count?: number;
}

export function CardGridSkeleton({ variant, count }: CardGridSkeletonProps) {
  if (variant === 'birthday') {
    const total = count ?? 8;
    return (
      <div className="row g-3" aria-busy="true" aria-label="Loading birthdays">
        {Array.from({ length: total }).map((_, idx) => (
          <div key={idx} className="col-12 col-sm-6 col-md-4 col-lg-3 d-flex">
            <div
              className="hrms-card w-100 d-flex flex-column align-items-center text-center"
              style={{ padding: '20px 16px', borderRadius: '14px', border: '1px solid #EEF2F6' }}
            >
              <span
                className="hrms-skeleton hrms-skeleton-circle mb-3"
                style={{ width: '56px', height: '56px' }}
              />
              <span className="hrms-skeleton mb-2" style={{ width: '68%', height: '14px' }} />
              <span className="hrms-skeleton mb-3" style={{ width: '48%', height: '11px' }} />
              <span
                className="hrms-skeleton hrms-skeleton-pill"
                style={{ width: '92px', height: '24px' }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'saturday') {
    const total = count ?? 4;
    return (
      <div className="saturday_month_view_section hrms-saturday-grid" aria-busy="true" aria-label="Loading saturday schedule">
        {Array.from({ length: total }).map((_, idx) => (
          <div
            key={idx}
            className="hrms-card"
            style={{ padding: '18px 20px', borderRadius: '14px', border: '1px solid #EEF2F6' }}
          >
            <div className="d-flex align-items-center justify-content-between mb-3">
              <span className="hrms-skeleton" style={{ width: '120px', height: '16px' }} />
              <span className="hrms-skeleton hrms-skeleton-pill" style={{ width: '68px', height: '22px' }} />
            </div>
            {Array.from({ length: 4 }).map((__, rIdx) => (
              <div
                key={rIdx}
                className="d-flex align-items-center justify-content-between py-2"
                style={{ borderTop: rIdx > 0 ? '1px solid #F1F5F9' : 'none', gap: '10px' }}
              >
                <span className="hrms-skeleton" style={{ width: '88px', height: '13px' }} />
                <span className="hrms-skeleton" style={{ width: '36px', height: '12px' }} />
                <span className="hrms-skeleton hrms-skeleton-pill" style={{ width: '62px', height: '22px' }} />
                <span className="hrms-skeleton hrms-skeleton-pill" style={{ width: '38px', height: '20px' }} />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  // Holiday grid (col-12 col-md-6 col-lg-4)
  const total = count ?? 6;
  return (
    <div className="row g-3" aria-busy="true" aria-label="Loading holidays">
      {Array.from({ length: total }).map((_, idx) => (
        <div key={idx} className="col-12 col-md-6 col-lg-4">
          <div
            className="hrms-card h-100"
            style={{ padding: '18px 20px', borderRadius: '14px', border: '1px solid #EEF2F6' }}
          >
            <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
              <span className="hrms-skeleton" style={{ width: '62%', height: '16px' }} />
              <div className="d-inline-flex" style={{ gap: '6px' }}>
                <span className="hrms-skeleton" style={{ width: '28px', height: '28px', borderRadius: '8px' }} />
                <span className="hrms-skeleton" style={{ width: '28px', height: '28px', borderRadius: '8px' }} />
              </div>
            </div>
            <div className="d-flex align-items-center" style={{ gap: '8px' }}>
              <span className="hrms-skeleton hrms-skeleton-circle" style={{ width: '16px', height: '16px' }} />
              <span className="hrms-skeleton" style={{ width: '112px', height: '13px' }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfileDetailSkeleton() {
  return (
    <div className="container-fluid mw-100" aria-busy="true" aria-label="Loading employee profile">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <span className="hrms-skeleton" style={{ width: '138px', height: '20px' }} />
        <span className="hrms-skeleton" style={{ width: '120px', height: '40px', borderRadius: '10px' }} />
      </div>

      {/* Hero Profile Card */}
      <div className="hrms-card mb-3" style={{ padding: '20px 24px' }}>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-4">
          <div className="d-flex flex-wrap align-items-center" style={{ gap: '16px' }}>
            <span className="hrms-skeleton hrms-skeleton-circle" style={{ width: '72px', height: '72px', flexShrink: 0 }} />
            <div className="d-flex flex-column" style={{ gap: '8px' }}>
              <div className="d-flex align-items-center" style={{ gap: '8px' }}>
                <span className="hrms-skeleton" style={{ width: '160px', height: '22px' }} />
                <span className="hrms-skeleton hrms-skeleton-pill" style={{ width: '62px', height: '22px' }} />
              </div>
              <span className="hrms-skeleton" style={{ width: '210px', height: '13px' }} />
              <span className="hrms-skeleton" style={{ width: '180px', height: '12px' }} />
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center" style={{ gap: '10px' }}>
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                style={{
                  minWidth: '104px',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #EEF2F6',
                }}
              >
                <span className="hrms-skeleton d-block mb-2" style={{ width: '66px', height: '10px' }} />
                <span className="hrms-skeleton d-block" style={{ width: '58px', height: '18px' }} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="d-flex flex-wrap mb-3" style={{ gap: '10px' }}>
        <span className="hrms-skeleton" style={{ width: '104px', height: '38px', borderRadius: '10px' }} />
        <span className="hrms-skeleton" style={{ width: '176px', height: '38px', borderRadius: '10px' }} />
        <span className="hrms-skeleton" style={{ width: '148px', height: '38px', borderRadius: '10px' }} />
      </div>

      {/* Overview 2-col Grid */}
      <div className="hrms-card" style={{ padding: '20px 24px' }}>
        <span className="hrms-skeleton d-block mb-3" style={{ width: '160px', height: '16px' }} />
        <div className="row g-3">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="col-12 col-md-6">
              <div style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid #EEF2F6' }}>
                <span className="hrms-skeleton d-block mb-2" style={{ width: '92px', height: '11px' }} />
                <span className="hrms-skeleton d-block" style={{ width: idx % 2 === 0 ? '62%' : '48%', height: '14px' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
