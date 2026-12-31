import React, { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { FiHome, FiUsers, FiCalendar, FiMenu } from 'react-icons/fi';
import { BiRupee } from 'react-icons/bi';
import { useDispatch, useSelector } from 'react-redux';
import Slidebar from '../Slidebar';
import Header from '../Header';
import Constatnt from '../../config/constant';
import { updatePageScroll } from '../../Store/slices/MasterSlice';
import { PATHS } from '../../Router/PATHS';

export const DashboardLayout = ({ children }) => {
    const dispatch = useDispatch();
    const scrolltoTopRef = useRef();

    const pageScroll = useSelector((state) => state.masterslice.pageScroll);

    const islogin = localStorage.getItem(Constatnt.LOGIN_KEY);
    const token = localStorage.getItem(Constatnt.ACCESS_TOKEN_KEY);
    const auth = localStorage.getItem(Constatnt.AUTH_KEY);

    const navigate = useNavigate();
    const location = useLocation();
    const basePath = '/' + (location?.pathname?.split('/')?.[1] || '');

    useEffect(() => {
        if (!islogin || !token || !auth) {
            navigate('/login');
        }
    }, [islogin, token, auth, navigate]);

    useEffect(() => {
        if (scrolltoTopRef.current) {
            scrolltoTopRef.current.scrollIntoView({ behavior: 'smooth' });
            dispatch(updatePageScroll(false));
        }
    }, [location?.pathname, pageScroll, dispatch]);

    // Auto-close mobile drawer on route change
    useEffect(() => {
        if (typeof window !== 'undefined' && window.innerWidth <= 991) {
            const leftSideMenu = document.querySelector('.left-sidebar');
            const backdrop = document.querySelector('.hrms-sidebar-backdrop');
            leftSideMenu?.classList.remove('show-sidebar');
            backdrop?.classList.remove('open');
        }
    }, [location?.pathname]);

    const openMobileSidebar = () => {
        const leftSideMenu = document.querySelector('.left-sidebar');
        const backdrop = document.querySelector('.hrms-sidebar-backdrop');
        leftSideMenu?.classList.add('show-sidebar');
        backdrop?.classList.add('open');
    };

    const closeMobileSidebar = () => {
        const leftSideMenu = document.querySelector('.left-sidebar');
        const backdrop = document.querySelector('.hrms-sidebar-backdrop');
        leftSideMenu?.classList.remove('show-sidebar');
        backdrop?.classList.remove('open');
    };

    return (
        <main className="main-content">
            <Slidebar />
            <div className="hrms-sidebar-backdrop" onClick={closeMobileSidebar} />

            <div ref={scrolltoTopRef}>
                <div className="body-wrapper">
                    <header className="header-dashboard">
                        <Header />
                    </header>

                    {children}
                    <Outlet />
                </div>
            </div>

            {/* Figma 04m — Sticky 70px Mobile Bottom Navigation (< 768px) */}
            <nav className="hrms-mobile-bottom-nav" aria-label="Mobile navigation">
                <Link to="/dashboard" className={basePath === '/' || basePath === '/dashboard' ? 'active' : ''}>
                    <FiHome size={19} />
                    <span>Home</span>
                </Link>
                <Link to={PATHS.EMPLOYEE_LIST} className={basePath === PATHS.EMPLOYEE_LIST ? 'active' : ''}>
                    <FiUsers size={19} />
                    <span>Staff</span>
                </Link>
                <Link to={PATHS.ATTENDANCE_LIST} className={basePath === PATHS.ATTENDANCE_LIST ? 'active' : ''}>
                    <FiCalendar size={19} />
                    <span>Attend.</span>
                </Link>
                <Link to={PATHS.SALARY_LIST} className={basePath === PATHS.SALARY_LIST ? 'active' : ''}>
                    <BiRupee size={21} />
                    <span>Payroll</span>
                </Link>
                <button type="button" onClick={openMobileSidebar}>
                    <FiMenu size={19} />
                    <span>More</span>
                </button>
            </nav>
        </main>
    );
};

export default DashboardLayout;
