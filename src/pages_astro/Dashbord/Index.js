import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CountUp from 'react-countup';
import { useDispatch, useSelector } from 'react-redux';
import dayjs from 'dayjs';
import { FiUsers, FiUserCheck, FiUserX, FiCalendar, FiArrowRight, FiGift } from 'react-icons/fi';
import { BiRupee } from 'react-icons/bi';
import * as API from '../../utils/api.services';
import { Codes } from '../../config/constant';
import { DateFormat, EMPLOYEE_STATUS } from '../../config/commonVariable';
import { STALE_MS, getlistLeavesThunk } from '../../Store/slices/MasterSlice';
import TableSkeleton from '../../components/ui/TableSkeleton';
import { PATHS } from '../../Router/PATHS';

const Index = () => {
    const dispatch = useDispatch();
    const [dashboard, setDashboard] = useState({});
    const [loading, setLoading] = useState(true);

    const {
        birthdayAndAnnivarsary,
        holidayList,
        leaveList,
        salaryList,
        lastFetched,
        loadingByKey,
    } = useSelector((state) => state.masterslice || {});
    const isLeaveLoading = (loadingByKey?.leaveList || 0) > 0;

    const birthdayList = Array.isArray(birthdayAndAnnivarsary?.data) ? birthdayAndAnnivarsary.data : [];
    const holidays = Array.isArray(holidayList?.data) ? holidayList.data : [];
    const leaves = Array.isArray(leaveList?.data) ? leaveList.data : [];
    const salaryData = Array.isArray(salaryList?.data) ? salaryList.data : [];

    useEffect(() => {
        let active = true;
        const fetchDashboardData = async () => {
            try {
                const res = await API.DashboardCount({});
                if (active && res?.code == Codes.SUCCESS) {
                    setDashboard(res?.data || {});
                }
            } catch (error) {
                console.error('Error fetching dashboard data:', error);
            } finally {
                if (active) setLoading(false);
            }
        };
        fetchDashboardData();
        const lastLeave = lastFetched?.leaveList || 0;
        if (leaves.length === 0 || Date.now() - lastLeave > STALE_MS) {
            dispatch(getlistLeavesThunk({ emp_leave_company: EMPLOYEE_STATUS[0]?.key }));
        }
        return () => {
            active = false;
        };
    }, []);

    const totalEmp = Number(dashboard?.total_employee_count || 0);
    const presentCount = Number(dashboard?.present_count || 0);
    const absentCount = Number(dashboard?.absent_count || 0);
    const attendanceRate = totalEmp > 0 ? Math.round((presentCount / totalEmp) * 100) : 0;

    const totalPayroll = useMemo(() => {
        return salaryData.reduce((sum, row) => {
            const val = Number(row?.payable_salary ?? row?.totalSalary ?? 0);
            return sum + (Number.isFinite(val) ? val : 0);
        }, 0);
    }, [salaryData]);

    const upcomingHolidays = useMemo(() => {
        return holidays
            .filter((h) => h?.date && !dayjs(h.date).isBefore(dayjs(), 'day'))
            .slice(0, 3);
    }, [holidays]);

    const recentLeaves = useMemo(() => {
        return leaves.slice(0, 5);
    }, [leaves]);

    const formatSafeDate = (val, fmt = DateFormat?.DATE_FORMAT || 'DD/MM/YYYY') => {
        if (!val) return null;
        const parsed = dayjs(val);
        return parsed.isValid() ? parsed.format(fmt) : null;
    };

    const getLeaveStatusMeta = (item) => {
        const isCancel = String(item?.user_status) === '3';
        const isApproved = !isCancel && String(item?.status) === '1';
        const isRejected = !isCancel && String(item?.status) === '2';
        if (isCancel) return { label: 'Cancelled', cls: 'status-danger', dot: '#DC2626' };
        if (isApproved) return { label: 'Approved', cls: 'status-success', dot: '#059669' };
        if (isRejected) return { label: 'Rejected', cls: 'status-danger', dot: '#DC2626' };
        return { label: 'Pending', cls: 'status-warning', dot: '#D97706' };
    };

    const getLeaveDateRange = (item) => {
        const start = formatSafeDate(item?.start_date || item?.date);
        const end = formatSafeDate(item?.end_date);
        if (start && end && start !== end) return `${start} – ${end}`;
        return start || end || formatSafeDate(item?.created_at) || '—';
    };

    const kpiCards = [
        {
            title: 'Total Employees',
            value: totalEmp,
            subtitle: 'Active workforce',
            icon: FiUsers,
            accent: '#1F7494',
            soft: '#EAF4F8',
            link: PATHS.EMPLOYEE_LIST,
            isCurrency: false,
        },
        {
            title: 'Present Today',
            value: presentCount,
            subtitle: `${attendanceRate}% attendance rate`,
            icon: FiUserCheck,
            accent: '#059669',
            soft: '#ECFDF5',
            link: PATHS.ATTENDANCE_LIST,
            isCurrency: false,
        },
        {
            title: 'Absent / On Leave',
            value: absentCount,
            subtitle: 'Today summary',
            icon: FiUserX,
            accent: '#D97706',
            soft: '#FFFBEB',
            link: PATHS.ATTENDANCE_LIST,
            isCurrency: false,
        },
        {
            title: 'Monthly Payroll',
            value: totalPayroll,
            subtitle: dayjs().subtract(1, 'month').format('MMM YYYY'),
            icon: BiRupee,
            accent: '#134E65',
            soft: '#EAF4F8',
            link: PATHS.SALARY_LIST,
            isCurrency: true,
        },
    ];

    const getInitials = (name = 'U') =>
        String(name)
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0].toUpperCase())
            .join('');

    return (
        <div
            className="container-fluid mw-100 p-3 p-md-4"
            style={{
                backgroundColor: '#F6F8FA',
                minHeight: 'calc(100vh - 72px)',
                fontFamily: 'var(--font-sans), "Manrope", sans-serif',
            }}
        >
            {/* KPI Row (4-col desktop, 2-col tablet, 1-col mobile) */}
            <div className="row g-3 mb-4">
                {kpiCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <div className="col-6 col-xl-3" key={card.title}>
                            <Link to={card.link} className="text-decoration-none d-block h-100">
                                <div
                                    className="hrms-card h-100"
                                    style={{
                                        padding: '20px',
                                        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                                    }}
                                >
                                    <div className="d-flex align-items-center justify-content-between mb-3">
                                        <div
                                            className="d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '40px',
                                                height: '40px',
                                                borderRadius: '10px',
                                                backgroundColor: card.soft,
                                                color: card.accent,
                                            }}
                                        >
                                            <Icon size={19} />
                                        </div>
                                        <FiArrowRight size={15} color="#94A3B8" />
                                    </div>
                                    <div
                                        style={{
                                            fontSize: '28px',
                                            fontWeight: 600,
                                            color: '#0F172A',
                                            letterSpacing: '-0.02em',
                                            lineHeight: 1.15,
                                            marginBottom: '4px',
                                        }}
                                    >
                                        {loading && !card.isCurrency ? (
                                            <span className="hrms-skeleton" style={{ width: '58px', height: '28px', borderRadius: '8px', verticalAlign: 'middle' }} />
                                        ) : card.isCurrency ? (
                                            <>
                                                ₹<CountUp start={0} end={card.value} duration={1.4} separator="," />
                                            </>
                                        ) : (
                                            <CountUp start={0} end={card.value} duration={1.2} separator="," />
                                        )}
                                    </div>
                                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#334155' }}>
                                        {card.title}
                                    </div>
                                    <div style={{ fontSize: '12px', fontWeight: 500, color: '#64748B', marginTop: '2px' }}>
                                        {card.subtitle}
                                    </div>
                                </div>
                            </Link>
                        </div>
                    );
                })}
            </div>

            {/* Analytics Grid */}
            <div className="row g-3 mb-4">
                {/* Attendance Overview Card */}
                <div className="col-12 col-lg-8">
                    <div className="hrms-card h-100" style={{ padding: '24px' }}>
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
                            <div>
                                <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#0F172A', margin: 0 }}>
                                    Today Attendance Breakdown
                                </h2>
                                <p style={{ fontSize: '12.5px', fontWeight: 500, color: '#475569', margin: 0, marginTop: '2px' }}>
                                    Live snapshot for {dayjs().format('dddd, DD MMM YYYY')}
                                </p>
                            </div>
                            <Link
                                to={PATHS.ATTENDANCE_LIST}
                                className="text-decoration-none d-inline-flex align-items-center"
                                style={{ fontSize: '13px', fontWeight: 600, color: '#1F7494', gap: '4px' }}
                            >
                                View Attendance <FiArrowRight size={14} />
                            </Link>
                        </div>

                        <div className="d-flex flex-column" style={{ gap: '20px' }}>
                            {[
                                { label: 'Present Today', count: presentCount, pct: totalEmp > 0 ? Math.round((presentCount / totalEmp) * 100) : 0, color: '#1F7494' },
                                { label: 'Absent / On Leave', count: absentCount, pct: totalEmp > 0 ? Math.round((absentCount / totalEmp) * 100) : 0, color: '#D97706' },
                                { label: 'Total Workforce', count: totalEmp, pct: totalEmp > 0 ? 100 : 0, color: '#134E65' },
                            ].map((row) => (
                                <div key={row.label}>
                                    <div className="d-flex align-items-center justify-content-between mb-2">
                                        <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#334155' }}>
                                            {row.label}
                                        </span>
                                        <span style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A' }}>
                                            {row.count} ({row.pct}%)
                                        </span>
                                    </div>
                                    <div
                                        style={{
                                            height: '10px',
                                            borderRadius: '999px',
                                            backgroundColor: '#F1F5F9',
                                            overflow: 'hidden',
                                        }}
                                    >
                                        <div
                                            style={{
                                                width: `${row.pct}%`,
                                                height: '100%',
                                                borderRadius: '999px',
                                                backgroundColor: row.color,
                                                transition: 'width 0.5s ease',
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div
                            className="row g-3 mt-3 pt-3"
                            style={{ borderTop: '1px solid #EEF2F6' }}
                        >
                            <div className="col-6 col-sm-4">
                                <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
                                    Attendance Rate
                                </div>
                                <div style={{ fontSize: '22px', fontWeight: 600, color: '#1F7494' }}>
                                    {attendanceRate}%
                                </div>
                            </div>
                            <div className="col-6 col-sm-4">
                                <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
                                    Upcoming Holidays
                                </div>
                                <div style={{ fontSize: '22px', fontWeight: 600, color: '#0F172A' }}>
                                    {upcomingHolidays.length}
                                </div>
                            </div>
                            <div className="col-12 col-sm-4">
                                <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
                                    Leave Requests
                                </div>
                                <div style={{ fontSize: '22px', fontWeight: 600, color: '#0F172A' }}>
                                    {leaves.length}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Side Column: Upcoming Holidays + Birthdays */}
                <div className="col-12 col-lg-4 d-flex flex-column" style={{ gap: '16px' }}>
                    <div className="hrms-card" style={{ padding: '20px' }}>
                        <div className="d-flex align-items-center justify-content-between mb-3">
                            <h2 style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A', margin: 0 }}>
                                Upcoming Holidays
                            </h2>
                            <Link
                                to={PATHS.HOLIDAYS_LIST}
                                className="text-decoration-none d-inline-flex align-items-center"
                                style={{ fontSize: '12.5px', fontWeight: 600, color: '#1F7494', gap: '4px', whiteSpace: 'nowrap' }}
                            >
                                <span>View all</span>
                                <FiArrowRight size={13} aria-hidden="true" />
                            </Link>
                        </div>
                        {upcomingHolidays.length > 0 ? (
                            <div className="d-flex flex-column" style={{ gap: '12px' }}>
                                {upcomingHolidays.map((h, i) => (
                                    <div key={h?.id || i} className="d-flex align-items-center" style={{ gap: '12px' }}>
                                        <div
                                            className="d-flex flex-column align-items-center justify-content-center"
                                            style={{
                                                width: '44px',
                                                height: '44px',
                                                borderRadius: '10px',
                                                backgroundColor: '#EAF4F8',
                                                color: '#1F7494',
                                                flexShrink: 0,
                                                lineHeight: 1.1,
                                            }}
                                        >
                                            <span style={{ fontSize: '15px', fontWeight: 600 }}>
                                                {dayjs(h.date).format('DD')}
                                            </span>
                                            <span style={{ fontSize: '10px', fontWeight: 600, textTransform: 'uppercase' }}>
                                                {dayjs(h.date).format('MMM')}
                                            </span>
                                        </div>
                                        <div style={{ minWidth: 0 }}>
                                            <div className="text-truncate" style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>
                                                {h?.festival_name || h?.name || 'Holiday'}
                                            </div>
                                            <div style={{ fontSize: '12px', fontWeight: 500, color: '#475569' }}>
                                                {dayjs(h.date).format('dddd')} · Company Off
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="d-flex align-items-center" style={{ gap: '8px', color: '#64748B', fontSize: '13px' }}>
                                <FiCalendar size={15} /> No upcoming holidays scheduled.
                            </div>
                        )}
                    </div>

                    <div className="hrms-card" style={{ padding: '20px' }}>
                        <div className="d-flex align-items-center justify-content-between mb-3">
                            <h2 style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A', margin: 0 }}>
                                Birthdays &amp; Anniversaries
                            </h2>
                            <Link
                                to={PATHS.LIST_BIRTHDAY}
                                className="text-decoration-none d-inline-flex align-items-center"
                                style={{ fontSize: '12.5px', fontWeight: 600, color: '#1F7494', gap: '4px', whiteSpace: 'nowrap' }}
                            >
                                <span>View all</span>
                                <FiArrowRight size={13} aria-hidden="true" />
                            </Link>
                        </div>
                        {birthdayList.length > 0 ? (
                            <div className="d-flex flex-column" style={{ gap: '12px' }}>
                                {birthdayList.slice(0, 3).map((b, i) => {
                                    const celebDate = formatSafeDate(
                                        b?.date || b?.birth_date || b?.anniversary_date || b?.dob,
                                        'DD MMM'
                                    );
                                    return (
                                        <div key={b?.id || i} className="d-flex align-items-center" style={{ gap: '12px' }}>
                                            <div
                                                className="d-flex align-items-center justify-content-center"
                                                style={{
                                                    width: '36px',
                                                    height: '36px',
                                                    borderRadius: '10px',
                                                    backgroundColor: '#EAF4F8',
                                                    color: '#1F7494',
                                                    fontSize: '12px',
                                                    fontWeight: 600,
                                                    flexShrink: 0,
                                                }}
                                            >
                                                {getInitials(b?.name)}
                                            </div>
                                            <div style={{ minWidth: 0, flex: 1 }}>
                                                <div className="text-truncate" style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>
                                                    {b?.name}
                                                </div>
                                                <div style={{ fontSize: '12px', fontWeight: 500, color: '#475569' }}>
                                                    {b?.type === 'Anniversary' ? 'Work Anniversary' : 'Birthday'}
                                                </div>
                                            </div>
                                            {celebDate && (
                                                <span
                                                    style={{
                                                        fontSize: '11.5px',
                                                        fontWeight: 600,
                                                        color: '#1F7494',
                                                        backgroundColor: '#EAF4F8',
                                                        padding: '4px 8px',
                                                        borderRadius: '6px',
                                                        whiteSpace: 'nowrap',
                                                    }}
                                                >
                                                    {celebDate}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="d-flex align-items-center" style={{ gap: '8px', color: '#64748B', fontSize: '13px' }}>
                                <FiGift size={15} /> No celebrations this week.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Recent Leave Requests (Regular Leaves only) */}
            <div className="hrms-card" style={{ overflow: 'hidden' }}>
                <div
                    className="d-flex flex-wrap align-items-center justify-content-between gap-2"
                    style={{ padding: '16px 20px', borderBottom: '1px solid #EEF2F6' }}
                >
                    <h2 style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A', margin: 0 }}>
                        Recent Leave Requests ({leaves.length})
                    </h2>
                    <Link
                        to={PATHS.LEAVE_LIST}
                        className="text-decoration-none d-inline-flex align-items-center"
                        style={{ fontSize: '13px', fontWeight: 600, color: '#1F7494', gap: '4px', whiteSpace: 'nowrap' }}
                    >
                        <span>Review all leaves</span>
                        <FiArrowRight size={14} aria-hidden="true" />
                    </Link>
                </div>

                {isLeaveLoading && recentLeaves.length === 0 ? (
                    <>
                        <div className="d-md-none" style={{ padding: '14px' }}>
                            <TableSkeleton variant="cards" rows={3} withAvatar cardBadge cardActionsCount={1} />
                        </div>
                        <div className="d-none d-md-block">
                            <TableSkeleton
                                variant="table"
                                rows={4}
                                schema={['avatar', 'text', 'date', 'compact', 'pill', 'actions']}
                                actionsCount={1}
                            />
                        </div>
                    </>
                ) : recentLeaves.length > 0 ? (
                    <>
                        {/* Mobile Cards (< 768px) */}
                        <div className="d-md-none d-flex flex-column" style={{ gap: '10px', padding: '14px' }}>
                            {recentLeaves.map((item, idx) => {
                                const empName = item?.name || item?.emp_name || 'Employee';
                                const statusMeta = getLeaveStatusMeta(item);
                                const dateRange = getLeaveDateRange(item);
                                return (
                                    <div
                                        key={item?.leave_id || item?.id || idx}
                                        style={{
                                            padding: '12px 14px',
                                            borderRadius: '12px',
                                            border: '1px solid #EEF2F6',
                                            backgroundColor: '#FFFFFF',
                                        }}
                                    >
                                        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                                            <div className="d-flex align-items-center" style={{ gap: '10px', minWidth: 0 }}>
                                                <span
                                                    className="d-inline-flex align-items-center justify-content-center rounded-circle"
                                                    style={{
                                                        width: '34px',
                                                        height: '34px',
                                                        backgroundColor: '#EAF4F8',
                                                        color: '#1F7494',
                                                        fontSize: '11.5px',
                                                        fontWeight: 600,
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    {getInitials(empName)}
                                                </span>
                                                <div style={{ minWidth: 0 }}>
                                                    <div
                                                        className="text-truncate"
                                                        style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}
                                                    >
                                                        {empName}
                                                    </div>
                                                    <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B', whiteSpace: 'nowrap' }}>
                                                        {dateRange}
                                                    </div>
                                                </div>
                                            </div>
                                            <span className={`badge status_font ${statusMeta.cls}`} style={{ flexShrink: 0 }}>
                                                <span
                                                    style={{
                                                        width: '6px',
                                                        height: '6px',
                                                        borderRadius: '999px',
                                                        backgroundColor: statusMeta.dot,
                                                        display: 'inline-block',
                                                    }}
                                                />
                                                {statusMeta.label}
                                            </span>
                                        </div>
                                        <div
                                            className="d-flex align-items-center justify-content-between pt-2"
                                            style={{ borderTop: '1px solid #F1F5F9', fontSize: '12px', color: '#475569' }}
                                        >
                                            <span className="text-truncate" style={{ textTransform: 'capitalize', paddingRight: '8px' }}>
                                                {item?.leave_type || 'Leave'}
                                                {item?.days ? ` · ${item.days} day` : ''}
                                            </span>
                                            <Link
                                                to={PATHS.LEAVE_LIST}
                                                className="text-decoration-none d-inline-flex align-items-center"
                                                style={{ fontSize: '12.5px', fontWeight: 600, color: '#1F7494', gap: '4px', whiteSpace: 'nowrap', flexShrink: 0 }}
                                            >
                                                <span>Review</span>
                                                <FiArrowRight size={13} aria-hidden="true" />
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Desktop / Tablet Responsive Table (>= 768px) */}
                        <div className="d-none d-md-block table-responsive">
                            <table className="table mb-0 align-middle hrms-responsive-table" style={{ fontSize: '13.5px' }}>
                                <thead style={{ backgroundColor: '#F8FAFC' }}>
                                    <tr>
                                        <th style={{ padding: '12px 22px', fontSize: '11.5px', fontWeight: 600, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Employee</th>
                                        <th style={{ padding: '12px 16px', fontSize: '11.5px', fontWeight: 600, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Leave Type</th>
                                        <th style={{ padding: '12px 16px', fontSize: '11.5px', fontWeight: 600, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Dates</th>
                                        <th style={{ padding: '12px 16px', fontSize: '11.5px', fontWeight: 600, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Days</th>
                                        <th style={{ padding: '12px 16px', fontSize: '11.5px', fontWeight: 600, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Status</th>
                                        <th className="text-end" style={{ padding: '12px 22px', fontSize: '11.5px', fontWeight: 600, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentLeaves.map((item, idx) => {
                                        const empName = item?.name || item?.emp_name || 'Employee';
                                        const statusMeta = getLeaveStatusMeta(item);
                                        const dateRange = getLeaveDateRange(item);
                                        return (
                                            <tr key={item?.leave_id || item?.id || idx}>
                                                <td style={{ padding: '14px 22px', whiteSpace: 'nowrap' }}>
                                                    <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                                                        <span
                                                            className="d-inline-flex align-items-center justify-content-center rounded-circle"
                                                            style={{
                                                                width: '32px',
                                                                height: '32px',
                                                                backgroundColor: '#EAF4F8',
                                                                color: '#1F7494',
                                                                fontSize: '11.5px',
                                                                fontWeight: 600,
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            {getInitials(empName)}
                                                        </span>
                                                        <span style={{ fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>
                                                            {empName}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '14px 16px', color: '#334155', fontWeight: 500, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
                                                    {item?.leave_type || '—'}
                                                </td>
                                                <td style={{ padding: '14px 16px', color: '#334155', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                                    {dateRange}
                                                </td>
                                                <td style={{ padding: '14px 16px', color: '#0F172A', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                                    {item?.days || '—'}
                                                </td>
                                                <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                                                    <span className={`badge status_font ${statusMeta.cls}`}>
                                                        <span
                                                            style={{
                                                                width: '6px',
                                                                height: '6px',
                                                                borderRadius: '999px',
                                                                backgroundColor: statusMeta.dot,
                                                                display: 'inline-block',
                                                            }}
                                                        />
                                                        {statusMeta.label}
                                                    </span>
                                                </td>
                                                <td className="text-end" style={{ padding: '14px 22px', whiteSpace: 'nowrap' }}>
                                                    <Link
                                                        to={PATHS.LEAVE_LIST}
                                                        className="text-decoration-none d-inline-flex align-items-center justify-content-end"
                                                        style={{ fontSize: '13px', fontWeight: 600, color: '#1F7494', gap: '4px', whiteSpace: 'nowrap' }}
                                                    >
                                                        <span>Review</span>
                                                        <FiArrowRight size={13} aria-hidden="true" />
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </>
                ) : (
                    <div style={{ padding: '28px 22px', textAlign: 'center', fontSize: '13.5px', color: '#64748B', fontWeight: 500 }}>
                        No recent leave requests right now.
                    </div>
                )}
            </div>
        </div>
    );
};

export default Index;
