import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import React, { lazy, Suspense, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Constatnt from '../config/constant';
import { PATHS } from './PATHS.js';

import TopProgressBar from '../components/ui/TopProgressBar';
import TableSkeleton from '../components/ui/TableSkeleton';
import { CardGridRouteSkeleton, DashboardSkeleton, FormPageSkeleton, ProfileDetailSkeleton } from '../components/ui/PageSkeletons';
import Login from "../legacy_pages/auth/Login";
import DashboardLayout from "../layout/DashbordLayout";

const CHUNK_RELOAD_KEY = 'hrms_chunk_reload_at';

function isChunkLoadError(err) {
    const msg = String(err?.message || err || '');
    return (
        err?.name === 'ChunkLoadError' ||
        /Loading chunk [\w-]+ failed/i.test(msg) ||
        /Failed to fetch dynamically imported module/i.test(msg) ||
        /Importing a module script failed/i.test(msg)
    );
}

function lazyWithRetry(factory) {
    return lazy(() =>
        factory().catch((err) => {
            if (typeof window !== 'undefined' && isChunkLoadError(err)) {
                const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
                if (Date.now() - last > 10000) {
                    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
                    window.location.reload();
                    return new Promise(() => {});
                }
            }
            throw err;
        })
    );
}

function ListRouteFallback({ schema, actionsCount = 2, withAvatar = true, cardBadge = true, cardActionsCount = 2 }) {
    return (
        <div className="container-fluid mw-100" aria-busy="true" aria-label="Loading page">
            <div className="hrms-card mb-3" style={{ padding: '14px 16px', borderRadius: '14px' }}>
                <div className="d-flex align-items-center justify-content-between gap-2">
                    <span className="hrms-skeleton" style={{ width: '100%', maxWidth: '280px', height: '40px', borderRadius: '10px' }} />
                    <span className="hrms-skeleton d-none d-md-inline-block" style={{ width: '132px', height: '40px', borderRadius: '10px' }} />
                    <span className="hrms-skeleton d-md-none" style={{ width: '44px', height: '40px', borderRadius: '10px', flexShrink: 0 }} />
                </div>
            </div>
            <div className="d-md-none">
                <TableSkeleton variant="cards" rows={4} withAvatar={withAvatar} cardBadge={cardBadge} cardActionsCount={cardActionsCount} />
            </div>
            <div className="d-none d-md-block">
                <TableSkeleton variant="table" rows={6} schema={schema} actionsCount={actionsCount} />
            </div>
        </div>
    );
}

export const Loadable = (Component, fallback = <FormPageSkeleton />) => (props) => {
    return (
        <Suspense fallback={fallback}>
            <Component {...props} />
        </Suspense>
    );
};

const PageNotFound = Loadable(lazyWithRetry(() => import("./PageNotFound")));
const MyProfile = Loadable(lazyWithRetry(() => import("../pages_astro/MyProfile/index.js")), <FormPageSkeleton />);
const ChangePassword = Loadable(lazyWithRetry(() => import("../pages_astro/MyProfile/ChangePassword.js")), <FormPageSkeleton />);

const Dashboard = Loadable(lazyWithRetry(() => import("../pages_astro/Dashbord/Index.js")), <DashboardSkeleton />);

const MangeCustomer = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageCustomer/index.js")),
    <ListRouteFallback schema={['avatar', 'text', 'text', 'date', 'pill', 'pill', 'actions']} actionsCount={3} withAvatar cardBadge cardActionsCount={3} />
);
const AddCustomer = Loadable(lazyWithRetry(() => import("../pages_astro/ManageCustomer/AddCustomer.js")), <FormPageSkeleton />);
const ViewCustomerDetials = Loadable(lazyWithRetry(() => import("../pages_astro/ManageCustomer/ViewCustomer.js")), <ProfileDetailSkeleton />);

const ContactUs = Loadable(lazyWithRetry(() => import("../pages_astro/ContectUs")), <ListRouteFallback schema={['index', 'text', 'text', 'date', 'actions']} withAvatar={false} />);
const ManageFaq = Loadable(lazyWithRetry(() => import("../pages_astro/ManageFaq")), <FormPageSkeleton />);
const ContectUsDetails = Loadable(lazyWithRetry(() => import("../pages_astro/ContectUs/ContectDetials.js")), <FormPageSkeleton />);
const ManageLeaveRequest = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageLeave/ManageLeaveRequest/index.js")),
    <ListRouteFallback schema={['avatar', 'date', 'compact', 'text', 'pill', 'actions']} actionsCount={3} withAvatar cardBadge cardActionsCount={3} />
);

const ApplicationContent = Loadable(lazyWithRetry(() => import("../pages_astro/ApplicationContent")), <FormPageSkeleton />);

const HOLIDAYS = Loadable(lazyWithRetry(() => import("../pages_astro/Holidays/index.js")), <CardGridRouteSkeleton variant="holiday" count={6} />);
const ManageLeave = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageLeave/index.js")),
    <ListRouteFallback schema={['avatar', 'text', 'date', 'compact', 'date', 'pill', 'actions']} actionsCount={3} withAvatar cardBadge cardActionsCount={3} />
);

const ManageLeaveBalance = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageLeaveBalance/index.js")),
    <ListRouteFallback schema={['index', 'avatar', 'compact', 'compact', 'compact']} withAvatar cardBadge cardActionsCount={0} />
);

const AddLeave = Loadable(lazyWithRetry(() => import("../pages_astro/ManageLeave/AddLeave.js")), <FormPageSkeleton />);

const ManageAttendance = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageAttendance/index.js")),
    <ListRouteFallback schema={['avatar', 'date', 'compact', 'compact', 'compact', 'compact', 'compact', 'pill', 'pill', 'actions']} actionsCount={2} withAvatar cardBadge cardActionsCount={1} />
);
const AddAttendance = Loadable(lazyWithRetry(() => import("../pages_astro/ManageAttendance/AddAttendance.js")), <FormPageSkeleton />);

const ManageSalary = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageSalary/index.js")),
    <ListRouteFallback schema={['avatar', 'compact', 'compact', 'compact', 'compact', 'compact', 'compact', 'compact', 'compact', 'compact', 'text', 'compact', 'text', 'compact', 'compact', 'text', 'actions']} actionsCount={2} withAvatar cardBadge cardActionsCount={2} />
);

const ManageBankDetails = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageBankDetails/index.js")),
    <ListRouteFallback schema={['avatar', 'text', 'text', 'text', 'text', 'text', 'text', 'actions']} actionsCount={2} withAvatar cardBadge={false} cardActionsCount={2} />
);
const ManageDepartnment = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageDepartnment/index.js")),
    <ListRouteFallback schema={['index', 'text', 'compact', 'pill', 'actions']} actionsCount={2} withAvatar={false} cardBadge cardActionsCount={2} />
);

const ManageSaturday = Loadable(lazyWithRetry(() => import("../pages_astro/ManageSaturday/index.js")), <CardGridRouteSkeleton variant="saturday" count={4} />);

const ManageWorkUpdate = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageWorkUpdate/index.js")),
    <ListRouteFallback schema={['index', 'text', 'date', 'text', 'actions']} actionsCount={2} withAvatar={false} cardBadge={false} cardActionsCount={2} />
);

const ManageBirthday = Loadable(lazyWithRetry(() => import("../pages_astro/ManageBirthday/index.js")), <CardGridRouteSkeleton variant="birthday" count={8} />);

const ManageProject = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageProject/index.js")),
    <ListRouteFallback schema={['index', 'text', 'date', 'pill', 'actions']} actionsCount={2} withAvatar={false} cardBadge cardActionsCount={2} />
);
const AddProject = Loadable(lazyWithRetry(() => import("../pages_astro/ManageProject/AddProject.js")), <FormPageSkeleton />);

const AssignTaskList = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageProject/AssignTaskList.js")),
    <ListRouteFallback schema={['index', 'text', 'text', 'date', 'date', 'pill', 'pill', 'actions']} actionsCount={3} withAvatar={false} cardBadge cardActionsCount={3} />
);
const AddAssignTask = Loadable(lazyWithRetry(() => import("../pages_astro/ManageProject/AddAssignTask.js")), <FormPageSkeleton />);

const TicketList = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageProject/TicketList.js")),
    <ListRouteFallback schema={['index', 'text', 'text', 'date', 'text', 'pill', 'actions']} actionsCount={3} withAvatar={false} cardBadge cardActionsCount={3} />
);
const AddTicket = Loadable(lazyWithRetry(() => import("../pages_astro/ManageProject/AddTicket.js")), <FormPageSkeleton />);

const ManageAdminLogs = Loadable(
    lazyWithRetry(() => import("../pages_astro/ManageAdminLogs/index.js")),
    <ListRouteFallback schema={['index', 'text', 'date', 'text', 'text']} withAvatar={false} cardBadge={false} cardActionsCount={0} />
);

// const ManageSubAdmin = Loadable(lazyWithRetry(() => import("../pages/ManageSubAdmin/index.js")));

const Router = () => {
    
    const navigate = useNavigate();
    const location = useLocation();

    const { isLoading, bootLoading, bgLoadingCount } = useSelector((state) => state.masterslice);
    const isAnyLoading = isLoading || bootLoading || bgLoadingCount > 0;
    let islogin = localStorage.getItem(Constatnt.LOGIN_KEY);
    const token = localStorage.getItem(Constatnt.ACCESS_TOKEN_KEY);

    useEffect(() => {
        if (!islogin) {
            navigate('/');
        } else if (islogin && (location?.pathname == '/dashboard' || location?.pathname == '/')) {
            navigate('/');
        }
    }, [islogin, token]);

    if (!islogin) {
        return (
            <>
                <TopProgressBar active={isAnyLoading} />
                <Routes>
                    <Route path="/" element={<Login />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="*" element={<PageNotFound />} />

                </Routes>
            </>)
    } else {
        return (
            <>
                <TopProgressBar active={isAnyLoading} />

                <Routes>
                    <Route element={<DashboardLayout />}>

                        <Route path="/" element={<Dashboard />} />
                        <Route path="/dashboard" element={<Dashboard />} />

                        {/* <Route path="/astrologer_list/request_astrologer" element={<RequestAstrologer />} /> */}

                        <Route path="/user_list" element={<MangeCustomer />} />
                        <Route path="/user_list/add_user" element={<AddCustomer />} />
                        <Route path="/user_list/edit_user" element={<AddCustomer />} />
                        <Route path="/user_list/user_details" element={<ViewCustomerDetials />} />

                        <Route path={PATHS.HOLIDAYS_LIST} element={<HOLIDAYS />} />
                        <Route path={PATHS.LEAVE_LIST} element={<ManageLeave />} />
                        <Route path={PATHS.ADD_LEAVE} element={<AddLeave />} />

                        <Route path={PATHS.LEAVE_REQUEST_LIST} element={<ManageLeaveRequest />} />

                        <Route path={PATHS.LEAVE_BALANCE_LIST} element={<ManageLeaveBalance />} />

                        <Route path={PATHS.ATTENDANCE_LIST} element={<ManageAttendance />} />
                        <Route path={PATHS.ADD_ATTENDANCE} element={<AddAttendance />} />
                        <Route path={PATHS.EDIT_ATTENDANCE} element={<AddAttendance />} />

                        <Route path={PATHS.SALARY_LIST} element={<ManageSalary />} />
                        <Route path={PATHS.BANK_DETAILS_LIST} element={<ManageBankDetails />} />

                        <Route path={PATHS.DEPARTNMENT_LIST} element={<ManageDepartnment />} />

                        <Route path={PATHS.SATERDAY_LIST} element={<ManageSaturday />} />

                        <Route path={PATHS.LIST_DAILY_WORK_UPDATE} element={<ManageWorkUpdate />} />

                        <Route path={PATHS.LIST_BIRTHDAY} element={<ManageBirthday />} />

                        <Route path={PATHS.LIST_PROJECT} element={<ManageProject />} />
                        <Route path={PATHS.ADD_PROJECT} element={<AddProject />} />
                        <Route path={PATHS.EDIT_PROJECT} element={<AddProject />} />

                        <Route path={PATHS.LIST_ASSIGN_TASK} element={<AssignTaskList />} />
                        <Route path={PATHS.ADD_ASSIGN_TASK} element={<AddAssignTask />} />
                        <Route path={PATHS.EDIT_ASSIGN_TASK} element={<AddAssignTask />} />

                        <Route path={PATHS.LIST_TICKET} element={<TicketList />} />
                        <Route path={PATHS.ADD_TICKET} element={<AddTicket />} />
                        <Route path={PATHS.EDIT_TICKET} element={<AddTicket />} />

                        <Route path={PATHS.ADMIN_LOG} element={<ManageAdminLogs />} />



                        <Route path="/faq" element={<ManageFaq />} />

                        <Route path="/contact_us_list" element={<ContactUs />} />
                        <Route path="/contact_us_list/contact_details" element={<ContectUsDetails />} />

                        <Route path="/application_content" element={<ApplicationContent />} />
                        <Route path="/my_profile" element={<MyProfile />} />
                        <Route path="/change_password" element={<ChangePassword />} />

                        <Route path="*" element={<PageNotFound />} />

                    </Route>
                </Routes>
            </>
        )
    }
}

export default Router;
