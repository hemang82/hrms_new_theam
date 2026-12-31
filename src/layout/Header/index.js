import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiMenu, FiSearch } from 'react-icons/fi';
import dayjs from 'dayjs';
import { useDispatch, useSelector } from 'react-redux';
import { logoutRedirection, closeModel, formatDateDyjs } from '../../config/commonFunction';
import Constatnt from '../../config/constant';
import Model from '../../component/Model';
import { LogoutComponent } from '../../legacy_pages/CommonPages/CommonComponent';
import { DateFormat, EMPLOYEE_STATUS, ModelName } from '../../config/commonVariable';
import { PATHS } from '../../Router/PATHS';
import {
    getBirthdayAndAnnivarsaryListThunk,
    getCustomerListThunk,
    getHolidayListThunk,
    getListDepartnmentThunk,
    getlistLeavesRequestThunk,
    getSalaryListThunk,
    markBootDone,
    setBootLoading,
    updatePageScroll,
    updateSlidebarToggle,
} from '../../Store/slices/MasterSlice';

const PAGE_META = {
    '/': { title: 'Dashboard Overview', subtitle: 'Overview of people, attendance & payroll' },
    '/dashboard': { title: 'Dashboard Overview', subtitle: 'Overview of people, attendance & payroll' },
    '/my_profile': { title: 'My Profile', subtitle: 'Manage your account details and security settings' },
    '/change_password': { title: 'Change Password', subtitle: 'Update your administrator password securely' },
    [PATHS.EMPLOYEE_LIST]: { title: 'Employees', subtitle: 'Manage team records, roles, Tax & TDS' },
    '/user_list/add_user': { title: 'Add Employee', subtitle: 'Create a new employee profile' },
    '/user_list/edit_user': { title: 'Edit Employee', subtitle: 'Update employee details & salary' },
    '/user_list/user_details': { title: 'Employee Profile', subtitle: 'View profile and increment history' },
    [PATHS.ATTENDANCE_LIST]: { title: 'Attendance', subtitle: 'Daily check-ins, hours & settlements' },
    [PATHS.SALARY_LIST]: { title: 'Salary & Payroll', subtitle: 'Monthly payroll, Tax, TDS & slips' },
    [PATHS.LEAVE_LIST]: { title: 'Leave List', subtitle: 'Track employee leave entries' },
    [PATHS.ADD_LEAVE]: { title: 'Add Leave', subtitle: 'Submit or record an employee leave entry' },
    [PATHS.LEAVE_REQUEST_LIST]: { title: 'Comp Off Requests', subtitle: 'Review and approve leave requests' },
    [PATHS.LEAVE_BALANCE_LIST]: { title: 'Leave Balance', subtitle: 'Employee leave balances overview' },
    [PATHS.ADD_ATTENDANCE]: { title: 'Add Attendance', subtitle: 'Log employee check-in and check-out details' },
    [PATHS.EDIT_ATTENDANCE]: { title: 'Edit Attendance', subtitle: 'Adjust employee attendance record' },
    [PATHS.ADD_PROJECT]: { title: 'Add Project', subtitle: 'Create a new project' },
    [PATHS.EDIT_PROJECT]: { title: 'Edit Project', subtitle: 'Update project details' },
    [PATHS.ADD_ASSIGN_TASK]: { title: 'Add Task', subtitle: 'Assign a task to an employee' },
    [PATHS.EDIT_ASSIGN_TASK]: { title: 'Edit Task', subtitle: 'Update assigned task details' },
    [PATHS.ADD_TICKET]: { title: 'Add Ticket', subtitle: 'Create a new project ticket' },
    [PATHS.EDIT_TICKET]: { title: 'Edit Ticket', subtitle: 'Update project ticket details' },
    '/contact_us_list/contact_details': { title: 'Contact Details', subtitle: 'View inquiry message details' },
    [PATHS.HOLIDAYS_LIST]: { title: 'Holiday List', subtitle: 'Company holidays & annual calendar' },
    [PATHS.LIST_BIRTHDAY]: { title: 'Birthday List', subtitle: 'Upcoming birthdays & anniversaries' },
    [PATHS.SATERDAY_LIST]: { title: 'Saturday Schedule', subtitle: 'Working and off Saturdays' },
    [PATHS.BANK_DETAILS_LIST]: { title: 'Bank Details', subtitle: 'Employee banking records' },
    [PATHS.DEPARTNMENT_LIST]: { title: 'Departments', subtitle: 'Manage company departments' },
    [PATHS.LIST_PROJECT]: { title: 'Projects', subtitle: 'Manage active projects & teams' },
    [PATHS.LIST_ASSIGN_TASK]: { title: 'Assign Tasks', subtitle: 'Track assigned employee tasks' },
    [PATHS.LIST_TICKET]: { title: 'Tickets', subtitle: 'Monitor internal project tickets' },
    [PATHS.LIST_DAILY_WORK_UPDATE]: { title: 'Daily Work Updates', subtitle: 'Daily status updates from team' },
    [PATHS.ADMIN_LOG]: { title: 'Admin Logs', subtitle: 'System audit & activity history' },
};

const QUICK_ROUTES = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Employees', path: PATHS.EMPLOYEE_LIST },
    { label: 'Attendance', path: PATHS.ATTENDANCE_LIST },
    { label: 'Salary', path: PATHS.SALARY_LIST },
    { label: 'Departments', path: PATHS.DEPARTNMENT_LIST },
    { label: 'Bank Details', path: PATHS.BANK_DETAILS_LIST },
    { label: 'Leave List', path: PATHS.LEAVE_LIST },
    { label: 'Comp Off Requests', path: PATHS.LEAVE_REQUEST_LIST },
    { label: 'Holidays', path: PATHS.HOLIDAYS_LIST },
    { label: 'Projects', path: PATHS.LIST_PROJECT },
    { label: 'Admin Logs', path: PATHS.ADMIN_LOG },
];

const Header = () => {
    const { customModel, slidebarToggle, bootDone } = useSelector((state) => state.masterslice);
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useDispatch();

    const [logoutModel, setLogoutModel] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);

    const userData = useMemo(() => {
        try {
            return JSON.parse(localStorage.getItem(Constatnt.AUTH_KEY) || '{}');
        } catch {
            return {};
        }
    }, []);

    const initials = useMemo(() => {
        const name = userData?.name || userData?.firstname || 'Admin';
        return name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0].toUpperCase())
            .join('');
    }, [userData]);

    const currentMeta = useMemo(() => {
        const p = location.pathname;
        if (PAGE_META[p]) return PAGE_META[p];
        const base = '/' + (p.split('/')[1] || '');
        if (PAGE_META[base]) return PAGE_META[base];
        return { title: 'Dashboard Overview', subtitle: `${dayjs().format('dddd, DD/MM/YYYY')} · Tracewave` };
    }, [location.pathname]);

    const filteredRoutes = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return [];
        return QUICK_ROUTES.filter((r) => r.label.toLowerCase().includes(q));
    }, [searchQuery]);

    const handleLogout = (is_true) => {
        if (is_true) {
            closeModel(dispatch);
            logoutRedirection();
            navigate('/');
        }
    };

    // First-time essential boot only (6 APIs instead of 13); other modules load smartly on hover/open
    useEffect(() => {
        if (bootDone) return;
        let cancelled = false;
        const request = { emp_leave_company: EMPLOYEE_STATUS[0]?.key };
        dispatch(setBootLoading(true));
        Promise.allSettled([
            dispatch(getCustomerListThunk(request)),
            dispatch(getListDepartnmentThunk({})),
            dispatch(getlistLeavesRequestThunk({ action: 'admin' })),
            dispatch(getBirthdayAndAnnivarsaryListThunk({ action: 'admin' })),
            dispatch(getHolidayListThunk({ year: formatDateDyjs(dayjs(), DateFormat?.DATE_WEEK_NAME_FORMAT_YEAR) })),
            dispatch(
                getSalaryListThunk({
                    month: formatDateDyjs(dayjs().subtract(1, 'month'), 'MM') || null,
                    year: formatDateDyjs(dayjs().subtract(1, 'month'), 'YYYY') || null,
                    emp_leave_company: '0',
                })
            ),
        ]).finally(() => {
            if (!cancelled) {
                dispatch(markBootDone());
            }
        });
        return () => {
            cancelled = true;
        };
    }, [dispatch, bootDone]);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    useEffect(() => {
        dispatch(updatePageScroll(false));
    }, [location?.pathname, dispatch]);

    const handleToggleSidebar = () => {
        const nextToggle = !slidebarToggle;
        dispatch(updateSlidebarToggle(nextToggle));
        const body = document.querySelector('body');
        if (body) {
            body.setAttribute('data-sidebartype', nextToggle ? 'mini-sidebar' : 'full');
        }
        if (typeof window !== 'undefined' && window.innerWidth <= 991) {
            const leftSideMenu = document.querySelector('.left-sidebar');
            const backdrop = document.querySelector('.hrms-sidebar-backdrop');
            if (leftSideMenu) {
                const isOpen = leftSideMenu.classList.toggle('show-sidebar');
                if (backdrop) {
                    backdrop.classList.toggle('open', isOpen);
                }
            }
        }
    };

    return (
        <>
            <div className="hrms-header">
                {/* Left: Mobile toggle + Page Title */}
                <div className="d-flex align-items-center" style={{ gap: '12px', minWidth: 0 }}>
                    <button
                        type="button"
                        onClick={handleToggleSidebar}
                        className="d-lg-none d-inline-flex align-items-center justify-content-center"
                        aria-label="Toggle menu"
                        style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '10px',
                            border: '1px solid #E2E8F0',
                            backgroundColor: '#FFFFFF',
                            color: '#334155',
                            flexShrink: 0,
                            cursor: 'pointer',
                        }}
                    >
                        <FiMenu size={18} />
                    </button>
                    <div style={{ minWidth: 0 }}>
                        <h1
                            className="text-truncate"
                            style={{
                                fontSize: '20px',
                                fontWeight: 700,
                                color: '#0F172A',
                                letterSpacing: '-0.025em',
                                margin: 0,
                                lineHeight: 1.25,
                            }}
                        >
                            {currentMeta.title}
                        </h1>
                        <p
                            className="d-none d-md-block text-truncate"
                            style={{
                                fontSize: '12.5px',
                                fontWeight: 500,
                                color: '#475569',
                                margin: 0,
                                marginTop: '2px',
                            }}
                        >
                            {currentMeta.subtitle}
                        </p>
                    </div>
                </div>

                {/* Right: Search + Bell + Quick Add + Profile */}
                <div className="d-flex align-items-center" style={{ gap: '10px', flexShrink: 0 }}>
                    <div className="d-none d-xl-block position-relative" style={{ width: '220px' }}>
                        <div
                            className="d-flex align-items-center"
                            style={{
                                height: '40px',
                                borderRadius: '10px',
                                border: '1px solid #E2E8F0',
                                backgroundColor: '#F8FAFC',
                                padding: '0 12px',
                                gap: '8px',
                            }}
                        >
                            <FiSearch size={15} color="#64748B" style={{ flexShrink: 0 }} />
                            <input
                                type="text"
                                value={searchQuery}
                                onFocus={() => setSearchOpen(true)}
                                onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search pages..."
                                style={{
                                    border: 'none',
                                    outline: 'none',
                                    backgroundColor: 'transparent',
                                    width: '100%',
                                    fontSize: '13px',
                                    fontWeight: 500,
                                    color: '#0F172A',
                                }}
                            />
                        </div>
                        {searchOpen && filteredRoutes.length > 0 && (
                            <div
                                style={{
                                    position: 'absolute',
                                    top: '46px',
                                    left: 0,
                                    right: 0,
                                    backgroundColor: '#FFFFFF',
                                    border: '1px solid #E2E8F0',
                                    borderRadius: '12px',
                                    boxShadow: '0 10px 24px rgba(15, 23, 42, 0.08)',
                                    padding: '6px',
                                    zIndex: 100,
                                }}
                            >
                                {filteredRoutes.map((item) => (
                                    <button
                                        key={item.path}
                                        type="button"
                                        onMouseDown={() => {
                                            navigate(item.path);
                                            setSearchQuery('');
                                            setSearchOpen(false);
                                        }}
                                        style={{
                                            width: '100%',
                                            textAlign: 'left',
                                            border: 'none',
                                            backgroundColor: 'transparent',
                                            padding: '8px 10px',
                                            borderRadius: '8px',
                                            fontSize: '13px',
                                            fontWeight: 500,
                                            color: '#0F172A',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <Link
                        to="/my_profile"
                        aria-label="My Profile"
                        className="d-inline-flex align-items-center justify-content-center text-decoration-none rounded-circle"
                        style={{
                            width: '38px',
                            height: '38px',
                            backgroundColor: '#1F7494',
                            color: '#FFFFFF',
                            fontSize: '12.5px',
                            fontWeight: 600,
                        }}
                    >
                        {initials}
                    </Link>
                </div>
            </div>

            <div
                className={`modal custom-modal modal-sm ${logoutModel ? 'fade show ' : 'd-none'}`}
                id="al-danger-alert"
                tabIndex={-1}
                aria-labelledby="vertical-center-modal"
                aria-hidden="true"
            >
                <div className="modal-dialog modal-sm">
                    <div className="modal-content modal-filled bg-light-danger">
                        <div className="modal-body p-4">
                            <div className="text-center text-danger">
                                <i className="ti ti-logout fs-9" />
                                <h3 className="mt-4 mb-4">Are you sure logout ?</h3>
                                <button type="button" className="btn btn-info m-2 align-items-center" onClick={() => handleLogout(true)}>
                                    Yes logout!
                                </button>
                                <button type="button" className="btn btn-light my-2 border shadow-sm" onClick={() => setLogoutModel(false)}>
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            {logoutModel && <div className="modal-backdrop fade show" />}

            {customModel.isOpen && customModel?.modalType === ModelName.LOGOUT_MODEL && (
                <Model>
                    <LogoutComponent onConfirm={handleLogout} />
                </Model>
            )}
        </>
    );
};

export default Header;
