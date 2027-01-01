import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../../layout/Header';
import Slidebar from '../../../layout/Slidebar';
import SubNavbar from '../../../layout/SubNavbar';
import { updateLoanDetails, loanDetails, addDisbursementLoan, addLeaves, approvedRejectLeaves, deleteLeavesRequest, listLeavesRequestAcceptReject } from '../../../utils/api.services';
import { ExportToCSV, ExportToExcel, ExportToPdf, SWIT_DELETE, SWIT_DELETE_SUCCESS, SWIT_FAILED, TOAST_ERROR, TOAST_SUCCESS } from '../../../config/common';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { STALE_MS, getlistLeavesThunk, getlistLeavesRequestThunk, updateLeaveRequestList, setLoader } from '../../../Store/slices/MasterSlice';
import Constatnt, { AwsFolder, Codes, ModelName, SEARCH_DELAY } from '../../../config/constant';
import useDebounce from '../../hooks/useDebounce';
import { closeModel, disableFutureDates, formatDate, formatDateDyjs, formatIndianPrice, getFileNameFromUrl, getLoanStatusObject, getLocalStorageItem, momentNormalDateFormat, openModel, QuillContentRowWise, selectOption, selectOptionCustomer, textInputValidation, truncateWords } from '../../../config/commonFunction';
import Model from '../../../component/Model';
import { DeleteComponent } from '../../CommonPages/CommonComponent';
import Pagination from '../../../component/Pagination';
import { AstroInputTypesEnum, DateFormat, EMPLOYEE_STATUS, InputRegex, LEAVE_TYPE_LIST, PAYMENT_STATUS, STATUS_COLORS } from '../../../config/commonVariable';
import { RiDeleteBinLine, RiUserReceivedLine } from 'react-icons/ri';
import { Controller, useForm } from 'react-hook-form';
import ThemeSelect from '../../../components/ui/ThemeSelect';
import TableSkeleton from '../../../components/ui/TableSkeleton';
import ExecutiveFilterBar, { SegmentedControl } from '../../../components/ui/ExecutiveFilterBar';
import EmptyState from '../../../components/ui/EmptyState';
import { DatePicker, ConfigProvider } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/en'; // or your locale
import { IoAddCircleOutline } from 'react-icons/io5';
import { PATHS } from '../../../Router/PATHS';
import { BsQuestionOctagon } from 'react-icons/bs';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import ReactQuill from 'react-quill-new';
import "react-quill-new/dist/quill.snow.css";
import moment from 'moment';

export default function ManageCoustomer() {

    let navigat = useNavigate();
    const dispatch = useDispatch();

    const dateFormat = 'YYYY-MM-DD';

    const [totalRows, setTotalRows] = useState(0);

    const [checked, setChecked] = useState('');
    const [is_load, setis_load] = useState(false);

    const { leaveRequestList: { data: leaves }, loadingByKey, lastFetched } = useSelector((state) => state.masterslice);
    const { customModel } = useSelector((state) => state.masterslice);
    const isLeaveReqLoading = (loadingByKey?.leaveRequestList || 0) > 0;
    const [first, setFirst] = useState(0);
    const [statusFilterTab, setStatusFilterTab] = useState('all');
    // const { userDetails: { data: userDetails }, } = useSelector((state) => state.masterslice);

    const { register, handleSubmit, setValue, clearErrors, reset, watch, trigger, control, formState: { errors } } = useForm();

    const { register: register2, handleSubmit: handleSubmit2, formState: { errors: errors2 }, reset: reset2 } = useForm();

    const ALLSTATUS_LIST = [
        { key: "", value: "ALL STATUS" },
        { key: 0, value: "Pending" },
        { key: 1, value: "Approved" },
        { key: 2, value: "Rejected" },
    ];

    const [selectedLeave, setSelecteLeave] = useState({})
    const [loading, setLoading] = useState(false);
    const [globalFilterValue, setGlobalFilterValue] = useState('');
    const debounce = useDebounce(globalFilterValue, SEARCH_DELAY);
    const [filters, setFilters] = useState({ global: { value: '' } });
    const [addLeaveRequestModal, setAddRequestLeave] = useState(false);
    const [actionModal, setAction] = useState(false);
    const [isLeaveRequestEdit, setIsLeaveRequestEdit] = useState(false)
    const [viewModel, setViewModel] = useState(false);

    const [selectedOption, setSelectedOption] = useState(ALLSTATUS_LIST[0]);
    const [sortField, setSortField] = useState(null);
    const [sortOrder, setSortOrder] = useState(-1);

    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [perPage, setPerPage] = useState(15);
    const [page, setPage] = useState(1);

    const [updatedLeaveLeast, setupdatedLeavList] = useState(leaves?.length > 0 ? leaves : []);
    const [selectedEmployee, setSelectedEmployee] = useState(null);

    useEffect(() => {
        const last = lastFetched?.leaveRequestList || 0;
        if (!leaves || leaves.length === 0 || Date.now() - last > STALE_MS) {
            dispatch(getlistLeavesRequestThunk({ action: 'admin' }));
        }
        setSelectedOption({});
    }, []);

    useEffect(() => {
        let request = {
            start_date: startDate ? formatDateDyjs(startDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
            end_date: endDate ? formatDateDyjs(endDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
            status: selectedOption?.key // can be "", 0, 1, 2
        };
        // let filteredList = leaves?.filter((item) => {
        //     // Show all if status is explicitly "" or null/undefined
        //     if (request.status === "" || request.status === null || request.status === undefined) return true;
        //     // Convert both to Number to handle 0 correctly
        //     return Number(item.status) === Number(request.status);
        // });

        const filteredList = leaves?.length > 0 ? (leaves?.filter((item) => {

            // ----- STATUS FILTER -----
            let statusMatch = true;
            if (request.status !== "" && request.status !== null && request.status !== undefined) {
                statusMatch = Number(item.status) === Number(request?.status);
            }

            // ----- DATE FILTER -----
            let dateMatch = true;
            if (request?.start_date && request?.end_date) {
                const itemStart = new Date(item?.start_date);
                const itemEnd = new Date(item?.end_date);
                const filterStart = new Date(request?.start_date);
                const filterEnd = new Date(request?.end_date);

                dateMatch = itemEnd >= filterStart && itemStart <= filterEnd;
            }

            return statusMatch && dateMatch;
        })) : [];
        setupdatedLeavList(filteredList);
    }, [leaves, endDate, selectedOption]);

    const handleStatus = async (data) => {
        dispatch(setLoader(true));
        setis_load(true);
        try {
            let submitData = {
                leaveId: selectedLeave?.leave_id,
                status: selectedLeave?.actionType === "approved" ? '1' : '2',
                admin_reason: data?.reason ? data?.reason : ""
            };
            const response = await approvedRejectLeaves(submitData);
            if (response && response.code === Codes.SUCCESS) {
                TOAST_SUCCESS(response.message || "Success");

                const updatedList = leaves?.map((item) => {
                    if (selectedLeave?.leave_id === item.leave_id) {
                        return {
                            ...item,
                            status: selectedLeave?.actionType === "approved" ? '1' : '2',
                            admin_reason: data?.reason ? data?.reason : ""
                        };
                    }
                    return item;
                });
                // dispatch(getUserDetailsThunk());
                dispatch(updateLeaveList(updatedList));
                setSelecteLeave({});
                closeActionModelFunc();
            } else {
                // Handle response error
                const errorMsg = (response && response.message)
                    ? response.message
                    : "Something went wrong while updating status.";
                TOAST_ERROR(errorMsg);
            }
        } catch (error) {
            console.error("handleStatus error:", error);
            TOAST_ERROR(error?.message || "An unexpected error occurred.");
        } finally {
            // Reset loaders regardless of success or error
            setis_load(false);
            dispatch(setLoader(false));
        }
    };

    const handleDelete = async (is_true) => {
        if (is_true) {
            try {
                dispatch(setLoader(true));

                const submitData = {
                    request_id: selectedLeave?.id,
                    emp_id: selectedLeave?.emp_id,
                    days: "1",
                    status: selectedLeave?.actionType == "approved" ? "1" : "2",
                    date: momentNormalDateFormat(selectedLeave?.date, DateFormat?.DATE_FORMAT, DateFormat?.DATE_DASH_TIME_FORMAT)
                };

                const response = await listLeavesRequestAcceptReject(submitData);

                if (response.code == Codes?.SUCCESS) {
                    dispatch(getlistLeavesRequestThunk({
                        action: "admin"
                    }))
                    // const updatedList = leaves?.filter(
                    //     (item) => item.id !== selectedLeave?.id
                    // );
                    // dispatch(
                    //     updateLeaveRequestList({
                    //         ...leaves,
                    //         loan_applications: updatedList,
                    //     })
                    // );

                    TOAST_SUCCESS(response?.message);
                } else {
                    TOAST_ERROR(response?.message || "Something went wrong!");
                }
            } catch (error) {
                console.error("Delete leave error:", error);
                TOAST_ERROR("Failed to delete leave. Please try again.");
                closeModel(dispatch);
                setAction(false)
            } finally {
                closeModel(dispatch);
                setAction(false)
                dispatch(setLoader(false));
            }
        }
    };

    const onGlobalFilterChange = (e) => {
        const value = e.target.value;
        let _filters = { ...filters };
        if (_filters['global']) { // Check if _filters['global'] is defined
            _filters['global'].value = value;
        }
        setFilters(_filters);
        setPage(1)
        setGlobalFilterValue(value?.trim());
    };

    const onPageChange = (Data) => {
        setPage(Data)
    }

    const onSubmitData = async (data) => {
        dispatch(setLoader(true))

        let sendRequest = {
            date: momentNormalDateFormat(data[AstroInputTypesEnum.DATE], DateFormat?.DATE_FORMAT, DateFormat?.DATE_DASH_TIME_FORMAT),
            // leave_type: data[AstroInputTypesEnum?.LEAVE_TYPE],
            leave_day: data[AstroInputTypesEnum.LEAVE_DAY],
            reason: data[AstroInputTypesEnum.REASON],
        };
        console.log('emp_leave_company: EMPLOYEE_STATUS[0]?.key,', sendRequest);

        // addLeavesRequest(sendRequest).then((response) => {
        //     if (response?.code == Codes.SUCCESS) {
        //         TOAST_SUCCESS(response?.message);
        //         dispatch(getlistLeavesRequestThunk({ emp_leave_company: EMPLOYEE_STATUS[0]?.key }))
        //         closeLeaveRequestModelFunc()
        //         dispatch(setLoader(false))
        //         reset()
        //     } else {
        //         dispatch(setLoader(false))
        //         TOAST_ERROR(response?.message)
        //     }
        // })
    }

    const openActionModelFunc = (data, action) => {
        setAction(true)
        setSelecteLeave({
            ...data,
            actionType: action,
        });
    }

    const closeActionModelFunc = () => {
        setAction(false)
        setSelecteLeave({});
    }

    const openLeaveRequestModelFunc = () => {
        setAddRequestLeave(true)
    }

    const closeLeaveRequestModelFunc = () => {
        setAddRequestLeave(false)
    }

    const openViewModelFunc = (data) => {
        setSelecteLeave(data);
        setViewModel(true)
    }

    const closeViewModelFunc = () => {
        setViewModel(false)
        setSelecteLeave({});
    }

    const handleSelect = (option) => {
        setSelectedOption(option);
        setPage(1);
    };

    const handleSort = (event) => {
        console.log("Sort event triggered:", event);
        setSortField(event?.sortField); // ✅ correct key
        setSortOrder(event?.sortOrder);
    };

    // ---------------------------------- Formate date filter----------------------------------------

    const disabledEndDate = (current) => {
        if (!startDate) return false;
        return current.isBefore(startDate, 'day');
    };

    const handleInputChange = async (key, value) => {
        let filteredValue = value;
        if (key === 'approved_amount') {
            filteredValue = value.replace(InputRegex.ONCHANGE_MOBILE_REGEX, '');
        }
        setValue(key, filteredValue)
        clearErrors(key);               // Clear error message (if any)
        await trigger(key);
    };

    const allowLettersAndSpaces = (event) => {
        let value = event.target.value;
        // Remove any characters that are not letters or spaces
        value = value.replace(/[^A-Za-z\s]/g, '');
        // Convert to uppercase
        value = value.toUpperCase();
        // Update the input value
        event.target.value = value;
    };

    const onChangeApiCalling = async (data) => {
        try {
            const request = {
                emp_leave_company: data?.key,
            };
            await dispatch(getlistLeavesThunk(request));
        } finally {
        }
    };

    const reqCounts = useMemo(() => {
        const list = Array.isArray(updatedLeaveLeast) ? updatedLeaveLeast : [];
        return {
            all: list.length,
            pending: list.filter((r) => Number(r?.status) === 0).length,
            approved: list.filter((r) => Number(r?.status) === 1).length,
            rejected: list.filter((r) => Number(r?.status) === 2).length,
        };
    }, [updatedLeaveLeast]);

    const tabFilteredRequests = useMemo(() => {
        const list = Array.isArray(updatedLeaveLeast) ? updatedLeaveLeast : [];
        const byStatus = statusFilterTab === 'all' ? list : list.filter((r) => Number(r?.status) === Number(statusFilterTab));
        const q = globalFilterValue.trim().toLowerCase();
        if (!q) return byStatus;
        return byStatus.filter((r) => String(r?.name || '').toLowerCase().includes(q));
    }, [updatedLeaveLeast, statusFilterTab, globalFilterValue]);

    const formatSafeDate = (raw) => {
        if (!raw) return '—';
        const d = dayjs(raw);
        if (d.isValid()) return d.format(DateFormat?.DATE_FORMAT || 'DD/MM/YYYY');
        const m = momentNormalDateFormat(raw, DateFormat?.DATE_DASH_TIME_FORMAT, DateFormat?.DATE_FORMAT);
        return m && !String(m).toLowerCase().includes('invalid') ? m : '—';
    };

    return (
        <>
            <div className="container-fluid mw-100">
                <SubNavbar title={"Comp Off Request"} header={'Comp Off Request'} />

                <div className="widget-content searchable-container list">
                    {/* Executive Filter Bar (Option B Desktop / Option C Mobile) */}
                    <ExecutiveFilterBar
                        searchValue={globalFilterValue}
                        onSearchChange={(e) => { setFirst(0); onGlobalFilterChange(e); }}
                        onSearchClear={() => { setFirst(0); onGlobalFilterChange({ target: { value: '' } }); }}
                        searchPlaceholder="Search employee..."
                        filters={
                            <SegmentedControl
                                ariaLabel="Comp off request status filter"
                                options={[
                                    { key: 'all', label: `All (${reqCounts.all})` },
                                    { key: '0', label: `Pending (${reqCounts.pending})`, dotColor: '#D97706', activeTone: 'amber' },
                                    { key: '1', label: `Approved (${reqCounts.approved})`, dotColor: '#059669', activeTone: 'emerald' },
                                    { key: '2', label: `Rejected (${reqCounts.rejected})`, dotColor: '#DC2626', activeTone: 'rose' },
                                ]}
                                value={statusFilterTab}
                                onChange={(opt) => { setStatusFilterTab(opt.key); setFirst(0); }}
                            />
                        }
                        chips={
                            statusFilterTab !== 'all'
                                ? [{
                                    key: 'tab',
                                    label: statusFilterTab === '0' ? 'Pending' : statusFilterTab === '1' ? 'Approved' : 'Rejected',
                                    tone: statusFilterTab === '1' ? 'green' : statusFilterTab === '2' ? 'red' : 'teal',
                                    onRemove: () => { setStatusFilterTab('all'); setFirst(0); },
                                }]
                                : []
                        }
                        activeFilterCount={statusFilterTab !== 'all' ? 1 : 0}
                        onClearAll={() => { setStatusFilterTab('all'); setFirst(0); }}
                    />

                    {/* Mobile Cards (< 768px) */}
                    <div className="d-md-none d-flex flex-column" style={{ gap: '12px' }}>
                        {(loading || isLeaveReqLoading) && tabFilteredRequests.length === 0 ? (
                            <TableSkeleton variant="cards" rows={4} withAvatar cardBadge cardActionsCount={3} />
                        ) : tabFilteredRequests.length > 0 ? (
                            tabFilteredRequests.map((rowData, idx) => {
                                const nameStr = rowData?.name || '-';
                                const initials = nameStr === '-' ? '?' : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
                                const isApproved = rowData?.status == 1;
                                const isRejected = rowData?.status == 2;
                                return (
                                    <div key={rowData?.id || idx} className="hrms-card" style={{ padding: '14px', borderRadius: '12px' }}>
                                        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                                            <div className="d-flex align-items-center" style={{ gap: '10px', minWidth: 0 }}>
                                                <span className="d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: '34px', height: '34px', backgroundColor: '#EAF4F8', color: '#1F7494', fontSize: '12px', fontWeight: 600, flexShrink: 0 }}>
                                                    {initials}
                                                </span>
                                                <div style={{ minWidth: 0 }}>
                                                    <div className="text-truncate" style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>{nameStr}</div>
                                                    <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                                                        {formatSafeDate(rowData.date)} · {rowData?.leave_day_type == 'half' ? '0.5 Day' : '1 Day'}
                                                    </div>
                                                </div>
                                            </div>
                                            <span className={`badge status_font ${isApproved ? 'status-success' : isRejected ? 'status-danger' : 'status-warning'}`}>
                                                <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: isApproved ? '#059669' : isRejected ? '#DC2626' : '#D97706', display: 'inline-block' }} />
                                                {isApproved ? 'Approved' : isRejected ? 'Rejected' : 'Pending'}
                                            </span>
                                        </div>
                                        <div className="d-flex align-items-center justify-content-between pt-2" style={{ borderTop: '1px solid #F1F5F9', gap: '8px' }}>
                                            <button type="button" className="btn btn-light btn-sm" onClick={() => openViewModelFunc(rowData)} style={{ height: '30px', borderRadius: '7px', fontSize: '11.5px', padding: '0 10px' }}>View</button>
                                            {getLocalStorageItem(Constatnt?.ROLE_KEY) == Constatnt?.ADMIN && rowData?.status == 0 && (
                                                <div className="d-flex align-items-center" style={{ gap: '6px' }}>
                                                    <button type="button" className="btn-approve-solid" onClick={() => openActionModelFunc(rowData, 'approved')} style={{ height: '28px', padding: '0 10px', fontSize: '11.5px' }}>
                                                        <i className="ti ti-check" style={{ fontSize: '13px' }} />Approve
                                                    </button>
                                                    <button type="button" className="btn-reject-outline" onClick={() => openActionModelFunc(rowData, 'cancel')} style={{ height: '28px', padding: '0 10px', fontSize: '11.5px' }}>
                                                        <i className="ti ti-x" style={{ fontSize: '13px' }} />Reject
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="hrms-card text-center" style={{ padding: '32px', color: '#64748B', fontSize: '13.5px' }}>
                                Leave Request Not Found.
                            </div>
                        )}
                    </div>

                    {/* Desktop DataTable (Figma 33:2) */}
                    <div className="d-none d-md-block">
                        {(loading || isLeaveReqLoading) && tabFilteredRequests.length === 0 ? (
                            <TableSkeleton
                                variant="table"
                                rows={6}
                                schema={['avatar', 'date', 'compact', 'text', 'pill', 'actions']}
                                actionsCount={3}
                            />
                        ) : (
                            <div className="card p-0 overflow-hidden">
                                <div className="table-responsive">
                                    <DataTable
                                        value={tabFilteredRequests}
                                        paginator
                                        first={first}
                                        rows={perPage}
                                        onPage={(e) => setFirst(e.first)}
                                        sortField={sortField}
                                        sortOrder={sortOrder}
                                        onSort={handleSort}
                                        currentPageReportTemplate='Showing {first} to {last} of {totalRecords} requests'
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
                                                title="No comp off requests found"
                                                description="Try switching status tabs or clearing your search."
                                                onReset={() => {
                                                    setStatusFilterTab('all');
                                                    setFirst(0);
                                                    onGlobalFilterChange({ target: { value: '' } });
                                                }}
                                            />
                                        }
                                    >
                                        <Column
                                            field="name"
                                            header="Employee"
                                            sortable
                                            style={{ minWidth: '14rem', textTransform: 'capitalize' }}
                                            body={(rowData) => {
                                                const nameStr = rowData?.name || '-';
                                                const initials = nameStr === '-' ? '?' : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
                                                return (
                                                    <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                                                        <span className="d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: '32px', height: '32px', backgroundColor: '#EAF4F8', color: '#1F7494', fontSize: '11.5px', fontWeight: 600, flexShrink: 0 }}>
                                                            {initials}
                                                        </span>
                                                        <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>{truncateWords(nameStr)}</span>
                                                    </div>
                                                );
                                            }}
                                        />
                                        <Column field="date" header="Date" sortable style={{ minWidth: '9rem', whiteSpace: 'nowrap' }} body={(rowData) => <span style={{ color: '#334155' }}>{formatSafeDate(rowData.date)}</span>} />
                                        <Column field="days" header="Day Type" style={{ minWidth: '7.5rem', whiteSpace: 'nowrap' }} body={(rowData) => <span style={{ fontWeight: 500, color: '#334155' }}>{rowData?.leave_day_type == 'half' ? 'Half Day (0.5)' : 'Full Day (1)'}</span>} />
                                        <Column field="created_at" header="Request Date" style={{ minWidth: '10rem', whiteSpace: 'nowrap' }} body={(rowData) => <span style={{ color: '#475569', fontSize: '12.5px' }}>{formatDate(rowData.created_at, DateFormat?.DATE_YEAR_WISE_SLASH_TIME_FORMAT) || '-'}</span>} />
                                        <Column field="status" header="Status" style={{ minWidth: '8rem', whiteSpace: 'nowrap' }} body={(rowData) => {
                                            const isApproved = rowData?.status == 1;
                                            const isRejected = rowData?.status == 2;
                                            return (
                                                <span className={`badge status_font ${isApproved ? 'status-success' : isRejected ? 'status-danger' : 'status-warning'}`}>
                                                    <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: isApproved ? '#059669' : isRejected ? '#DC2626' : '#D97706', display: 'inline-block' }} />
                                                    {isApproved ? 'Approved' : isRejected ? 'Rejected' : 'Pending'}
                                                </span>
                                            );
                                        }} />
                                        <Column field="actions" header="Actions" style={{ minWidth: '14rem', whiteSpace: 'nowrap' }} body={(rowData) => (
                                            <div className="d-inline-flex align-items-center" style={{ gap: '6px' }}>
                                                <div className="action-btn">
                                                    <a className="cursor_pointer" onClick={() => openViewModelFunc(rowData)} title="View Details">
                                                        <i className="ti ti-eye" />
                                                    </a>
                                                </div>
                                                {getLocalStorageItem(Constatnt?.ROLE_KEY) == Constatnt?.ADMIN && (
                                                    rowData?.status == 0 ? (
                                                        <>
                                                            <button type="button" className="btn-approve-solid" onClick={() => openActionModelFunc(rowData, 'approved')}>
                                                                <i className="ti ti-check" style={{ fontSize: '13px' }} />Approve
                                                            </button>
                                                            <button type="button" className="btn-reject-outline" onClick={() => openActionModelFunc(rowData, 'cancel')}>
                                                                <i className="ti ti-x" style={{ fontSize: '13px' }} />Reject
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <span className="d-inline-flex align-items-center" style={{ fontSize: '12px', fontWeight: 500, color: '#64748B', marginLeft: '2px', gap: '4px' }}>
                                                            <i className="ti ti-circle-check" style={{ fontSize: '14px', color: '#94A3B8' }} />Completed
                                                        </span>
                                                    )
                                                )}
                                            </div>
                                        )} />
                                    </DataTable>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className={`modal custom-modal  ${addLeaveRequestModal ? "fade show d-block " : "d-none"}`}
                id="addnotesmodal" tabIndex={-1} role="dialog" aria-labelledby="addnotesmodalTitle" aria-hidden="true">
                <div className="modal-dialog modal-lg modal-dialog-centered" role="document" >
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h6 className="modal-title mb-1" style={{ color: '#FFFFFF', fontSize: '16px', fontWeight: 600 }}>Add Request Leave</h6>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    Submit a comp-off leave request with date and reason
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeLeaveRequestModelFunc() }} />
                        </div>
                        <div className="modal-body">
                            <form onSubmit={handleSubmit(onSubmitData)}>
                                <div className="col-lg-12">
                                    <div className="card-body p-2">
                                        <div className="row g-1">

                                            <input
                                                type="hidden"
                                                value="some_default_value"
                                                {...register(AstroInputTypesEnum.ID)}
                                            />

                                            {/* Date + Title side by side */}
                                            <div className="row g-3">
                                                {/* Date Field */}
                                                <div className="col-md-4">
                                                    <label htmlFor="dob1" className="form-label fw-semibold">
                                                        Date <span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <Controller
                                                        name={AstroInputTypesEnum.DATE}
                                                        control={control}
                                                        rules={{ required: "Date is required" }}
                                                        render={({ field }) => (
                                                            <DatePicker
                                                                id={AstroInputTypesEnum.DATE}
                                                                picker="date"
                                                                disabled={isLeaveRequestEdit}
                                                                className="form-control custom-datepicker w-100"
                                                                format={DateFormat?.DATE_FORMAT}
                                                                value={
                                                                    field.value ? dayjs(field.value, DateFormat?.DATE_FORMAT) : dayjs()
                                                                }
                                                                onChange={(date) =>
                                                                    field.onChange(
                                                                        date ? dayjs(date).format(DateFormat?.DATE_FORMAT) : dayjs()
                                                                    )
                                                                }
                                                            />
                                                        )}
                                                    />
                                                    {errors[AstroInputTypesEnum.DATE] && (
                                                        <small className="text-danger">
                                                            {errors[AstroInputTypesEnum.DATE].message}
                                                        </small>
                                                    )}
                                                </div>

                                                {/* Title Field */}
                                                <div className="col-md-8">
                                                    <div className="mb-1">
                                                        <label htmlFor="payment_status" className="form-label fw-semibold">
                                                            Leave Type<span className="text-danger ms-1">*</span>
                                                        </label>
                                                        <Controller
                                                            name={AstroInputTypesEnum.LEAVE_TYPE}
                                                            control={control}
                                                            defaultValue="compoff"
                                                            rules={{ required: "Select leave type" }}
                                                            render={({ field }) => (
                                                                <ThemeSelect
                                                                    id="payment_status"
                                                                    name={field.name}
                                                                    value={field.value ?? 'compoff'}
                                                                    onChange={field.onChange}
                                                                    onBlur={field.onBlur}
                                                                    disabled
                                                                    placeholder="Select leave type"
                                                                    isInvalid={Boolean(errors[AstroInputTypesEnum.LEAVE_TYPE])}
                                                                >
                                                                    {selectOption(LEAVE_TYPE_LIST)}
                                                                </ThemeSelect>
                                                            )}
                                                        />
                                                        <label className="errorc ps-1 pt-1">
                                                            {errors[AstroInputTypesEnum.LEAVE_TYPE]?.message}
                                                        </label>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Work REASON */}
                                            <div className="mb-1">
                                                <label
                                                    htmlFor="leave_reason"
                                                    className="form-label fw-semibold"
                                                >
                                                    Reason<span className="text-danger ms-1">*</span>
                                                </label>
                                                <div className="input-group border rounded-1">
                                                    <Controller
                                                        name={AstroInputTypesEnum.REASON}
                                                        control={control}
                                                        rules={{ required: "Enter reason" }}
                                                        render={({ field }) => (
                                                            <textarea
                                                                {...field}
                                                                className="form-control w-100"
                                                                placeholder="Enter reason"
                                                                rows={3}
                                                            />
                                                        )}
                                                    />
                                                </div>
                                                <label className="errorc ps-1 pt-1">
                                                    {errors[AstroInputTypesEnum.REASON]?.message}
                                                </label>
                                            </div>

                                            {/* Footer */}
                                            <div className="d-flex justify-content-end align-items-center pt-3 mt-2" style={{ borderTop: '1px solid #EEF2F6', gap: '10px' }}>
                                                <button
                                                    type="button"
                                                    className="btn btn-light"
                                                    style={{ height: '38px', minWidth: '88px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }}
                                                    onClick={() => {
                                                        closeLeaveRequestModelFunc();
                                                    }}
                                                >
                                                    Cancel
                                                </button>
                                                <button type="submit" className="btn btn-primary" style={{ height: '38px', minWidth: '110px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }}>
                                                    Submit
                                                </button>
                                            </div>

                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div >
            {
                addLeaveRequestModal && (
                    <div className="modal-backdrop fade show"></div>
                )
            }

            <div className={`modal custom-modal  ${actionModal ? "fade show d-block " : "d-none"}`}
                id="addnotesmodal" tabIndex={-1} role="dialog" aria-labelledby="addnotesmodalTitle" aria-hidden="true">
                <div className="modal-dialog modal-md modal-dialog-centered" role="document" >
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h6 className="modal-title mb-1" style={{ color: '#FFFFFF', fontSize: '16px', fontWeight: 600 }}>
                                    {selectedLeave?.actionType === "approved" ? 'Approve Comp Off Request' : 'Cancel Leave Request'}
                                </h6>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    {selectedLeave?.actionType === "approved" ? 'Confirm approval for this comp-off leave request' : 'Confirm cancellation of this requested leave'}
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeActionModelFunc() }} />
                        </div>
                        <div className="modal-body">
                            <form onSubmit={handleSubmit2(handleDelete)}>
                                <div className="col-lg-12">
                                    <div className="card-body pt-4 p-2">
                                        <div className="row g-3">
                                            {/* Hidden Inputs */}
                                            <input type="hidden" value={2} {...register("actionType")} />
                                            <input
                                                type="hidden"
                                                value="Cancelled by Employee"
                                                {...register2(AstroInputTypesEnum.REASON)}
                                            />

                                            {/* Confirmation Section */}
                                            <div className="d-flex flex-column align-items-center text-center">
                                                {/* Icon in circle */}
                                                <div
                                                    className="d-flex justify-content-center align-items-center rounded-circle mb-3"
                                                    style={{
                                                        width: "70px",
                                                        height: "70px",
                                                        border: "2px solid #1F7494",
                                                    }}
                                                >
                                                    <RiDeleteBinLine color="#1F7494" size={32} />
                                                </div>

                                                {/* Confirmation Text */}
                                                <h5 className="fw-bold mb-2">Are you sure ?</h5>
                                                <p className="text-muted mb-0">
                                                    Do you really want to
                                                    <span className="fw-semibold "> cancel requested leave</span> ?
                                                </p>
                                            </div>

                                            {/* Footer Buttons */}
                                            <div className="d-flex justify-content-end align-items-center pt-3 mt-2" style={{ borderTop: '1px solid #EEF2F6', gap: '10px' }}>
                                                <button
                                                    type="button"
                                                    className="btn btn-light"
                                                    style={{ height: '38px', minWidth: '112px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }}
                                                    onClick={closeActionModelFunc}
                                                >
                                                    No, Keep Leave
                                                </button>
                                                <button type="submit" className="btn btn-primary" style={{ height: '38px', minWidth: '128px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }}>
                                                    {selectedLeave?.actionType === "approved" ? 'Yes, Approve' : 'Yes, Cancel'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>


                    </div>
                </div>
            </div >
            {
                actionModal && (
                    <div className="modal-backdrop fade show"></div>
                )
            }

            <div className={`modal custom-modal ${viewModel ? "fade show d-block" : "d-none"}`}
                id="compOffDetailsModal" tabIndex={-1} role="dialog" aria-labelledby="compOffDetailsModalTitle" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '520px' }}>
                    <div className="modal-content hrms-modal-flex border-0" style={{ borderRadius: '16px' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h6 className="modal-title mb-1" id="compOffDetailsModalTitle" style={{ color: '#FFFFFF', fontSize: '16px', fontWeight: 600 }}>
                                    Comp Off Request Details
                                </h6>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    {selectedLeave?.name ? `${selectedLeave.name} · ` : ''}{formatSafeDate(selectedLeave?.date)}
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeViewModelFunc() }} />
                        </div>
                        <div className="modal-body" style={{ padding: '20px 22px' }}>
                            {(() => {
                                const nameStr = selectedLeave?.name || '-';
                                const initials = nameStr === '-' ? '?' : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
                                const isApproved = selectedLeave?.status == 1;
                                const isRejected = selectedLeave?.status == 2;
                                return (
                                    <div className="d-flex align-items-center justify-content-between mb-3" style={{ padding: '12px 14px', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #EEF2F6', gap: '10px' }}>
                                        <div className="d-flex align-items-center" style={{ gap: '10px', minWidth: 0 }}>
                                            <span className="d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: '36px', height: '36px', backgroundColor: '#EAF4F8', color: '#1F7494', fontSize: '12px', fontWeight: 600, flexShrink: 0 }}>
                                                {initials}
                                            </span>
                                            <div style={{ minWidth: 0 }}>
                                                <div className="text-truncate" style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>
                                                    {nameStr}
                                                </div>
                                                <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                                                    Requested {selectedLeave?.created_at ? formatDate(selectedLeave.created_at, DateFormat?.DATE_YEAR_WISE_SLASH_TIME_FORMAT) : '—'}
                                                </div>
                                            </div>
                                        </div>
                                        <span className={`badge status_font ${isApproved ? 'status-success' : isRejected ? 'status-danger' : 'status-warning'}`}>
                                            <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: isApproved ? '#059669' : isRejected ? '#DC2626' : '#D97706', display: 'inline-block' }} />
                                            {isApproved ? 'Approved' : isRejected ? 'Rejected' : 'Pending'}
                                        </span>
                                    </div>
                                );
                            })()}

                            <div className="row g-2 mb-3">
                                {[
                                    { label: "Date", value: formatSafeDate(selectedLeave?.date) },
                                    { label: "Leave Type", value: 'Comp Off' },
                                    { label: "Day Type", value: selectedLeave?.leave_day_type == 'half' ? 'Half Day (0.5)' : 'Full Day (1)' },
                                ].map((item) => (
                                    <div key={item.label} className="col-4">
                                        <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #EEF2F6', backgroundColor: '#FFFFFF' }}>
                                            <div style={{ fontSize: '11px', fontWeight: 500, color: '#64748B', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>{item.label}</div>
                                            <div style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A' }}>{item.value}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {(selectedLeave?.reason || selectedLeave?.admin_reason) && (
                                <div className="d-flex flex-column" style={{ gap: '10px' }}>
                                    {selectedLeave?.reason && (
                                        <div style={{ padding: '12px 14px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #EEF2F6' }}>
                                            <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748B', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Reason</div>
                                            <div style={{ fontSize: '13px', fontWeight: 500, color: '#0F172A', lineHeight: 1.5 }}>{selectedLeave.reason || '—'}</div>
                                        </div>
                                    )}
                                    {selectedLeave?.admin_reason && (
                                        <div style={{ padding: '12px 14px', borderRadius: '10px', backgroundColor: '#EAF4F8', border: '1px solid rgba(31, 116, 148, 0.16)' }}>
                                            <div style={{ fontSize: '11px', fontWeight: 600, color: '#1F7494', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Admin Note / Reason</div>
                                            <div style={{ fontSize: '13px', fontWeight: 500, color: '#0F172A', lineHeight: 1.5 }}>{selectedLeave.admin_reason || '—'}</div>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="d-flex justify-content-end pt-3 mt-3" style={{ borderTop: '1px solid #EEF2F6' }}>
                                <button type="button" className="btn btn-light" style={{ height: '38px', minWidth: '88px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }} onClick={() => { closeViewModelFunc() }}>Close</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            {
                viewModel && (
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


