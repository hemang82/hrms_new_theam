import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiUsers, FiChevronDown, FiLogOut, FiExternalLink, FiFolder, FiGrid } from 'react-icons/fi';
import { TfiDashboard } from 'react-icons/tfi';
import { TbBuildingBank } from 'react-icons/tb';
import { GrMoney } from 'react-icons/gr';
import { LuCalendarSync, LuCalendarOff, LuNotebookPen } from 'react-icons/lu';
import { CgList } from 'react-icons/cg';
import { PiSecurityCameraDuotone } from 'react-icons/pi';
import dayjs from 'dayjs';
import { logoutRedirection, openModel, closeModel, formatDateDyjs } from '../../config/commonFunction';
import Constatnt from '../../config/constant';
import BrandLogo from '../../components/ui/BrandLogo';
import { DateFormat, EMPLOYEE_STATUS, ModelName } from '../../config/commonVariable';
import Model from '../../component/Model';
import { LogoutComponent } from '../../legacy_pages/CommonPages/CommonComponent';
import {
    STALE_MS,
    getAssignTaskListThunk,
    getBirthdayAndAnnivarsaryListThunk,
    getCustomerListThunk,
    getEmpLeaveBalanceListThunk,
    getHolidayListThunk,
    getListBankDetailsThunk,
    getListDepartnmentThunk,
    getListTicketThunk,
    getlistLeavesRequestThunk,
    getlistLeavesThunk,
    getProjectListThunk,
    getSalaryListThunk,
    getSaturdayListThunk,
    updateSlidebarToggle,
} from '../../Store/slices/MasterSlice';
import { PATHS } from '../../Router/PATHS';

const Slidebar = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const location = useLocation();

    const path = '/' + location?.pathname?.split('/')?.[1];
    const { customModel, slidebarToggle, lastFetched, loadingByKey } = useSelector((state) => state.masterslice);

    // Silent hover prefetch with 15s cooldown — instant page transitions without API spam
    const prefetchIfStale = (key, thunk, payload = {}) => {
        const last = lastFetched?.[key] || 0;
        if (loadingByKey?.[key] > 0 || Date.now() - last < STALE_MS) return;
        dispatch(thunk(payload));
    };

    const activeReq = { emp_leave_company: EMPLOYEE_STATUS[0]?.key };

    const adminData = useMemo(() => {
        try {
            return JSON.parse(localStorage.getItem(Constatnt.AUTH_KEY) || '{}');
        } catch {
            return {};
        }
    }, []);

    const adminName = adminData?.name || adminData?.firstname || 'Admin User';
    const adminEmail = adminData?.email || 'admin@tracewave.com';
    const adminInitials = adminName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('');

    const [expanded, setExpanded] = useState({
        project: [PATHS.LIST_PROJECT, PATHS.LIST_ASSIGN_TASK, PATHS.LIST_TICKET].includes(path),
        leave: [PATHS.LEAVE_LIST, PATHS.LEAVE_REQUEST_LIST, PATHS.LEAVE_BALANCE_LIST].includes(path),
        others: [PATHS.HOLIDAYS_LIST, PATHS.LIST_BIRTHDAY, PATHS.SATERDAY_LIST].includes(path),
    });

    const toggleMenu = (menuName) => {
        setExpanded((prev) => ({
            ...Object.keys(prev).reduce((acc, key) => {
                acc[key] = false;
                return acc;
            }, {}),
            [menuName]: !prev[menuName],
        }));
    };

    const handleLogout = (is_true) => {
        if (is_true) {
            closeModel(dispatch);
            logoutRedirection();
            navigate('/login');
        }
    };

    const btnClick = () => {
        const body = document.querySelector('body');
        if (body) {
            body.setAttribute('data-sidebartype', slidebarToggle ? 'mini-sidebar' : 'full');
        }
        if (typeof window !== 'undefined' && window.innerWidth <= 991) {
            const leftSideMenu = document.querySelector('.left-sidebar');
            const backdrop = document.querySelector('.hrms-sidebar-backdrop');
            leftSideMenu?.classList.remove('show-sidebar');
            backdrop?.classList.remove('open');
        }
    };

    return (
        <>
            <aside className="left-sidebar hrms-sidebar" style={{ width: '224px' }}>
                <div className="d-flex flex-column h-100">
                    {/* Crisp Vector Wordmark + Original Tracewave Mark */}
                    <div
                        className="brand-logo d-flex align-items-center justify-content-between"
                        style={{ height: '72px', padding: '0 14px', borderBottom: '1px solid #EEF2F6', flexShrink: 0 }}
                    >
                        <Link to="/" className="text-nowrap logo-img d-flex align-items-center text-decoration-none">
                            <BrandLogo size="sm" />
                        </Link>
                        <div
                            className="close-btn d-lg-none d-block sidebartoggler cursor-pointer"
                            id="sidebarCollapse"
                            onClick={() => {
                                btnClick();
                                dispatch(updateSlidebarToggle(!slidebarToggle));
                            }}
                        >
                            <i className="ti ti-x fs-7 text-muted" />
                        </div>
                    </div>

                    {/* Grouped Navigation */}
                    <nav className="sidebar-nav scroll-sidebar flex-grow-1" style={{ padding: '12px 10px', overflowY: 'auto' }} data-simplebar>
                        <ul id="sidebarnav" className="list-unstyled mb-0">
                            <li className="hrms-nav-group-label">Overview</li>
                            <li className={`sidebar-item ${path === '/dashboard' || path === '/' ? 'selected' : ''}`}>
                                <Link to="/dashboard" className={`sidebar-link ${path === '/dashboard' || path === '/' ? 'active' : ''}`}>
                                    <TfiDashboard size={16} />
                                    <span className="hide-menu">Dashboard</span>
                                </Link>
                            </li>

                            <li className="hrms-nav-group-label">People</li>
                            <li className={`sidebar-item ${path === '/user_list' ? 'selected' : ''}`}>
                                <Link
                                    to="/user_list"
                                    className={`sidebar-link ${path === '/user_list' ? 'active' : ''}`}
                                    onMouseEnter={() => prefetchIfStale('customerList', getCustomerListThunk, activeReq)}
                                >
                                    <FiUsers size={16} />
                                    <span className="hide-menu">Employees</span>
                                </Link>
                            </li>

                            <li className="hrms-nav-group-label">Time &amp; Payroll</li>
                            <li className={`sidebar-item ${path === PATHS.ATTENDANCE_LIST ? 'selected' : ''}`}>
                                <Link to={PATHS.ATTENDANCE_LIST} className={`sidebar-link ${path === PATHS.ATTENDANCE_LIST ? 'active' : ''}`}>
                                    <LuCalendarSync size={16} />
                                    <span className="hide-menu">Attendance</span>
                                </Link>
                            </li>
                            <li className={`sidebar-item ${path === PATHS.SALARY_LIST ? 'selected' : ''}`}>
                                <Link
                                    to={PATHS.SALARY_LIST}
                                    className={`sidebar-link ${path === PATHS.SALARY_LIST ? 'active' : ''}`}
                                    onMouseEnter={() =>
                                        prefetchIfStale('salaryList', getSalaryListThunk, {
                                            month: formatDateDyjs(dayjs().subtract(1, 'month'), 'MM') || null,
                                            year: formatDateDyjs(dayjs().subtract(1, 'month'), 'YYYY') || null,
                                            emp_leave_company: '0',
                                        })
                                    }
                                >
                                    <GrMoney size={16} />
                                    <span className="hide-menu">Salary</span>
                                </Link>
                            </li>
                            <li className={`sidebar-item ${[PATHS.LEAVE_LIST, PATHS.ADD_LEAVE, PATHS.LEAVE_REQUEST_LIST, PATHS.LEAVE_BALANCE_LIST].includes(path) ? 'selected' : ''}`}>
                                <div
                                    className="sidebar-link hrms-nav-parent d-flex align-items-center justify-content-between"
                                    role="button"
                                    aria-expanded={expanded.leave ? 'true' : 'false'}
                                    onClick={() => toggleMenu('leave')}
                                >
                                    <span className="d-flex align-items-center" style={{ gap: '10px' }}>
                                        <LuCalendarOff size={16} />
                                        <span className="hide-menu">Leave</span>
                                    </span>
                                    <FiChevronDown size={14} style={{ transform: expanded.leave ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
                                </div>
                                <ul className={`collapse first-level list-unstyled ps-3 ${expanded.leave ? 'show' : ''}`}>
                                    <li className="sidebar-item">
                                        <Link
                                            to={PATHS.LEAVE_LIST}
                                            className={`sidebar-link ${path === PATHS.LEAVE_LIST ? 'active' : ''}`}
                                            onMouseEnter={() => prefetchIfStale('leaveList', getlistLeavesThunk, activeReq)}
                                        >
                                            <span className="hide-menu">Leave List</span>
                                        </Link>
                                    </li>
                                    <li className="sidebar-item">
                                        <Link
                                            to={PATHS.LEAVE_REQUEST_LIST}
                                            className={`sidebar-link ${path === PATHS.LEAVE_REQUEST_LIST ? 'active' : ''}`}
                                            onMouseEnter={() => prefetchIfStale('leaveRequestList', getlistLeavesRequestThunk, { action: 'admin' })}
                                        >
                                            <span className="hide-menu">Comp Off Requests</span>
                                        </Link>
                                    </li>
                                    <li className="sidebar-item">
                                        <Link
                                            to={PATHS.LEAVE_BALANCE_LIST}
                                            className={`sidebar-link ${path === PATHS.LEAVE_BALANCE_LIST ? 'active' : ''}`}
                                            onMouseEnter={() => prefetchIfStale('empLeaveBalanceList', getEmpLeaveBalanceListThunk, activeReq)}
                                        >
                                            <span className="hide-menu">Leave Balance</span>
                                        </Link>
                                    </li>
                                </ul>
                            </li>

                            <li className="hrms-nav-group-label">Workspace</li>
                            <li className={`sidebar-item ${[PATHS.LIST_PROJECT, PATHS.ADD_PROJECT, PATHS.EDIT_PROJECT, PATHS.LIST_ASSIGN_TASK, PATHS.ADD_ASSIGN_TASK, PATHS.EDIT_ASSIGN_TASK, PATHS.LIST_TICKET, PATHS.ADD_TICKET, PATHS.EDIT_TICKET].includes(path) ? 'selected' : ''}`}>
                                <div
                                    className="sidebar-link hrms-nav-parent d-flex align-items-center justify-content-between"
                                    role="button"
                                    aria-expanded={expanded.project ? 'true' : 'false'}
                                    onClick={() => toggleMenu('project')}
                                >
                                    <span className="d-flex align-items-center" style={{ gap: '10px' }}>
                                        <FiFolder size={16} />
                                        <span className="hide-menu">Project</span>
                                    </span>
                                    <FiChevronDown size={14} style={{ transform: expanded.project ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
                                </div>
                                <ul className={`collapse first-level list-unstyled ps-3 ${expanded.project ? 'show' : ''}`}>
                                    <li className="sidebar-item">
                                        <Link
                                            to={PATHS.LIST_PROJECT}
                                            className={`sidebar-link ${path === PATHS.LIST_PROJECT ? 'active' : ''}`}
                                            onMouseEnter={() => prefetchIfStale('projectList', getProjectListThunk, {})}
                                        >
                                            <span className="hide-menu">Project List</span>
                                        </Link>
                                    </li>
                                    <li className="sidebar-item">
                                        <Link
                                            to={PATHS.LIST_ASSIGN_TASK}
                                            className={`sidebar-link ${path === PATHS.LIST_ASSIGN_TASK ? 'active' : ''}`}
                                            onMouseEnter={() => prefetchIfStale('assignTaskList', getAssignTaskListThunk, {})}
                                        >
                                            <span className="hide-menu">Assign Task</span>
                                        </Link>
                                    </li>
                                    <li className="sidebar-item">
                                        <Link
                                            to={PATHS.LIST_TICKET}
                                            className={`sidebar-link ${path === PATHS.LIST_TICKET ? 'active' : ''}`}
                                            onMouseEnter={() => prefetchIfStale('ticketList', getListTicketThunk, {})}
                                        >
                                            <span className="hide-menu">Tickets</span>
                                        </Link>
                                    </li>
                                </ul>
                            </li>
                            <li className={`sidebar-item ${path === PATHS.LIST_DAILY_WORK_UPDATE ? 'selected' : ''}`}>
                                <Link to={PATHS.LIST_DAILY_WORK_UPDATE} className={`sidebar-link ${path === PATHS.LIST_DAILY_WORK_UPDATE ? 'active' : ''}`}>
                                    <LuNotebookPen size={16} />
                                    <span className="hide-menu">Daily Work Update</span>
                                </Link>
                            </li>
                            <li className={`sidebar-item ${path === PATHS.DEPARTNMENT_LIST ? 'selected' : ''}`}>
                                <Link
                                    to={PATHS.DEPARTNMENT_LIST}
                                    className={`sidebar-link ${path === PATHS.DEPARTNMENT_LIST ? 'active' : ''}`}
                                    onMouseEnter={() => prefetchIfStale('departnmentList', getListDepartnmentThunk, {})}
                                >
                                    <CgList size={17} />
                                    <span className="hide-menu">Department</span>
                                </Link>
                            </li>
                            <li className={`sidebar-item ${path === PATHS.BANK_DETAILS_LIST ? 'selected' : ''}`}>
                                <Link
                                    to={PATHS.BANK_DETAILS_LIST}
                                    className={`sidebar-link ${path === PATHS.BANK_DETAILS_LIST ? 'active' : ''}`}
                                    onMouseEnter={() => prefetchIfStale('bankDetailsList', getListBankDetailsThunk, activeReq)}
                                >
                                    <TbBuildingBank size={17} />
                                    <span className="hide-menu">Bank Details</span>
                                </Link>
                            </li>
                            <li className={`sidebar-item ${[PATHS.HOLIDAYS_LIST, PATHS.LIST_BIRTHDAY, PATHS.SATERDAY_LIST].includes(path) ? 'selected' : ''}`}>
                                <div
                                    className="sidebar-link hrms-nav-parent d-flex align-items-center justify-content-between"
                                    role="button"
                                    aria-expanded={expanded.others ? 'true' : 'false'}
                                    onClick={() => toggleMenu('others')}
                                >
                                    <span className="d-flex align-items-center" style={{ gap: '10px' }}>
                                        <FiGrid size={16} />
                                        <span className="hide-menu">Others</span>
                                    </span>
                                    <FiChevronDown size={14} style={{ transform: expanded.others ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
                                </div>
                                <ul className={`collapse first-level list-unstyled ps-3 ${expanded.others ? 'show' : ''}`}>
                                    <li className="sidebar-item">
                                        <Link
                                            to={PATHS.HOLIDAYS_LIST}
                                            className={`sidebar-link ${path === PATHS.HOLIDAYS_LIST ? 'active' : ''}`}
                                            onMouseEnter={() =>
                                                prefetchIfStale('holidayList', getHolidayListThunk, {
                                                    year: formatDateDyjs(dayjs(), DateFormat?.DATE_WEEK_NAME_FORMAT_YEAR),
                                                })
                                            }
                                        >
                                            <span className="hide-menu">Holiday List</span>
                                        </Link>
                                    </li>
                                    <li className="sidebar-item">
                                        <Link
                                            to={PATHS.LIST_BIRTHDAY}
                                            className={`sidebar-link ${path === PATHS.LIST_BIRTHDAY ? 'active' : ''}`}
                                            onMouseEnter={() => prefetchIfStale('birthdayAndAnnivarsary', getBirthdayAndAnnivarsaryListThunk, { action: 'admin' })}
                                        >
                                            <span className="hide-menu">Birthday List</span>
                                        </Link>
                                    </li>
                                    <li className="sidebar-item">
                                        <Link
                                            to={PATHS.SATERDAY_LIST}
                                            className={`sidebar-link ${path === PATHS.SATERDAY_LIST ? 'active' : ''}`}
                                            onMouseEnter={() => prefetchIfStale('saturdayList', getSaturdayListThunk, { year: formatDateDyjs(dayjs(), 'YYYY') })}
                                        >
                                            <span className="hide-menu">Saturday</span>
                                        </Link>
                                    </li>
                                    <li className="sidebar-item">
                                        <a
                                            href="https://hrmsserver.ipotrending.com/letterhead_generator.html"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="sidebar-link d-flex align-items-center justify-content-between"
                                        >
                                            <span className="hide-menu">Letterhead</span>
                                            <FiExternalLink size={12} />
                                        </a>
                                    </li>
                                </ul>
                            </li>
                            <li className={`sidebar-item ${path === PATHS.ADMIN_LOG ? 'selected' : ''}`}>
                                <Link to={PATHS.ADMIN_LOG} className={`sidebar-link ${path === PATHS.ADMIN_LOG ? 'active' : ''}`}>
                                    <PiSecurityCameraDuotone size={17} />
                                    <span className="hide-menu">Admin Logs</span>
                                </Link>
                            </li>
                        </ul>
                    </nav>

                    {/* Full Clickable Admin User Card → Logout */}
                    <div style={{ padding: '10px', borderTop: '1px solid #EEF2F6', flexShrink: 0 }}>
                        <div
                            role="button"
                            tabIndex={0}
                            aria-label="Sign out"
                            title="Click to sign out"
                            onClick={() => openModel(dispatch, ModelName.LOGOUT_MODEL)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    openModel(dispatch, ModelName.LOGOUT_MODEL);
                                }
                            }}
                            className="d-flex align-items-center hrms-sidebar-logout-card"
                            style={{
                                gap: '10px',
                                padding: '10px',
                                borderRadius: '12px',
                                backgroundColor: '#F8FAFC',
                                border: '1px solid #EEF2F6',
                            }}
                        >
                            <div
                                className="d-flex align-items-center justify-content-center rounded-circle"
                                style={{
                                    width: '34px',
                                    height: '34px',
                                    backgroundColor: '#1F7494',
                                    color: '#FFFFFF',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    flexShrink: 0,
                                }}
                            >
                                {adminInitials}
                            </div>
                            <div style={{ minWidth: 0, flex: 1 }}>
                                <div className="text-truncate" style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A', lineHeight: 1.2 }}>
                                    {adminName}
                                </div>
                                <div className="text-truncate" style={{ fontSize: '11.5px', fontWeight: 500, color: '#475569' }}>
                                    {adminEmail}
                                </div>
                            </div>
                            <span
                                style={{
                                    color: '#DC2626',
                                    padding: '4px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                }}
                            >
                                <FiLogOut size={16} />
                            </span>
                        </div>
                    </div>
                </div>
            </aside>

            {customModel.isOpen && customModel?.modalType === ModelName.LOGOUT_MODEL && (
                <Model>
                    <LogoutComponent onConfirm={handleLogout} />
                </Model>
            )}
        </>
    );
};

export default Slidebar;
