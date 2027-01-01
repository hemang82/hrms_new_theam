import React, { useEffect, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import SubNavbar from '../../layout/SubNavbar';
import { DeleteEmployee, EditUser, UpdateLeaveJoinDate } from '../../utils/api.services';
import { TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { STALE_MS, getCustomerListThunk, setLoader, updateCustomerList } from '../../Store/slices/MasterSlice';
import { Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, formatDate, openModel } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import { AstroInputTypesEnum, DateFormat, EMPLOYEE_STATUS, STATUS_COLORS } from '../../config/commonVariable';
import { IoAddCircleOutline } from 'react-icons/io5';
import { Controller, useForm } from 'react-hook-form';
import { DatePicker } from 'antd';
import dayjs from 'dayjs';
import TableSkeleton from '../../components/ui/TableSkeleton';
import ThemeSelect from '../../components/ui/ThemeSelect';
import ExecutiveFilterBar, { SegmentedControl, StatusFilterPill } from '../../components/ui/ExecutiveFilterBar';
import EmptyState from '../../components/ui/EmptyState';

export default function ManageCoustomer() {

    let navigat = useNavigate();
    const dispatch = useDispatch();

    const { register, handleSubmit, setValue, reset, control, watch, formState: { errors } } = useForm();
    const { customerList: { data: customerList }, departnmentList: departnmentState, loadingByKey, lastFetched } = useSelector((state) => state.masterslice);
    const isTableLoading = (loadingByKey?.customerList || 0) > 0;
    const { customModel } = useSelector((state) => state.masterslice);
    const departmentList = Array.isArray(departnmentState?.data) ? departnmentState.data : [];
    const departmentMap = React.useMemo(() => {
        const map = {};
        departmentList.forEach((d) => {
            if (d?.id !== undefined) map[String(d.id)] = d?.dept_name;
        });
        return map;
    }, [departmentList]);
    const [selectedUser, setSelectedUser] = useState()
    const [filters, setFilters] = useState({ global: { value: '' } });
    const [employeeStatus, setEmployeeStatus] = useState(EMPLOYEE_STATUS[0]);
    const [addEmployeeLeaveModal, setAddEmployueeLeave] = useState(false);

    const [globalFilterValue, setGlobalFilterValue] = useState('');
    const debounce = useDebounce(globalFilterValue, SEARCH_DELAY);
    const [perPage, setPerPage] = useState(15);
    const [first, setFirst] = useState(0);

    const [internFilter, setInternFilter] = useState("permanent");
    const [deptFilter, setDeptFilter] = useState("all");

    const getDeptName = (item) => item?.dept_name || departmentMap[String(item?.department)] || '-';

    const filteredCustomerList = (customerList || []).filter(item => {
        // 1. Strict Status Filter (0 = Active, 1 = Inactive)
        if (employeeStatus?.key !== undefined && employeeStatus?.key !== "") {
            const currentItemStatus = String(item?.emp_leave_company || "0");
            if (currentItemStatus !== String(employeeStatus.key)) {
                return false;
            }
        }

        // 2. Intern Filter (All Types / Permanent / Intern)
        if (internFilter === "intern" && !(item.is_intern == "1" || item.is_intern === true)) return false;
        if (internFilter === "permanent" && !(item.is_intern == "0" || item.is_intern === false || !item.is_intern)) return false;

        // 3. Department Filter
        if (deptFilter !== "all" && getDeptName(item) !== deptFilter) return false;

        return true;
    });

    const deptOptions = Array.from(
        new Set(
            [
                ...departmentList.map((d) => d?.dept_name),
                ...(customerList || []).map((item) => getDeptName(item)),
            ].filter((name) => name && name !== '-')
        )
    );

    const handleExportCsv = () => {
        const headers = ['Employee ID', 'Name', 'Email', 'Mobile', 'Department', 'Type', 'Monthly Salary', 'Status'];
        const rows = filteredCustomerList.map((r) => [
            r?.employee_id || '',
            r?.name || '',
            r?.email || '',
            r?.phone_number || '',
            getDeptName(r),
            r?.is_intern == '1' ? 'Intern' : 'Permanent',
            r?.salary_monthly || '',
            r?.emp_leave_company == '0' ? 'Active' : 'Inactive',
        ]);
        const csv = [headers, ...rows]
            .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `employees-${dayjs().format('YYYY-MM-DD')}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const fetchData = async () => {
        const request = {
            emp_leave_company: employeeStatus?.key
        };
        try {
            await dispatch(getCustomerListThunk(request));
        } finally {
        }
    };

    useEffect(() => {
        const last = lastFetched?.customerList || 0;
        const isStale = !customerList || customerList.length === 0 || Date.now() - last > STALE_MS;
        if (isStale) {
            fetchData();
        }
    }, []);

    const handleDelete = async (is_true) => {
        if (!is_true) return;

        dispatch(setLoader(true));
        try {
            const submitData = {
                employee_id: selectedUser?.id,
            };

            const response = await DeleteEmployee(submitData);
            if (response.code == Codes?.SUCCESS) {
                const updatedList = customerList?.filter(
                    (item) => item.id !== selectedUser?.id
                );
                dispatch(updateCustomerList(updatedList));
                closeModel(dispatch);
                TOAST_SUCCESS(response?.message);
            } else {
                TOAST_ERROR(response?.message);
                closeModel(dispatch);
            }
        } catch (error) {
            console.error("Delete Employee Error:", error);
            TOAST_ERROR("Something went wrong while deleting the employee.");
            closeModel(dispatch);
        } finally {
            dispatch(setLoader(false));
        }
    };

    const onGlobalFilterChange = (e) => {
        const value = e.target.value;
        let _filters = { ...filters };

        if (_filters['global']) { // Check if _filters['global'] is defined
            _filters['global'].value = value;
        }

        setFilters(_filters);
        setGlobalFilterValue(value);
    };

    const openLeaveModelFunc = (data) => {
        setValue(AstroInputTypesEnum.ID, data?.id)
        setValue(AstroInputTypesEnum.EMPLOYEE_LEAVE, data?.emp_leave_company == "0" ? true : false)
        setAddEmployueeLeave(true)
    }

    const closeLeaveModelFunc = () => {
        reset()
        setAddEmployueeLeave(false)
    }

    const onSubmitData = async (data) => {
        dispatch(setLoader(true))
        // console.log('onSubmitData data', data);
        // return
        if (!data.employee_leave) {
            let submitData = {
                action: "admin",
                emp_id: data?.id,
                emp_leave_company: "0",
                joining_date: formatDate(data[AstroInputTypesEnum.DATE], DateFormat?.DATE_LOCAL_DASH_TIME_FORMAT),
                emp_leave_reason: data[AstroInputTypesEnum.REASON],
            }
            UpdateLeaveJoinDate(submitData).then((response) => {
                if (response.code == Codes.SUCCESS) {
                    TOAST_SUCCESS(response?.message)
                    const updatedList = customerList?.filter((item) => item.id !== data[AstroInputTypesEnum.ID]);
                    dispatch(updateCustomerList(updatedList))
                    dispatch(setLoader(false))
                    closeLeaveModelFunc()
                } else {
                    dispatch(setLoader(false))
                    TOAST_ERROR(response?.message)
                }
            })
        } else {
            let submitData = {
                action: "admin",
                emp_leave_company: "1",
                emp_leave_date: data[AstroInputTypesEnum.DATE],
                emp_leave_reason: data[AstroInputTypesEnum.REASON],
                employee_id: data[AstroInputTypesEnum.ID],
            }
            EditUser(submitData).then((response) => {
                if (response.code == Codes.SUCCESS) {
                    TOAST_SUCCESS(response?.message)
                    const updatedList = customerList?.filter((item) => item.id !== data[AstroInputTypesEnum.ID]);
                    dispatch(updateCustomerList(updatedList))
                    dispatch(setLoader(false))
                    closeLeaveModelFunc()
                } else {
                    dispatch(setLoader(false))
                    TOAST_ERROR(response?.message)
                }
            })
        }
    }

    const onChangeApiCalling = async (data) => {
        try {
            const request = {
                emp_leave_company: data?.key,
            };
            await dispatch(getCustomerListThunk(request));
        } finally {
        }
    };

    return (
        <>
            <div className="container-fluid mw-100">

                <SubNavbar title={"Employee List"} header={'Employee List'} />

                <div className="widget-content searchable-container list">

                    <ExecutiveFilterBar
                        searchValue={globalFilterValue}
                        onSearchChange={onGlobalFilterChange}
                        onSearchClear={() => onGlobalFilterChange({ target: { value: '' } })}
                        searchPlaceholder="Search by name, ID, email or phone..."
                        actions={
                            <>
                                <button
                                    type="button"
                                    onClick={handleExportCsv}
                                    className="btn d-inline-flex align-items-center justify-content-center"
                                    style={{
                                        height: '40px',
                                        padding: '0 14px',
                                        borderRadius: '10px',
                                        border: '1px solid #1F7494',
                                        backgroundColor: '#EAF4F8',
                                        color: '#1F7494',
                                        fontSize: '12.5px',
                                        fontWeight: 600,
                                        whiteSpace: 'nowrap',
                                        gap: '6px',
                                    }}
                                >
                                    <i className="ti ti-download" style={{ fontSize: '15px' }} />
                                    <span>Export</span>
                                </button>

                                <Link
                                    to="/user_list/add_user"
                                    id="btn-add-contact"
                                    className="btn btn-primary d-inline-flex align-items-center justify-content-center text-decoration-none"
                                    style={{ height: '40px', padding: '0 14px', fontSize: '12.5px', whiteSpace: 'nowrap', gap: '6px' }}
                                >
                                    <IoAddCircleOutline style={{ fontSize: '1.15rem' }} />
                                    <span>Add Employee</span>
                                </Link>
                            </>
                        }
                        filters={
                            <>
                                <SegmentedControl
                                    ariaLabel="Employee type filter"
                                    options={[
                                        { key: 'all', label: 'All Types' },
                                        { key: 'permanent', label: 'Permanent' },
                                        { key: 'intern', label: 'Intern' },
                                    ]}
                                    value={internFilter}
                                    onChange={(opt) => setInternFilter(opt.key)}
                                />

                                <div className="btn-group">
                                    <button
                                        type="button"
                                        className="btn btn-info dropdown-toggle d-inline-flex align-items-center"
                                        data-bs-toggle="dropdown"
                                        aria-haspopup="true"
                                        aria-expanded="false"
                                        style={{ height: '40px', minHeight: '40px', gap: '4px', whiteSpace: 'nowrap', fontSize: '12.5px', padding: '0 12px', borderRadius: '10px' }}
                                    >
                                        <span style={{ color: '#64748B', fontWeight: 500 }}>Department: </span>
                                        <span style={{ color: '#0F172A', fontWeight: 600 }}>
                                            {deptFilter === "all" ? "All Depts" : deptFilter}
                                        </span>
                                    </button>
                                    <ul className="dropdown-menu border" style={{ maxHeight: '260px', overflowY: 'auto' }}>
                                        <li>
                                            <a className={`dropdown-item cursor_pointer ${deptFilter === 'all' ? 'active' : ''}`} onClick={() => setDeptFilter("all")}>All Depts</a>
                                        </li>
                                        {deptOptions.map((deptName) => (
                                            <li key={deptName}>
                                                <a className={`dropdown-item cursor_pointer ${deptFilter === deptName ? 'active' : ''}`} onClick={() => setDeptFilter(deptName)}>
                                                    {deptName}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <StatusFilterPill
                                    options={EMPLOYEE_STATUS}
                                    selected={employeeStatus}
                                    onSelect={(option) => {
                                        onChangeApiCalling(option);
                                        setEmployeeStatus(option);
                                    }}
                                />
                            </>
                        }
                        chips={[
                            {
                                key: 'status',
                                label: employeeStatus?.value || 'Active',
                                tone: employeeStatus?.key === '1' ? 'red' : 'green',
                                dotColor: employeeStatus?.key === '1' ? '#DC2626' : '#059669',
                            },
                            ...(internFilter !== 'permanent'
                                ? [{
                                    key: 'type',
                                    label: internFilter === 'intern' ? 'Intern' : 'All Types',
                                    tone: 'teal',
                                    onRemove: () => setInternFilter('permanent'),
                                }]
                                : []),
                            ...(deptFilter !== 'all'
                                ? [{
                                    key: 'dept',
                                    label: deptFilter,
                                    tone: 'neutral',
                                    onRemove: () => setDeptFilter('all'),
                                }]
                                : []),
                        ]}
                        activeFilterCount={(internFilter !== 'permanent' ? 1 : 0) + (deptFilter !== 'all' ? 1 : 0) + (employeeStatus?.key === '1' ? 1 : 0)}
                        onClearAll={() => {
                            setInternFilter('permanent');
                            setDeptFilter('all');
                            setEmployeeStatus(EMPLOYEE_STATUS[0]);
                            onChangeApiCalling(EMPLOYEE_STATUS[0]);
                        }}
                    />

                    {/* Mobile Card View (Figma 06m — 390×844) */}
                    <div className="d-md-none d-flex flex-column" style={{ gap: '12px' }}>
                        {isTableLoading && (!filteredCustomerList || filteredCustomerList.length === 0) ? (
                            <TableSkeleton variant="cards" rows={4} withAvatar cardBadge cardActionsCount={3} />
                        ) : filteredCustomerList?.length > 0 ? (
                            filteredCustomerList.map((rowData, idx) => {
                                const nameStr = rowData?.name || '-';
                                const initials = nameStr === '-' ? '?' : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
                                const isIntern = rowData?.is_intern == "1";
                                const isInactive = rowData?.emp_leave_company != "0";
                                return (
                                    <div key={rowData?.id || idx} className="hrms-card" style={{ padding: '16px' }}>
                                        <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                                            <div className="d-flex align-items-center" style={{ gap: '10px', minWidth: 0 }}>
                                                <span
                                                    className="d-inline-flex align-items-center justify-content-center rounded-circle"
                                                    style={{
                                                        width: '38px',
                                                        height: '38px',
                                                        backgroundColor: isIntern ? '#FFFBEB' : '#EAF4F8',
                                                        color: isIntern ? '#D97706' : '#1F7494',
                                                        fontSize: '12.5px',
                                                        fontWeight: 600,
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    {initials}
                                                </span>
                                                <div style={{ minWidth: 0 }}>
                                                    <div className="text-truncate" style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>
                                                        {nameStr}
                                                    </div>
                                                    <div className="text-truncate" style={{ fontSize: '12px', fontWeight: 500, color: '#64748B' }}>
                                                        {rowData?.email || '-'}
                                                    </div>
                                                </div>
                                            </div>
                                            <span
                                                className={`badge status_font cursor_pointer ${isInactive ? STATUS_COLORS.DANGER : STATUS_COLORS.SUCCESS}`}
                                                onClick={() => openLeaveModelFunc(rowData)}
                                            >
                                                <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: isInactive ? '#DC2626' : '#059669', display: 'inline-block' }} />
                                                {isInactive ? 'Inactive' : 'Active'}
                                            </span>
                                        </div>

                                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 mb-3" style={{ borderTop: '1px solid #F1F5F9', fontSize: '12.5px', color: '#475569' }}>
                                            <span>
                                                <strong style={{ color: '#0F172A' }}>{rowData?.employee_id || '-'}</strong> · {getDeptName(rowData)}
                                                {rowData?.salary_monthly ? ` · ₹${Number(rowData.salary_monthly).toLocaleString('en-IN')}/mo` : ''}
                                            </span>
                                            <span className={`badge status_font ${isIntern ? STATUS_COLORS.WARNING : STATUS_COLORS.BLUE}`}>
                                                {isIntern ? 'Intern' : 'Permanent'}
                                            </span>
                                        </div>

                                        <div className="d-flex align-items-center" style={{ gap: '8px' }}>
                                            <Link
                                                to="/user_list/user_details"
                                                state={rowData}
                                                className="btn btn-light flex-grow-1 d-inline-flex align-items-center justify-content-center"
                                                style={{ height: '36px', minHeight: '36px', fontSize: '12.5px', gap: '6px' }}
                                            >
                                                <i className="ti ti-eye" /> View
                                            </Link>
                                            <button
                                                type="button"
                                                className="btn flex-grow-1 d-inline-flex align-items-center justify-content-center"
                                                onClick={() => navigat('/user_list/edit_user', { state: rowData })}
                                                style={{ height: '36px', backgroundColor: '#EAF4F8', color: '#1F7494', border: 'none', borderRadius: '10px', fontSize: '12.5px', fontWeight: 600, gap: '6px' }}
                                            >
                                                <i className="ti ti-edit" /> Edit
                                            </button>
                                            <button
                                                type="button"
                                                className="btn d-inline-flex align-items-center justify-content-center"
                                                onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedUser(rowData); }}
                                                aria-label="Delete"
                                                style={{ width: '36px', height: '36px', padding: 0, backgroundColor: '#FEF2F2', color: '#DC2626', border: 'none', borderRadius: '10px' }}
                                            >
                                                <i className="ti ti-trash" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="hrms-card text-center" style={{ padding: '32px', color: '#64748B', fontSize: '13.5px' }}>
                                No Employee found.
                            </div>
                        )}
                    </div>

                    {/* Desktop DataTable (Figma 06 — exact EMPLOYEE stacked avatar + View/Edit/Delete order) */}
                    <div className="d-none d-md-block">
                        {isTableLoading && (!filteredCustomerList || filteredCustomerList.length === 0) ? (
                            <TableSkeleton
                                variant="table"
                                rows={6}
                                schema={['avatar', 'text', 'text', 'date', 'pill', 'pill', 'actions']}
                                actionsCount={3}
                            />
                        ) : (
                        <div className="card p-0 overflow-hidden">
                        <div className="table-responsive">
                            <DataTable
                                value={filteredCustomerList}
                                paginator
                                first={first}
                                rows={perPage}
                                onPage={(e) => setFirst(e.first)}
                                globalFilter={globalFilterValue}
                                globalFilterFields={['name', 'employee_id', 'phone_number', 'email']}
                                currentPageReportTemplate='Showing {first} to {last} of {totalRecords} employees'
                                paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink"
                                paginatorLeft={
                                    <div className="d-inline-flex align-items-center" style={{ gap: '8px', marginRight: '14px' }}>
                                        <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#64748B', whiteSpace: 'nowrap' }}>Rows:</span>
                                        <div style={{ width: '76px' }}>
                                            <ThemeSelect
                                                value={String(perPage)}
                                                onChange={(e) => { setPerPage(Number(e.target.value)); setFirst(0); }}
                                                style={{ minHeight: '32px', height: '32px', padding: '0 10px', fontSize: '12.5px', borderRadius: '8px' }}
                                            >
                                                <option value="10">10</option>
                                                <option value="15">15</option>
                                                <option value="50">50</option>
                                                <option value="100">100</option>
                                            </ThemeSelect>
                                        </div>
                                    </div>
                                }
                                emptyMessage={
                                    <EmptyState
                                        title="No employees found"
                                        description="Try adjusting your search, type, department, or status filter."
                                        onReset={() => {
                                            setInternFilter('permanent');
                                            setDeptFilter('all');
                                            onGlobalFilterChange({ target: { value: '' } });
                                            setEmployeeStatus(EMPLOYEE_STATUS[0]);
                                            onChangeApiCalling(EMPLOYEE_STATUS[0]);
                                        }}
                                    />
                                }
                            >
                                <Column
                                    field="name"
                                    header="Employee"
                                    sortable
                                    style={{ minWidth: '16rem' }}
                                    body={(rowData) => {
                                        const nameStr = rowData?.name || '-';
                                        const initials = nameStr === '-' ? '?' : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
                                        const isIntern = rowData?.is_intern == "1";
                                        return (
                                            <div className="d-flex align-items-center" style={{ gap: '12px' }}>
                                                <span
                                                    className="d-inline-flex align-items-center justify-content-center rounded-circle"
                                                    style={{
                                                        width: '36px',
                                                        height: '36px',
                                                        backgroundColor: isIntern ? '#FFFBEB' : '#EAF4F8',
                                                        color: isIntern ? '#D97706' : '#1F7494',
                                                        fontSize: '12px',
                                                        fontWeight: 600,
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    {initials}
                                                </span>
                                                <div style={{ lineHeight: 1.3 }}>
                                                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>
                                                        {nameStr}
                                                    </div>
                                                    <div style={{ fontSize: '12px', fontWeight: 500, color: '#64748B' }}>
                                                        {rowData?.email || '-'}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    }}
                                />

                                <Column field="employee_id" header="Emp ID" sortable style={{ minWidth: '8.5rem', whiteSpace: 'nowrap' }} body={(rowData) => (
                                    <span style={{ fontWeight: 500, color: '#0F172A' }}>{rowData.employee_id || '-'}</span>
                                )} />

                                <Column field="dept_name" header="Department" style={{ minWidth: '8.5rem', whiteSpace: 'nowrap' }} body={(rowData) => (
                                    <span style={{ color: '#334155' }}>{getDeptName(rowData)}</span>
                                )} />

                                <Column field="is_intern" header="Type" style={{ minWidth: '7.5rem' }} body={(rowData) => (
                                    <span className={`badge status_font fw-semibold px-3 rounded-pill ${rowData?.is_intern == "1" ? STATUS_COLORS.WARNING : STATUS_COLORS.BLUE}`}>
                                        {rowData?.is_intern == "1" ? "Intern" : "Permanent"}
                                    </span>
                                )} />

                                <Column field="salary_monthly" header="Monthly Salary" sortable style={{ minWidth: '8.5rem', whiteSpace: 'nowrap' }} body={(rowData) => (
                                    <span style={{ fontWeight: 500, color: '#0F172A' }}>
                                        {rowData?.salary_monthly ? `₹${Number(rowData.salary_monthly).toLocaleString('en-IN')}` : '-'}
                                    </span>
                                )} />

                                <Column field="emp_leave_company" data-pc-section="root" sortable header="Status" style={{ minWidth: '7rem' }} body={(rowData) => (
                                    <>
                                        {rowData?.emp_leave_company == "0" ? (
                                            <span className={`p-tag p-component cursor_pointer badge status_font fw-semibold px-3 rounded-pill ${STATUS_COLORS.SUCCESS}`} data-pc-name="tag" data-pc-section="root" onClick={() => { openLeaveModelFunc(rowData) }} >
                                                <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: '#059669', display: 'inline-block' }} />
                                                <span className="p-tag-value" data-pc-section="value">Active</span>
                                            </span>
                                        ) : (
                                            <span className={`p-tag p-component badge status_font fw-semibold px-3 rounded-pill cursor_pointer ${STATUS_COLORS.DANGER}`} data-pc-name="tag" data-pc-section="root" onClick={() => { openLeaveModelFunc(rowData) }}  >
                                                <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: '#DC2626', display: 'inline-block' }} />
                                                <span className="p-tag-value" data-pc-section="value">Inactive</span>
                                            </span>
                                        )}
                                    </>
                                )} />

                                <Column field="statuss" header="Actions" style={{ minWidth: '8.5rem' }} body={(rowData) => (
                                    <div className="action-btn">
                                        <Link to={'/user_list/user_details'} state={rowData} title="View">
                                            <i className="ti ti-eye" />
                                        </Link>
                                        <a className="cursor_pointer" onClick={() => navigat(`/user_list/edit_user`, { state: rowData })} title="Edit">
                                            <i className="ti ti-edit" />
                                        </a>
                                        <a className="delete cursor_pointer" onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedUser(rowData) }} title="Delete">
                                            <i className="ti ti-trash" />
                                        </a>
                                    </div>
                                )} />

                            </DataTable>
                        </div>
                        </div>
                        )}
                    </div>
                </div>
            </div>

            {/* </div> */}

            <div className={`modal custom-modal  ${addEmployeeLeaveModal ? "fade show d-block " : "d-none"}`}
                id="addnotesmodal" tabIndex={-1} role="dialog" aria-labelledby="addnotesmodalTitle" aria-hidden="true">
                <div className="modal-dialog modal-md modal-dialog-centered" role="document" >
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h5 className="modal-title mb-1" style={{ fontSize: '16px', fontWeight: 600, color: '#FFFFFF' }}>
                                    {watch(AstroInputTypesEnum.EMPLOYEE_LEAVE) ? 'Mark Employee Inactive' : 'Rejoin Employee'}
                                </h5>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    {watch(AstroInputTypesEnum.EMPLOYEE_LEAVE) ? 'Record last working date and reason for leaving' : 'Set rejoin date to reactivate this employee account'}
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeLeaveModelFunc(); }} />
                        </div>

                        <div className="modal-body" style={{ padding: '20px 22px' }}>
                            <form onSubmit={handleSubmit(onSubmitData)}>
                                <input type="hidden" value="some_default_value" {...register(AstroInputTypesEnum.ID)} />
                                <div className="d-flex flex-column" style={{ gap: '16px' }}>
                                    <div>
                                        <label htmlFor="dob1" className="form-label">
                                            Date <span style={{ color: '#DC2626' }}>*</span>
                                        </label>
                                        <Controller
                                            name={AstroInputTypesEnum.DATE}
                                            control={control}
                                            rules={{ required: 'Date is required' }}
                                            render={({ field }) => (
                                                <DatePicker
                                                    id={AstroInputTypesEnum.DATE}
                                                    picker="date"
                                                    className="form-control custom-datepicker w-100"
                                                    format={DateFormat?.DATE_FORMAT}
                                                    value={field.value ? dayjs(field.value, DateFormat?.DATE_FORMAT) : null}
                                                    onChange={(date) => field.onChange(date ? dayjs(date).format(DateFormat?.DATE_FORMAT) : null)}
                                                />
                                            )}
                                        />
                                        {errors.dob1 && (
                                            <small className="text-danger">{errors.dob1.message}</small>
                                        )}
                                    </div>

                                    {watch(AstroInputTypesEnum.EMPLOYEE_LEAVE) && (
                                        <div>
                                            <label htmlFor="leave_reason" className="form-label">
                                                Reason <span style={{ color: '#DC2626' }}>*</span>
                                            </label>
                                            <textarea
                                                id="leave_reason"
                                                className="form-control"
                                                rows={3}
                                                placeholder="Enter reason for leaving"
                                                {...register(AstroInputTypesEnum.REASON, {
                                                    required: 'Enter reason for leave',
                                                })}
                                            />
                                            {errors[AstroInputTypesEnum.REASON]?.message && (
                                                <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                                    {errors[AstroInputTypesEnum.REASON]?.message}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="d-flex justify-content-end gap-2 mt-4">
                                    <button type="button" className="btn btn-light" style={{ height: '42px', padding: '0 20px' }} onClick={() => { closeLeaveModelFunc(); }}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn btn-primary" style={{ height: '42px', padding: '0 22px' }}>
                                        Submit
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div >
            
            {
                addEmployeeLeaveModal && (
                    <div className="modal-backdrop fade show"></div>
                )
            }

            {
                customModel.isOpen && customModel?.modalType === ModelName.DELETE_MODEL && (
                    <Model>
                        <DeleteComponent onConfirm={handleDelete} />
                    </Model >
                )
            }

        </>
    )
}


