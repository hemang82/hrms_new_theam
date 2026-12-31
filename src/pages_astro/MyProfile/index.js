import React, { useMemo } from 'react';
import { FiMail, FiPhone, FiShield, FiUser } from 'react-icons/fi';
import Constatnt from '../../config/constant';
import ChangePassword from './ChangePassword';

const MyProfile = () => {
    const profileData = useMemo(() => {
        try {
            return JSON.parse(localStorage.getItem(Constatnt.AUTH_KEY) || '{}');
        } catch {
            return {};
        }
    }, []);

    const fullName =
        profileData?.name ||
        [profileData?.firstname, profileData?.lastname].filter(Boolean).join(' ') ||
        'Admin User';
    const email = profileData?.email || 'admin@tracewave.com';
    const phone = profileData?.mobile_number || '-';
    const roleLabel = profileData?.role === '1' || profileData?.role === 1 ? 'Super Admin' : 'Administrator';

    const initials = fullName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('');

    const infoFields = [
        { label: 'Full Name', value: fullName, icon: FiUser },
        { label: 'Email Address', value: email, icon: FiMail },
        { label: 'Phone Number', value: phone, icon: FiPhone },
        { label: 'Role / Designation', value: roleLabel, icon: FiShield },
    ];

    return (
        <div
            className="container-fluid mw-100"
            style={{
                padding: '24px',
                backgroundColor: '#F6F8FA',
                minHeight: 'calc(100vh - 72px)',
                fontFamily: 'var(--font-sans), "Manrope", sans-serif',
            }}
        >
            {/* Profile Hero Card (Figma 05) */}
            <div
                className="hrms-card d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4"
                style={{ padding: '24px' }}
            >
                <div className="d-flex align-items-center" style={{ gap: '18px' }}>
                    <div
                        className="d-flex align-items-center justify-content-center rounded-circle"
                        style={{
                            width: '72px',
                            height: '72px',
                            backgroundColor: '#1F7494',
                            color: '#FFFFFF',
                            fontSize: '26px',
                            fontWeight: 600,
                            flexShrink: 0,
                        }}
                    >
                        {initials}
                    </div>
                    <div>
                        <h2
                            style={{
                                fontSize: '22px',
                                fontWeight: 600,
                                color: '#0F172A',
                                letterSpacing: '-0.02em',
                                margin: 0,
                                marginBottom: '4px',
                            }}
                        >
                            {fullName}
                        </h2>
                        <p style={{ fontSize: '13.5px', fontWeight: 500, color: '#475569', margin: 0, marginBottom: '8px' }}>
                            {email} &nbsp;·&nbsp; {roleLabel}
                        </p>
                        <span
                            className="d-inline-flex align-items-center"
                            style={{
                                gap: '6px',
                                padding: '4px 10px',
                                borderRadius: '999px',
                                backgroundColor: '#ECFDF5',
                                color: '#059669',
                                fontSize: '12px',
                                fontWeight: 600,
                            }}
                        >
                            <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: '#059669' }} />
                            Active Account
                        </span>
                    </div>
                </div>
            </div>

            {/* 2-Column Settings Grid (Figma 05) */}
            <div className="row g-3">
                <div className="col-12 col-lg-6">
                    <div className="hrms-card h-100" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#0F172A', marginBottom: '20px' }}>
                            Account Information
                        </h3>
                        <div className="d-flex flex-column" style={{ gap: '16px' }}>
                            {infoFields.map(({ label, value, icon: Icon }) => (
                                <div key={label}>
                                    <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
                                        {label}
                                    </div>
                                    <div
                                        className="d-flex align-items-center"
                                        style={{
                                            height: '44px',
                                            borderRadius: '10px',
                                            border: '1px solid #E2E8F0',
                                            backgroundColor: '#F8FAFC',
                                            padding: '0 14px',
                                            gap: '10px',
                                            fontSize: '14px',
                                            fontWeight: 500,
                                            color: '#0F172A',
                                        }}
                                    >
                                        <Icon size={16} color="#64748B" />
                                        <span className="text-truncate">{value}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="col-12 col-lg-6">
                    <div className="hrms-card h-100" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#0F172A', marginBottom: '20px' }}>
                            Security &amp; Password
                        </h3>
                        <ChangePassword />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MyProfile;
