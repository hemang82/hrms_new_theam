import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiEdit2, FiArrowLeft } from 'react-icons/fi';
import { CustomerDetails } from '../../utils/api.services';
import { Codes } from '../../config/constant';
import { formatDate } from '../../config/commonFunction';
import { DateFormat } from '../../config/commonVariable';
import { ProfileDetailSkeleton } from '../../components/ui/PageSkeletons';

export default function DetailsCustomer() {
    const location = useLocation();
    const [userDetails, setUserDetails] = useState({});
    const [is_loding, setIs_loading] = useState(false);
    const [activeTab, setActiveTab] = useState('overview');

    const userData = location?.state;

    useEffect(() => {
        if (userData) {
            setIs_loading(true);
            CustomerDetails({ employee_id: userData?.id })
                .then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        setUserDetails(response?.data || {});
                    }
                })
                .finally(() => {
                    setIs_loading(false);
                });
        }
    }, [userData]);

    const name = userDetails?.name || userData?.name || 'Employee';
    const initials = name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('');
    const isIntern = userDetails?.is_intern == '1';
    const isInactive = userDetails?.emp_leave_company == '1';

    const detailItems = [
        { label: 'Employee Id', value: userDetails?.employee_id },
        { label: 'Joining Date', value: formatDate(userDetails?.joining_date, DateFormat?.DATE_FORMAT) },
        { label: 'Name', value: userDetails?.name },
        { label: 'Gender', value: userDetails?.gender == 'M' ? 'Male' : userDetails?.gender == 'F' ? 'Female' : 'Other' },
        { label: 'Employee Type', value: isIntern ? 'Intern' : 'Permanent' },
        { label: 'Email Address', value: userDetails?.email, raw: true },
        { label: 'Mobile Number', value: userDetails?.phone_number ? `+91 ${userDetails.phone_number}` : null },
        { label: 'Date Of Birth', value: formatDate(userDetails?.birth_date, DateFormat?.DATE_FORMAT) },
        { label: 'Password', value: userDetails?.password, raw: true },
        { label: 'Designation', value: userDetails?.designation },
        { label: 'Department', value: userDetails?.dept_name },
        { label: 'Senior Name', value: userDetails?.senior_name },
        { label: 'Created Date', value: formatDate(userDetails?.created_at, DateFormat?.DATE_FORMAT) },
        { label: 'Address', value: userDetails?.location },
        { label: 'Panel Attendance Access', value: userDetails?.is_panel_attendance == 1 ? 'Yes' : 'No' },
        { label: 'Employee Leave Date', value: isInactive ? userDetails?.emp_leave_date : null },
        { label: 'Employee Leave Reason', value: isInactive ? userDetails?.emp_leave_reason : null },
    ].filter((item) => item.value);

    const bankItems = [
        { label: 'Account Name', value: userDetails?.account_holder_name },
        { label: 'Bank Name', value: userDetails?.bank_name },
        { label: 'Account Number', value: userDetails?.account_no },
        { label: 'IFSC Code', value: userDetails?.ifsc_code },
        { label: 'Bank Branch', value: userDetails?.branch },
        { label: 'PAN Card Number', value: userDetails?.pan_card },
    ];

    const tabs = [
        { id: 'overview', label: 'Overview' },
        { id: 'salary', label: 'Salary Increment History' },
        { id: 'bank', label: 'Documents & Bank' },
    ];

    if (is_loding && !userDetails?.id) {
        return <ProfileDetailSkeleton />;
    }

    return (
        <>
            <div className="container-fluid mw-100" style={{ fontFamily: 'var(--font-sans), "Manrope", sans-serif' }}>
                {/* Top Back & Edit Profile Row */}
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                    <Link
                        to="/user_list"
                        className="d-inline-flex align-items-center text-decoration-none"
                        style={{ gap: '6px', fontSize: '13.5px', fontWeight: 600, color: '#334155' }}
                    >
                        <FiArrowLeft size={16} /> Back to Employees
                    </Link>
                    {userData && (
                        <Link
                            to="/user_list/edit_user"
                            state={userData}
                            className="btn btn-primary d-inline-flex align-items-center"
                            style={{ gap: '6px', height: '40px' }}
                        >
                            <FiEdit2 size={14} /> Edit Profile
                        </Link>
                    )}
                </div>

                {/* Exact Figma 08 Hero Profile Card (node 6:536) */}
                <div className="hrms-card mb-3" style={{ padding: '24px' }}>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-4">
                        <div className="d-flex flex-wrap align-items-center" style={{ gap: '18px' }}>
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
                                <div className="d-flex flex-wrap align-items-center" style={{ gap: '10px', marginBottom: '4px' }}>
                                    <h2 style={{ fontSize: '22px', fontWeight: 600, color: '#0F172A', margin: 0, textTransform: 'capitalize' }}>
                                        {name}
                                    </h2>
                                    <span className={`badge status_font ${isInactive ? 'status-danger' : 'status-success'}`}>
                                        <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: isInactive ? '#DC2626' : '#059669' }} />
                                        {isInactive ? 'Inactive' : 'Active'}
                                    </span>
                                    <span className={`badge status_font ${isIntern ? 'status-warning' : 'status-blue'}`}>
                                        {isIntern ? 'Intern' : 'Permanent'}
                                    </span>
                                </div>
                                <div style={{ fontSize: '13.5px', fontWeight: 500, color: '#334155', marginBottom: '3px' }}>
                                    {userDetails?.designation || 'Team Member'} &nbsp;·&nbsp; {userDetails?.dept_name || '-'} &nbsp;·&nbsp; {userDetails?.employee_id || '-'}
                                </div>
                                <div style={{ fontSize: '12.5px', fontWeight: 500, color: '#64748B' }}>
                                    {userDetails?.email || '-'}
                                    {userDetails?.phone_number ? ` · +91 ${userDetails.phone_number}` : ''}
                                    {userDetails?.joining_date ? ` · Joined ${formatDate(userDetails.joining_date, DateFormat?.DATE_FORMAT)}` : ''}
                                </div>
                            </div>
                        </div>

                        {/* Right 3 Crisp Stat Boxes (Figma 6:536) */}
                        <div className="d-flex flex-wrap align-items-center" style={{ gap: '12px' }}>
                            {[
                                { label: 'Current Salary', value: userDetails?.salary_monthly ? `₹${userDetails.salary_monthly}` : 'N/A' },
                                { label: 'Default Tax', value: `₹${userDetails?.professional_tax ?? 0}` },
                                { label: 'Default TDS', value: `₹${userDetails?.tds ?? 0}` },
                            ].map((stat) => (
                                <div
                                    key={stat.label}
                                    style={{
                                        minWidth: '104px',
                                        padding: '12px 16px',
                                        borderRadius: '12px',
                                        backgroundColor: '#F8FAFC',
                                        border: '1px solid #EEF2F6',
                                    }}
                                >
                                    <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B', marginBottom: '2px' }}>
                                        {stat.label}
                                    </div>
                                    <div style={{ fontSize: '16px', fontWeight: 600, color: '#0F172A' }}>
                                        {stat.value}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Underline Tab Bar (Exact Figma 08) */}
                <div
                    className="d-flex flex-wrap align-items-center mb-3"
                    style={{ borderBottom: '1px solid #E2E8F0', gap: '24px', padding: '0 4px' }}
                >
                    {tabs.map((tab) => {
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                style={{
                                    border: 'none',
                                    backgroundColor: 'transparent',
                                    padding: '10px 2px 12px',
                                    fontSize: '13.5px',
                                    fontWeight: active ? 600 : 500,
                                    color: active ? '#1F7494' : '#475569',
                                    borderBottom: active ? '2px solid #1F7494' : '2px solid transparent',
                                    marginBottom: '-1px',
                                    cursor: 'pointer',
                                    transition: 'color 0.15s ease',
                                }}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {/* Tab 1: Overview */}
                {activeTab === 'overview' && (
                    <div className="hrms-card" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#0F172A', marginBottom: '18px' }}>
                            Employee Details
                        </h3>
                        <div className="row g-3">
                            {detailItems.map((item) => (
                                <div key={item.label} className="col-12 col-sm-6 col-lg-4">
                                    <div
                                        style={{
                                            padding: '12px 14px',
                                            borderRadius: '10px',
                                            backgroundColor: '#F8FAFC',
                                            border: '1px solid #EEF2F6',
                                            height: '100%',
                                        }}
                                    >
                                        <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#64748B', marginBottom: '4px' }}>
                                            {item.label}
                                        </div>
                                        <div
                                            className={!item.raw ? 'text-capitalize' : ''}
                                            style={{ fontSize: '14px', fontWeight: 500, color: '#0F172A', wordBreak: 'break-word' }}
                                        >
                                            {item.value || 'N/A'}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Tab 2: Salary Increment History (Exact Figma 08) */}
                {activeTab === 'salary' && (
                    <div className="hrms-card" style={{ overflow: 'hidden' }}>
                        <div
                            className="d-flex flex-wrap align-items-center justify-content-between gap-2"
                            style={{ padding: '18px 24px', borderBottom: '1px solid #EEF2F6' }}
                        >
                            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#0F172A', margin: 0 }}>
                                Salary Increment History
                            </h3>
                            {userData && (
                                <Link
                                    to="/user_list/edit_user"
                                    state={userData}
                                    className="text-decoration-none d-inline-flex align-items-center"
                                    style={{
                                        height: '38px',
                                        padding: '0 16px',
                                        borderRadius: '10px',
                                        backgroundColor: '#EAF4F8',
                                        color: '#1F7494',
                                        fontSize: '13px',
                                        fontWeight: 600,
                                        gap: '6px',
                                    }}
                                >
                                    + Record Increment
                                </Link>
                            )}
                        </div>
                        <div className="table-responsive">
                            <table className="table mb-0 align-middle">
                                <thead>
                                    <tr>
                                        <th style={{ padding: '12px 24px' }}>Effective Date</th>
                                        <th style={{ padding: '12px 16px' }}>Old Salary</th>
                                        <th style={{ padding: '12px 16px' }}>Increment</th>
                                        <th style={{ padding: '12px 16px' }}>New Salary</th>
                                        <th style={{ padding: '12px 24px' }}>Percentage</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {userDetails?.salary_history?.length > 0 ? (
                                        userDetails.salary_history.map((history, index) => {
                                            const oldVal = Number(history?.old_salary || 0);
                                            const incVal = Number(history?.increment_amount || 0);
                                            const pct = oldVal > 0 ? ((incVal / oldVal) * 100).toFixed(1) : null;
                                            return (
                                                <tr key={index}>
                                                    <td style={{ padding: '14px 24px', fontWeight: 600, color: '#0F172A' }}>
                                                        {formatDate(history?.increment_date, DateFormat?.DATE_FORMAT) || 'N/A'}
                                                    </td>
                                                    <td style={{ padding: '14px 16px' }}>₹{history?.old_salary || '0'}</td>
                                                    <td style={{ padding: '14px 16px' }}>
                                                        <span style={{ fontWeight: 600, color: incVal > 0 ? '#059669' : incVal < 0 ? '#DC2626' : '#334155' }}>
                                                            {incVal > 0 ? '+' : ''}₹{history?.increment_amount || '0'}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '14px 16px', fontWeight: 600, color: '#0F172A' }}>
                                                        ₹{history?.new_salary || '0'}
                                                    </td>
                                                    <td style={{ padding: '14px 24px' }}>
                                                        {pct !== null ? (
                                                            <span className={`badge status_font ${incVal >= 0 ? 'status-success' : 'status-danger'}`}>
                                                                {incVal > 0 ? '+' : ''}{pct}%
                                                            </span>
                                                        ) : (
                                                            '-'
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    ) : userDetails?.increment_date ? (
                                        <tr>
                                            <td style={{ padding: '14px 24px', fontWeight: 600 }}>
                                                {formatDate(userDetails.increment_date, DateFormat?.DATE_FORMAT) || 'N/A'}
                                            </td>
                                            <td style={{ padding: '14px 16px' }}>-</td>
                                            <td style={{ padding: '14px 16px' }}>-</td>
                                            <td style={{ padding: '14px 16px', fontWeight: 600 }}>₹{userDetails?.salary_monthly || 'N/A'}</td>
                                            <td style={{ padding: '14px 24px' }}>-</td>
                                        </tr>
                                    ) : (
                                        <tr>
                                            <td colSpan="5" className="text-center text-muted" style={{ padding: '28px' }}>
                                                No salary increment history recorded yet.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Tab 3: Documents & Bank */}
                {activeTab === 'bank' && (
                    <div className="hrms-card" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#0F172A', marginBottom: '18px' }}>
                            Bank Details
                        </h3>
                        {userDetails?.account_no ? (
                            <div className="row g-3">
                                {bankItems.map((item) => (
                                    <div key={item.label} className="col-12 col-sm-6 col-lg-4">
                                        <div
                                            style={{
                                                padding: '12px 14px',
                                                borderRadius: '10px',
                                                backgroundColor: '#F8FAFC',
                                                border: '1px solid #EEF2F6',
                                                height: '100%',
                                            }}
                                        >
                                            <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#64748B', marginBottom: '4px' }}>
                                                {item.label}
                                            </div>
                                            <div style={{ fontSize: '14px', fontWeight: 500, color: '#0F172A' }}>
                                                {item.value || 'N/A'}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center text-muted" style={{ padding: '28px', fontSize: '13.5px' }}>
                                No bank details added for this employee yet.
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
