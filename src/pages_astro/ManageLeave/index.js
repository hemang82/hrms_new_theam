import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../layout/Header';
import Slidebar from '../../layout/Slidebar';
import SubNavbar from '../../layout/SubNavbar';
import { updateLoanDetails, loanDetails, addDisbursementLoan, addLeaves, approvedRejectLeaves, addEmployeeLeaves } from '../../utils/api.services';
import { ExportToCSV, ExportToExcel, ExportToPdf, SWIT_DELETE, SWIT_DELETE_SUCCESS, SWIT_FAILED, TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import profile_image from '../../assets/Images/default.jpg'
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { STALE_MS, getCustomerListThunk, setLoader, getlistLeavesThunk, updateLeaveList } from '../../Store/slices/MasterSlice';
import Constatnt, { AwsFolder, Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, formatDate, formatDateDyjs, formatIndianPrice, getFileNameFromUrl, getLoanStatusObject, getLocalStorageItem, openModel, QuillContentRowWise, selectOption, selectOptionCustomer, truncateWords } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import Pagination from '../../component/Pagination';
import { AstroInputTypesEnum, DateFormat, EMPLOYEE_STATUS, InputRegex, LEAVE_TYPE_LIST, PAYMENT_STATUS, STATUS_COLORS } from '../../config/commonVariable';
import { RiUserReceivedLine } from 'react-icons/ri';
import { Controller, useForm } from 'react-hook-form';
import ThemeSelect from '../../components/ui/ThemeSelect';
import TableSkeleton from '../../components/ui/TableSkeleton';
import ExecutiveFilterBar, { SegmentedControl, StatusFilterPill } from '../../components/ui/ExecutiveFilterBar';
import EmptyState from '../../components/ui/EmptyState';
import { DatePicker, ConfigProvider } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/en'; // or your locale
import { IoAddCircleOutline } from 'react-icons/io5';
import { FiArrowRight } from 'react-icons/fi';
import { PATHS } from '../../Router/PATHS';
import { BsQuestionOctagon } from 'react-icons/bs';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import moment from 'moment';

export default function ManageCoustomer() {

    let navigat = useNavigate();
    const dispatch = useDispatch();

    const dateFormat = 'YYYY-MM-DD';

    const [totalRows, setTotalRows] = useState(0);

    const [checked, setChecked] = useState('');
    const [is_load, setis_load] = useState(false);

    const { leaveList: { data: leaves }, loadingByKey, lastFetched } = useSelector((state) => state.masterslice);
    const { customerList: { data: customerList } } = useSelector((state) => state.masterslice);
    const { customModel } = useSelector((state) => state.masterslice);
    const isLeaveLoading = (loadingByKey?.leaveList || 0) > 0;
    const [first, setFirst] = useState(0);

    const { register, handleSubmit, setValue, clearErrors, reset, watch, trigger, control, formState: { errors } } = useForm();

    const { register: register2, handleSubmit: handleSubmit2, formState: { errors: errors2 }, reset: reset2 } = useForm();

    const {
        register: registerSecond,
        handleSubmit: handleSubmitSecond,
        reset: resetSecond,
        formState: { errors: errorsSecond }
    } = useForm();

    const ALL_DOCUMENT_STATUS_LIST = [
        { key: "PAN", value: "PAN Card", color: 'text-[#6e7881]' },
        { key: "AADHAR", value: "Aadhaar Card", color: 'text-green-600' },
        { key: "PASSPORT", value: "Passport", color: 'text-[#6e7881]' },
        { key: "VOTER_ID", value: "Voter ID", color: 'text-green-600' },
        { key: "DRIVING_LICENSE", value: "Driving License", color: 'text-red-600' },
        { key: "ADDRESS_PROOF", value: "Address Proof", color: 'text-red-600' },
        { key: "BANK_STATEMENT", value: "Bank Statement", color: 'text-red-600' },
        { key: "SALARY_SLIP", value: "Salary Slip", color: 'text-red-600' },
        { key: "ITR", value: "Income Tax Return (ITR)", color: 'text-green-600' },
        { key: "FORM_16", value: "Form 16", color: 'text-green-600' },
        { key: "PROPERTY_DOCUMENTS", value: "Property Documents", color: 'text-green-600' },
    ];

    const ALLSTATUS_LIST = [
        { key: "", value: "ALL STATUS" },
        { key: 0, value: "Pending" },
        { key: 1, value: "Approved" },
        { key: 2, value: "Rejected" },
    ];

    const STATUS_CLASSES = {
        PENDING: "bg-warning text-white",
        UNDER_REVIEW: "bg-info text-white",
        ON_HOLD: "bg-warning text-white",
        APPROVED: "bg-success text-white",
        REJECTED: "bg-danger text-white",
        DISBURSED: "bg-primary text-black",
        CLOSED: "bg-secondary text-white",
        CANCELLED: "bg-danger text-white"
    };

    const TENURE_LIST = [
        { key: "6", value: "6" },
        { key: "12", value: "12" },
        { key: "24", value: "24" },
        { key: "36", value: "36" },
    ];

    const [selectedLeave, setSelecteLeave] = useState({})
    const [loading, setLoading] = useState(false);
    const [globalFilterValue, setGlobalFilterValue] = useState('');
    const debounce = useDebounce(globalFilterValue, SEARCH_DELAY);
    const [filters, setFilters] = useState({ global: { value: '' } });
    const [addLeaveModal, setAddLeave] = useState(false);
    const [actionModal, setAction] = useState(false);

    const [viewModel, setViewModel] = useState(false);

    const [selectedOption, setSelectedOption] = useState(ALLSTATUS_LIST[0]);
    const [sortField, setSortField] = useState(null);
    const [sortOrder, setSortOrder] = useState(-1);

    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [perPage, setPerPage] = useState(15);
    const [page, setPage] = useState(1);

    const [isCustom, setIsCustom] = useState(false);
    const [isProcessingCustom, setIsProcessingCustom] = useState(false);
    const [showProofImage, setShowProofImage] = useState(null);
    const [proofFileName, setProofFileName] = useState('');
    const [paymentDate, setPaymentDate] = useState(dayjs());
    const [is_loding, setIs_loading] = useState(false);

    const [updatedLeaveLeast, setupdatedLeavList] = useState(leaves);
    const [employeeStatus, setEmployeeStatus] = useState(EMPLOYEE_STATUS[0]);

    useEffect(() => {
        const lastLeave = lastFetched?.leaveList || 0;
        if (!leaves || leaves.length === 0 || Date.now() - lastLeave > STALE_MS) {
            dispatch(getlistLeavesThunk({ emp_leave_company: EMPLOYEE_STATUS[0]?.key }));
        }
        if (!customerList || customerList.length === 0) {
            dispatch(getCustomerListThunk({ emp_leave_company: EMPLOYEE_STATUS[0]?.key }));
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

        const filteredList = leaves?.filter((item) => {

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
        });
        setupdatedLeavList(filteredList);

    }, [leaves, endDate, selectedOption]);

    const handleStatus = async (data) => {
        console.log('handleStatus dataaa', data);
        setis_load(true)
        let submitData = {
            leaveId: selectedLeave?.leave_id,
            status: selectedLeave?.actionType === "approved" ? '1' : '2',
            admin_reason: data?.reason ? data?.reason : ""
        }
        approvedRejectLeaves(submitData).then((response) => {
            if (response.code == Codes.SUCCESS) {
                TOAST_SUCCESS(response?.message)
                let updatedList = leaves?.map((item) => {
                    if (selectedLeave?.leave_id === item.leave_id) {
                        return {
                            ...item,
                            status: selectedLeave?.actionType === "approved" ? '1' : '2'
                        };
                    }
                    return item;
                });
                dispatch(updateLeaveList(updatedList))
                setSelecteLeave({});
                closeActionModelFunc()
                setis_load(false)
            } else {
                TOAST_ERROR(response.message)
            }
        })
    }

    const handleDelete = (is_true) => {
        if (is_true) {
            // setis_load(true)
            dispatch(setLoader(true));
            let submitData = {
                loan_id: selectedLeave?.id,
                is_deleted: true,
            }
            // updateLoanDetails(submitData).then((response) => {
            //     if (response.status_code === Codes?.SUCCESS) {
            //         setis_load(false)
            //         const updatedList = leaves?.filter((item) => item.id !== selectedLeave?.id)
            //         dispatch(updateLoanList({
            //             ...leaves,
            //             loan_applications: updatedList
            //         }))
            //         closeModel(dispatch)
            //         dispatch(setLoader(false))
            //         TOAST_SUCCESS(response?.message);
            //     }
            // });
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

    // ----------------------------------Export Data----------------------------------

    const handleExportApiCall = async () => {
        // dispatch(setLoader(true));
        // let submitData = {
        //     search: globalFilterValue
        // }
        // const { code, data } = await exportCustomerList(submitData);
        // return { code, data }
    }

    const getInterestRateByCibil = (cibilScore, intrestDropdown = []) => {
        const validCibilScore = cibilScore != null && cibilScore !== '' && cibilScore > 0 ? cibilScore : 300;

        if (!Array.isArray(intrestDropdown) || intrestDropdown.length === 0) {
            return '';
        }

        const matchedRate = intrestDropdown.find(
            (item) => validCibilScore >= item.min_score && validCibilScore <= item.max_score
        );

        return matchedRate ? matchedRate.rate_percentage : '';
    };

    const getProcessingFeeRateByCibil = (cibilScore, processingDropdown = []) => {
        // Fallback to 300 if cibilScore is invalid
        const validCibilScore = cibilScore != null && cibilScore !== '' && cibilScore > 0 ? cibilScore : 0;

        console.log('validCibilScorevalidCibilScore', validCibilScore);

        if (!Array.isArray(processingDropdown) || processingDropdown.length === 0) {
            return '';
        }

        const matchedRate = processingDropdown.find(
            (item) => validCibilScore >= item.min_score && validCibilScore <= item.max_score
        );

        return matchedRate ? matchedRate.min_fee_percent : '';
    };

    const onPageChange = (Data) => {
        setPage(Data)
    }

    const onSubmitData = async (data) => {
        dispatch(setLoader(true))
        let sendRequest = {
            balance: data[AstroInputTypesEnum?.LEAVE_BALANCE],
            employee_id: data[AstroInputTypesEnum?.EMPLOYEE],
            leave_type: data[AstroInputTypesEnum?.LEAVE_TYPE],
        };
        addEmployeeLeaves(sendRequest).then((response) => {
            if (response?.code == Codes.SUCCESS) {
                reset()
                TOAST_SUCCESS(response?.message);
                closeLeaveModelFunc()
                dispatch(setLoader(false))
                dispatch(getlistLeavesThunk({}))
            } else {
                dispatch(setLoader(false))
                TOAST_ERROR(response?.message)
            }
        })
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

    const openLeaveModelFunc = () => {
        setAddLeave(true)
    }

    const closeLeaveModelFunc = () => {
        setAddLeave(false)
    }

    const openViewModelFunc = (data) => {
        setSelecteLeave(data);
        setViewModel(true)
    }

    const closeViewModelFunc = () => {
        setViewModel(false)
        setSelecteLeave({});
    }

    const funcStatusChange = (rowData) => {
        openLeaveModelFunc()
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

    const onChangeApiCalling = async (data) => {
        try {
            const request = {
                emp_leave_company: data?.key,
            };
            await dispatch(getlistLeavesThunk(request));
        } finally {
        }
    };

    return (
        <>
            <div className="container-fluid mw-100">
                <SubNavbar title={"Leave List"} header={'Leave List'} />

                <div className="widget-content searchable-container list">
                    {/* Executive Two-Row Filter Bar (Option B Desktop / Option C Mobile) */}
                    <ExecutiveFilterBar
                        searchValue={globalFilterValue}
                        onSearchChange={(e) => { setFirst(0); onGlobalFilterChange(e); }}
                        onSearchClear={() => { setFirst(0); onGlobalFilterChange({ target: { value: '' } }); }}
                        searchPlaceholder="Search employee or leave type..."
                        actions={
                            <>
                                <button
                                    type="button"
                                    className="btn d-inline-flex align-items-center justify-content-center"
                                    title="Add Leave Balance"
                                    style={{ height: '40px', padding: '0 13px', borderRadius: '10px', backgroundColor: '#EAF4F8', border: '1px solid #1F7494', color: '#1F7494', fontSize: '12.5px', fontWeight: 600, gap: '6px', whiteSpace: 'nowrap' }}
                                    onClick={() => { funcStatusChange(); }}
                                >
                                    <IoAddCircleOutline size={16} />
                                    <span>Add Balance</span>
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-primary d-inline-flex align-items-center justify-content-center"
                                    style={{ height: '40px', padding: '0 14px', borderRadius: '10px', fontSize: '12.5px', gap: '6px', whiteSpace: 'nowrap' }}
                                    onClick={() => { navigat(PATHS?.ADD_LEAVE); }}
                                >
                                    <IoAddCircleOutline size={17} />
                                    <span>Add Leave</span>
                                </button>
                            </>
                        }
                        filters={
                            <>
                                <SegmentedControl
                                    ariaLabel="Leave status filter"
                                    options={[
                                        { key: '', label: 'All Status' },
                                        { key: '0', label: 'Pending', dotColor: '#D97706', activeTone: 'amber' },
                                        { key: '1', label: 'Approved', dotColor: '#059669', activeTone: 'emerald' },
                                        { key: '2', label: 'Rejected', dotColor: '#DC2626', activeTone: 'rose' },
                                    ]}
                                    value={String(selectedOption?.key ?? '')}
                                    onChange={(opt) => {
                                        const matched = ALLSTATUS_LIST.find((o) => String(o.key) === String(opt.key)) || ALLSTATUS_LIST[0];
                                        setFirst(0);
                                        handleSelect(matched);
                                    }}
                                />

                                <StatusFilterPill
                                    options={EMPLOYEE_STATUS}
                                    selected={employeeStatus}
                                    onSelect={(option) => {
                                        setFirst(0);
                                        onChangeApiCalling(option);
                                        setEmployeeStatus(option);
                                    }}
                                />

                                <div className="d-flex align-items-center" style={{ gap: '6px' }}>
                                    <DatePicker className="custom-datepicker" format={DateFormat?.DATE_FORMAT} value={startDate} placeholder="Start Date" style={{ height: '40px', minHeight: '40px', width: '124px', borderRadius: '10px', backgroundColor: '#FFFFFF' }} onChange={(date) => { setStartDate(date); setEndDate(null); }} />
                                    <FiArrowRight size={13} color="#94A3B8" aria-hidden="true" style={{ flexShrink: 0 }} />
                                    <DatePicker className="custom-datepicker" format={DateFormat?.DATE_FORMAT} value={endDate} placeholder="End Date" style={{ height: '40px', minHeight: '40px', width: '124px', borderRadius: '10px', backgroundColor: '#FFFFFF' }} onChange={(date) => { setEndDate(date); setFirst(0); setPage(1); }} disabled={!startDate} disabledDate={disabledEndDate} />
                                </div>
                            </>
                        }
                        chips={[
                            {
                                key: 'emp_status',
                                label: employeeStatus?.value || 'Active',
                                tone: employeeStatus?.key === '1' ? 'red' : 'green',
                                dotColor: employeeStatus?.key === '1' ? '#DC2626' : '#059669',
                            },
                            ...(selectedOption?.key !== '' && selectedOption?.key !== undefined
                                ? [{
                                    key: 'leave_status',
                                    label: selectedOption.value,
                                    tone: 'teal',
                                    onRemove: () => { setFirst(0); handleSelect(ALLSTATUS_LIST[0]); },
                                }]
                                : []),
                            ...(startDate && endDate
                                ? [{
                                    key: 'range',
                                    label: `${dayjs(startDate).format('DD MMM')} – ${dayjs(endDate).format('DD MMM')}`,
                                    tone: 'teal',
                                    onRemove: () => { setStartDate(null); setEndDate(null); setFirst(0); },
                                }]
                                : []),
                        ]}
                        activeFilterCount={
                            (selectedOption?.key !== '' && selectedOption?.key !== undefined ? 1 : 0) +
                            (employeeStatus?.key === '1' ? 1 : 0) +
                            (startDate && endDate ? 1 : 0)
                        }
                        onClearAll={() => {
                            setStartDate(null);
                            setEndDate(null);
                            setFirst(0);
                            handleSelect(ALLSTATUS_LIST[0]);
                            setEmployeeStatus(EMPLOYEE_STATUS[0]);
                            onChangeApiCalling(EMPLOYEE_STATUS[0]);
                        }}
                    />

                    {/* Mobile Cards (< 768px) */}
                    <div className="d-md-none d-flex flex-column" style={{ gap: '12px' }}>
                        {(loading || isLeaveLoading) && (!updatedLeaveLeast || updatedLeaveLeast.length === 0) ? (
                            <TableSkeleton variant="cards" rows={4} withAvatar cardBadge cardActionsCount={3} />
                        ) : updatedLeaveLeast?.length > 0 ? (
                            updatedLeaveLeast.map((rowData, idx) => {
                                const nameStr = rowData?.name || '-';
                                const initials = nameStr === '-' ? '?' : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
                                const isCancel = rowData?.user_status == 3;
                                const isApproved = !isCancel && rowData?.status == 1;
                                const isRejected = !isCancel && rowData?.status == 2;
                                return (
                                    <div key={rowData?.id || idx} className="hrms-card" style={{ padding: '14px', borderRadius: '12px' }}>
                                        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                                            <div className="d-flex align-items-center" style={{ gap: '10px', minWidth: 0 }}>
                                                <span className="d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: '34px', height: '34px', backgroundColor: '#EAF4F8', color: '#1F7494', fontSize: '12px', fontWeight: 600, flexShrink: 0 }}>{initials}</span>
                                                <div style={{ minWidth: 0 }}>
                                                    <div className="text-truncate" style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>{nameStr}</div>
                                                    <div style={{ fontSize: '11.5px', color: '#64748B' }}>{formatDate(rowData.start_date, DateFormat?.DATE_FORMAT) || '-'} – {formatDate(rowData.end_date, DateFormat?.DATE_FORMAT) || '-'}</div>
                                                </div>
                                            </div>
                                            <span className={`badge status_font ${isCancel || isRejected ? 'status-danger' : isApproved ? 'status-success' : 'status-warning'}`}>
                                                <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: isCancel || isRejected ? '#DC2626' : isApproved ? '#059669' : '#D97706', display: 'inline-block' }} />
                                                {isCancel ? 'Cancel' : isApproved ? 'Approved' : isRejected ? 'Rejected' : 'Pending'}
                                            </span>
                                        </div>
                                        <div className="d-flex align-items-center justify-content-between pt-2" style={{ borderTop: '1px solid #F1F5F9', fontSize: '12px', color: '#475569' }}>
                                            <span>{rowData?.leave_type || '-'} · <strong style={{ color: '#0F172A' }}>{rowData?.days || '-'} day</strong></span>
                                            <div className="d-flex align-items-center" style={{ gap: '6px' }}>
                                                <button type="button" className="btn btn-light btn-sm" onClick={() => openViewModelFunc(rowData)} style={{ height: '28px', padding: '0 10px', borderRadius: '7px', fontSize: '11px' }}>View</button>
                                                {getLocalStorageItem(Constatnt?.ROLE_KEY) == Constatnt?.ADMIN && rowData?.status == 0 && !isCancel && (
                                                    <>
                                                        <button type="button" className="btn-approve-solid" onClick={() => openActionModelFunc(rowData, 'approved')} style={{ height: '28px', padding: '0 10px', fontSize: '11.5px' }}>
                                                            <i className="ti ti-check" style={{ fontSize: '13px' }} />Approve
                                                        </button>
                                                        <button type="button" className="btn-reject-outline" onClick={() => openActionModelFunc(rowData, 'cancel')} style={{ height: '28px', padding: '0 10px', fontSize: '11.5px' }}>
                                                            <i className="ti ti-x" style={{ fontSize: '13px' }} />Reject
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="hrms-card text-center" style={{ padding: '32px', color: '#64748B', fontSize: '13.5px' }}>Leave Not Found.</div>
                        )}
                    </div>

                    {/* Desktop DataTable (Figma 33:2) */}
                    <div className="d-none d-md-block">
                        {(loading || isLeaveLoading) && (!updatedLeaveLeast || updatedLeaveLeast.length === 0) ? (
                            <TableSkeleton
                                variant="table"
                                rows={6}
                                schema={['avatar', 'text', 'date', 'compact', 'date', 'pill', 'actions']}
                                actionsCount={3}
                            />
                        ) : (
                            <div className="card p-0 overflow-hidden">
                                <div className="table-responsive">
                                    <DataTable
                                        value={updatedLeaveLeast?.length > 0 ? updatedLeaveLeast : []}
                                        paginator
                                        first={first}
                                        rows={perPage}
                                        onPage={(e) => setFirst(e.first)}
                                        globalFilter={globalFilterValue}
                                        globalFilterFields={['name', 'show_employee_id', 'leave_type']}
                                        sortField={sortField}
                                        sortOrder={sortOrder}
                                        onSort={handleSort}
                                        currentPageReportTemplate='Showing {first} to {last} of {totalRecords} leaves'
                                        paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink"
                                        paginatorLeft={
                                            <div className="d-inline-flex align-items-center" style={{ gap: '8px', marginRight: '14px' }}>
                                                <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#64748B', whiteSpace: 'nowrap' }}>Rows:</span>
                                                <div style={{ width: '76px' }}>
                                                    <ThemeSelect value={String(perPage)} onChange={(e) => { setPerPage(Number(e.target.value)); setFirst(0); }} style={{ minHeight: '32px', height: '32px', padding: '0 10px', fontSize: '12.5px', borderRadius: '8px' }}>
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
                                                title="No leave entries found"
                                                description="Try adjusting your leave status, employee status, or date range."
                                                onReset={() => {
                                                    setStartDate(null);
                                                    setEndDate(null);
                                                    setFirst(0);
                                                    handleSelect(ALLSTATUS_LIST[0]);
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
                                            style={{ minWidth: '15rem', textTransform: 'capitalize' }}
                                            body={(rowData) => {
                                                const nameStr = rowData?.name || '-';
                                                const initials = nameStr === '-' ? '?' : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
                                                return (
                                                    <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                                                        <span className="d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: '32px', height: '32px', backgroundColor: '#EAF4F8', color: '#1F7494', fontSize: '11.5px', fontWeight: 600, flexShrink: 0 }}>{initials}</span>
                                                        <div>
                                                            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>{truncateWords(nameStr)}</div>
                                                            <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B' }}>{rowData?.show_employee_id || '-'}</div>
                                                        </div>
                                                    </div>
                                                );
                                            }}
                                        />
                                        <Column field="leave_type" header="Leave Type" style={{ minWidth: '7.5rem', whiteSpace: 'nowrap', textTransform: 'capitalize' }} body={(rowData) => <span style={{ fontWeight: 600, color: '#0F172A' }}>{rowData?.leave_type || '-'}</span>} />
                                        <Column field="start_date" header="Dates" sortable style={{ minWidth: '12rem', whiteSpace: 'nowrap' }} body={(rowData) => <span style={{ color: '#334155', fontSize: '12.5px' }}>{formatDate(rowData.start_date, DateFormat?.DATE_FORMAT) || '-'} – {formatDate(rowData.end_date, DateFormat?.DATE_FORMAT) || '-'}</span>} />
                                        <Column field="days" header="Days" style={{ minWidth: '5rem', whiteSpace: 'nowrap' }} body={(rowData) => <span style={{ fontWeight: 600, color: '#0F172A' }}>{rowData?.days || '-'}</span>} />
                                        <Column field="created_at" header="Request Date" style={{ minWidth: '8.5rem', whiteSpace: 'nowrap' }} body={(rowData) => <span style={{ color: '#475569', fontSize: '12.5px' }}>{formatDate(rowData.created_at, DateFormat?.DATE_FORMAT) || '-'}</span>} />
                                        <Column field="is_active" header="Status" style={{ minWidth: '8rem', whiteSpace: 'nowrap' }} body={(rowData) => {
                                            const isCancel = rowData?.user_status == 3;
                                            const isApproved = !isCancel && rowData?.status == 1;
                                            const isRejected = !isCancel && rowData?.status == 2;
                                            return (
                                                <span className={`badge status_font ${isCancel || isRejected ? 'status-danger' : isApproved ? 'status-success' : 'status-warning'}`}>
                                                    <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: isCancel || isRejected ? '#DC2626' : isApproved ? '#059669' : '#D97706', display: 'inline-block' }} />
                                                    {isCancel ? 'Cancel' : isApproved ? 'Approved' : isRejected ? 'Rejected' : 'Pending'}
                                                </span>
                                            );
                                        }} />
                                        <Column field="actions" header="Actions" style={{ minWidth: '14rem', whiteSpace: 'nowrap' }} body={(rowData) => (
                                            <div className="d-inline-flex align-items-center" style={{ gap: '6px' }}>
                                                <div className="action-btn">
                                                    <a className="cursor_pointer" onClick={() => openViewModelFunc(rowData)} title="View Details"><i className="ti ti-eye" /></a>
                                                </div>
                                                {getLocalStorageItem(Constatnt?.ROLE_KEY) == Constatnt?.ADMIN && (
                                                    rowData?.status == 0 && rowData?.user_status != 3 ? (
                                                        <>
                                                            <button type="button" className="btn-approve-solid" onClick={() => openActionModelFunc(rowData, 'approved')}>
                                                                <i className="ti ti-check" style={{ fontSize: '13px' }} />Approve
                                                            </button>
                                                            <button type="button" className="btn-reject-outline" onClick={() => openActionModelFunc(rowData, 'cancel')}>
                                                                <i className="ti ti-x" style={{ fontSize: '13px' }} />Reject
                                                            </button>
                                                        </>
                                                    ) : rowData?.status == 1 ? (
                                                        <button type="button" className="btn-reject-outline" onClick={() => openActionModelFunc(rowData, 'cancel')}>
                                                            <i className="ti ti-x" style={{ fontSize: '13px' }} />Cancel
                                                        </button>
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

            <div className={`modal custom-modal ${addLeaveModal ? "fade show d-block" : "d-none"}`}
                id="addLeaveBalanceModal" tabIndex={-1} role="dialog" aria-labelledby="addLeaveBalanceModalTitle" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '500px' }}>
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h6 className="modal-title mb-1" id="addLeaveBalanceModalTitle" style={{ color: '#FFFFFF', fontSize: '16px', fontWeight: 600 }}>
                                    Add Leave Balance
                                </h6>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    Credit casual or comp off balance for an employee
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeLeaveModelFunc() }} />
                        </div>

                        <div className="modal-body" style={{ padding: '20px 22px' }}>
                            <form onSubmit={handleSubmit(onSubmitData)}>
                                <div className="row g-3">
                                    <div className="col-12 col-md-6">
                                        <label htmlFor="payment_status" className="form-label" style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                                            Select Employee<span className="text-danger ms-1">*</span>
                                        </label>
                                        <Controller
                                            name={AstroInputTypesEnum.EMPLOYEE}
                                            control={control}
                                            rules={{ required: "Select employee" }}
                                            render={({ field }) => (
                                                <ThemeSelect
                                                    name={field.name}
                                                    value={field.value ?? ''}
                                                    onChange={field.onChange}
                                                    onBlur={field.onBlur}
                                                    placeholder="Select employee"
                                                    isInvalid={Boolean(errors[AstroInputTypesEnum.EMPLOYEE])}
                                                >
                                                    {selectOptionCustomer(customerList)}
                                                </ThemeSelect>
                                            )}
                                        />
                                        {errors[AstroInputTypesEnum.EMPLOYEE]?.message && (
                                            <div className="errorc ps-1 pt-1">{errors[AstroInputTypesEnum.EMPLOYEE]?.message}</div>
                                        )}
                                    </div>

                                    <div className="col-12 col-md-6">
                                        <label htmlFor="leave_type_bal" className="form-label" style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                                            Leave Type<span className="text-danger ms-1">*</span>
                                        </label>
                                        <Controller
                                            name={AstroInputTypesEnum.LEAVE_TYPE}
                                            control={control}
                                            rules={{ required: "Select leave type" }}
                                            render={({ field }) => (
                                                <ThemeSelect
                                                    name={field.name}
                                                    value={field.value ?? ''}
                                                    onChange={field.onChange}
                                                    onBlur={field.onBlur}
                                                    placeholder="Select type"
                                                    isInvalid={Boolean(errors[AstroInputTypesEnum.LEAVE_TYPE])}
                                                >
                                                    {selectOption(LEAVE_TYPE_LIST)}
                                                </ThemeSelect>
                                            )}
                                        />
                                        {errors[AstroInputTypesEnum.LEAVE_TYPE]?.message && (
                                            <div className="errorc ps-1 pt-1">{errors[AstroInputTypesEnum.LEAVE_TYPE]?.message}</div>
                                        )}
                                    </div>

                                    <div className="col-12">
                                        <label htmlFor="leave_bal_input" className="form-label" style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                                            Leave Balance<span className="text-danger ms-1">*</span>
                                        </label>
                                        <input
                                            id="leave_bal_input"
                                            type="number"
                                            step="0.01"
                                            className="form-control"
                                            placeholder="Enter leave balance (e.g. 1 or 0.5)"
                                            autoComplete="off"
                                            style={{ height: '42px', borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '13px' }}
                                            {...register(AstroInputTypesEnum.LEAVE_BALANCE, { required: "Enter leave balance" })}
                                        />
                                        {errors[AstroInputTypesEnum.LEAVE_BALANCE]?.message && (
                                            <div className="errorc ps-1 pt-1">{errors[AstroInputTypesEnum.LEAVE_BALANCE]?.message}</div>
                                        )}
                                    </div>
                                </div>

                                <div className="d-flex justify-content-end align-items-center pt-3 mt-3" style={{ borderTop: '1px solid #EEF2F6', gap: '10px' }}>
                                    <button type="button" className="btn btn-light" style={{ height: '40px', minWidth: '92px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }} onClick={() => { closeLeaveModelFunc() }}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" style={{ height: '40px', minWidth: '132px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }}>Save Balance</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
            {
                addLeaveModal && (
                    <div className="modal-backdrop fade show"></div>
                )
            }

            <div className={`modal custom-modal ${actionModal ? "fade show d-block" : "d-none"}`}
                id="leaveActionModal" tabIndex={-1} role="dialog" aria-labelledby="leaveActionModalTitle" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '460px' }}>
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h6 className="modal-title mb-0" id="leaveActionModalTitle" style={{ color: '#FFFFFF', fontSize: '16px', fontWeight: 600 }}>
                                    {selectedLeave?.actionType === "approved" ? 'Approve Leave' : "Rejection Reason"}
                                </h6>
                            </div>
                            <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeActionModelFunc() }} />
                        </div>
                        <div className="modal-body" style={{ padding: '22px' }}>
                            <form onSubmit={handleSubmit2(handleStatus)}>
                                {selectedLeave?.actionType === "approved" ? (
                                    <div className="text-center py-2">
                                        <div
                                            className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
                                            style={{ width: '56px', height: '56px', backgroundColor: '#EAF4F8', color: '#1F7494' }}
                                        >
                                            <BsQuestionOctagon size={26} />
                                        </div>
                                        <h6 style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A', marginBottom: '6px' }}>
                                            Confirm Leave Approval
                                        </h6>
                                        <p style={{ fontSize: '13px', color: '#64748B', marginBottom: 0 }}>
                                            Are you sure you want to approve this leave request?
                                        </p>
                                    </div>
                                ) : (
                                    <div>
                                        <label htmlFor="reason" className="form-label" style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                                            Reason<span className="text-danger ms-1">*</span>
                                        </label>
                                        <textarea
                                            id="reason"
                                            className="form-control"
                                            placeholder="Enter rejection / cancel reason"
                                            rows={3}
                                            style={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '13px' }}
                                            {...register2(AstroInputTypesEnum.REASON, { required: "Enter reason" })}
                                        />
                                        {errors2[AstroInputTypesEnum.REASON]?.message && (
                                            <div className="errorc ps-1 pt-1">{errors2[AstroInputTypesEnum.REASON]?.message}</div>
                                        )}
                                    </div>
                                )}
                                <div className="d-flex justify-content-end align-items-center pt-3 mt-3" style={{ borderTop: '1px solid #EEF2F6', gap: '10px' }}>
                                    <button type="button" className="btn btn-light" style={{ height: '38px', minWidth: '88px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }} onClick={() => { closeActionModelFunc() }}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" style={{ height: '38px', minWidth: '130px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }}>
                                        {selectedLeave?.actionType === "approved" ? 'Yes, Approve' : 'Submit'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
            {
                actionModal && (
                    <div className="modal-backdrop fade show"></div>
                )
            }

            <div className={`modal custom-modal ${viewModel ? "fade show d-block" : "d-none"}`}
                id="leaveDetailsModal" tabIndex={-1} role="dialog" aria-labelledby="leaveDetailsModalTitle" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '520px' }}>
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h6 className="modal-title mb-1" id="leaveDetailsModalTitle" style={{ color: '#FFFFFF', fontSize: '16px', fontWeight: 600 }}>
                                    Leave Details
                                </h6>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    {selectedLeave?.name ? `${selectedLeave.name} · ` : ''}{selectedLeave?.leave_type ? String(selectedLeave.leave_type).toUpperCase() : 'Leave Entry'}
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeViewModelFunc() }} />
                        </div>
                        <div className="modal-body" style={{ padding: '20px 22px' }}>
                            {(() => {
                                const nameStr = selectedLeave?.name || '-';
                                const initials = nameStr === '-' ? '?' : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
                                const isCancel = selectedLeave?.user_status == 3;
                                const isApproved = !isCancel && selectedLeave?.status == 1;
                                const isRejected = !isCancel && selectedLeave?.status == 2;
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
                                                    {selectedLeave?.show_employee_id || 'Employee'} · Requested {selectedLeave?.created_at ? formatDate(selectedLeave.created_at, DateFormat?.DATE_FORMAT) : '-'}
                                                </div>
                                            </div>
                                        </div>
                                        <span className={`badge status_font ${isCancel || isRejected ? 'status-danger' : isApproved ? 'status-success' : 'status-warning'}`}>
                                            <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: isCancel || isRejected ? '#DC2626' : isApproved ? '#059669' : '#D97706', display: 'inline-block' }} />
                                            {isCancel ? 'Cancel' : isApproved ? 'Approved' : isRejected ? 'Rejected' : 'Pending'}
                                        </span>
                                    </div>
                                );
                            })()}

                            <div className="row g-2 mb-3">
                                {[
                                    { label: "Leave Type", value: selectedLeave?.leave_type || '—', capitalize: true },
                                    { label: "Days", value: selectedLeave?.days ? `${selectedLeave.days} Day${Number(selectedLeave.days) === 1 ? '' : 's'}` : '—' },
                                    { label: "Start Date", value: selectedLeave?.start_date ? formatDate(selectedLeave.start_date, DateFormat?.DATE_FORMAT) : '—' },
                                    { label: "End Date", value: selectedLeave?.end_date ? formatDate(selectedLeave.end_date, DateFormat?.DATE_FORMAT) : '—' },
                                ].map((item) => (
                                    <div key={item.label} className="col-6">
                                        <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #EEF2F6', backgroundColor: '#FFFFFF' }}>
                                            <div style={{ fontSize: '11px', fontWeight: 500, color: '#64748B', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>{item.label}</div>
                                            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A', textTransform: item.capitalize ? 'capitalize' : 'none' }}>{item.value}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {(selectedLeave?.reason || selectedLeave?.admin_reason) && (
                                <div className="d-flex flex-column" style={{ gap: '10px' }}>
                                    {selectedLeave?.reason && (
                                        <div className="hrms-reason-box" style={{ padding: '12px 14px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #EEF2F6' }}>
                                            <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748B', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Employee Reason</div>
                                            <div>{QuillContentRowWise(selectedLeave.reason || '-')}</div>
                                        </div>
                                    )}
                                    {selectedLeave?.admin_reason && (
                                        <div className="hrms-reason-box" style={{ padding: '12px 14px', borderRadius: '10px', backgroundColor: '#EAF4F8', border: '1px solid rgba(31, 116, 148, 0.16)' }}>
                                            <div style={{ fontSize: '11px', fontWeight: 600, color: '#1F7494', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Admin Note / Reason</div>
                                            <div>{QuillContentRowWise(selectedLeave.admin_reason || '-')}</div>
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


