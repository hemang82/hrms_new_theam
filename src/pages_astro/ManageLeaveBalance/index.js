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
import { STALE_MS, getCustomerListThunk, setLoader, getlistLeavesThunk, updateLeaveList, getEmpLeaveBalanceListThunk, updateLeaveBalanceList } from '../../Store/slices/MasterSlice';
import Constatnt, { AwsFolder, Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, formatDate, formatDateDyjs, formatIndianPrice, getFileNameFromUrl, getLoanStatusObject, openModel, selectOption, selectOptionCustomer, truncateWords } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import Pagination from '../../component/Pagination';
import { AstroInputTypesEnum, DateFormat, EMPLOYEE_STATUS, InputRegex, LEAVE_TYPE_LIST, PAYMENT_STATUS, STATUS_COLORS } from '../../config/commonVariable';
import { RiUserReceivedLine } from 'react-icons/ri';
import { Controller, useForm } from 'react-hook-form';
import ThemeSelect from '../../components/ui/ThemeSelect';
import TableSkeleton from '../../components/ui/TableSkeleton';
import ExecutiveFilterBar, { StatusFilterPill } from '../../components/ui/ExecutiveFilterBar';
import EmptyState from '../../components/ui/EmptyState';
import { DatePicker, ConfigProvider } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/en'; // or your locale
import { IoAddCircleOutline } from 'react-icons/io5';
import { PATHS } from '../../Router/PATHS';
import { BsQuestionOctagon } from 'react-icons/bs';

export default function ManageLeaveBalance() {

    let navigat = useNavigate();
    const dispatch = useDispatch();

    const dateFormat = 'YYYY-MM-DD';

    const [totalRows, setTotalRows] = useState(0);

    const [checked, setChecked] = useState('');
    const [is_load, setis_load] = useState(false);

    const { empLeaveBalanceList: { data: empLeaveBalanceList }, loadingByKey, lastFetched } = useSelector((state) => state.masterslice);
    const { customerList: { data: customerList } } = useSelector((state) => state.masterslice);
    const { customModel } = useSelector((state) => state.masterslice);
    const isBalanceLoading = (loadingByKey?.empLeaveBalanceList || 0) > 0;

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

    const [selectedOption, setSelectedOption] = useState(ALLSTATUS_LIST[0]);
    const [sortField, setSortField] = useState(null);
    const [sortOrder, setSortOrder] = useState(-1);

    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [perPage, setPerPage] = useState(15);
    const [first, setFirst] = useState(0);
    const [page, setPage] = useState(1);

    const [isCustom, setIsCustom] = useState(false);
    const [isProcessingCustom, setIsProcessingCustom] = useState(false);
    const [showProofImage, setShowProofImage] = useState(null);
    const [proofFileName, setProofFileName] = useState('');
    const [paymentDate, setPaymentDate] = useState(dayjs());
    const [is_loding, setIs_loading] = useState(false);
    const [updatedLeaveLeast, setupdatedLeavList] = useState(empLeaveBalanceList);
    const [employeeStatus, setEmployeeStatus] = useState(EMPLOYEE_STATUS[0]);


    useEffect(() => {
        const last = lastFetched?.empLeaveBalanceList || 0;
        if (!empLeaveBalanceList || empLeaveBalanceList.length === 0 || Date.now() - last > STALE_MS) {
            const request = {
                emp_leave_company: employeeStatus?.key,
            };
            dispatch(getEmpLeaveBalanceListThunk(request));
        }
        if (!customerList || customerList.length === 0) {
            dispatch(getCustomerListThunk({ emp_leave_company: EMPLOYEE_STATUS[0]?.key }));
        }
        setSelectedOption({});
    }, []);

    // useEffect(() => {
    //     dispatch(setLoader(true));
    //     let request = {
    //         // page: page,
    //         // search: globalFilterValue,
    //         // status_filter: selectedOption?.key,
    //         // order_by: sortField,
    //         // order_direction: sortOrder === 1 ? 'asc' : 'desc',
    //         start_date: startDate ? formatDateDyjs(startDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
    //         end_date: endDate ? formatDateDyjs(endDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
    //         status: selectedOption?.key || ""
    //         // limit: perPage,
    //         // offset: page
    //     };
    //     console.log('request', request);
    //     let filteredList = leaves?.filter((item) => item.status == request?.status);
    //     setupdatedLeavList(filteredList)
    //     // dispatch(updateLeaveList(filteredList))
    //     dispatch(setLoader(false));
    // }, [page, selectedOption, sortField, sortOrder, endDate, perPage, page]);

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

        const filteredList = empLeaveBalanceList?.filter((item) => {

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
    }, [empLeaveBalanceList, endDate, selectedOption]);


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
                let updatedList = empLeaveBalanceList?.map((item) => {
                    if (data[AstroInputTypesEnum?.EMPLOYEE] == item.id) {
                        return {
                            ...item,
                            casual: data[AstroInputTypesEnum?.LEAVE_TYPE] == "casual" ? Number(item?.casual || 0) + Number(data[AstroInputTypesEnum?.LEAVE_BALANCE] || 0) : item?.casual,
                            compoff: data[AstroInputTypesEnum?.LEAVE_TYPE] == "compoff" ? Number(item?.compoff || 0) + Number(data[AstroInputTypesEnum?.LEAVE_BALANCE] || 0) : item?.compoff,
                            total_balance: Number(item?.total_balance || 0) + Number(data[AstroInputTypesEnum?.LEAVE_BALANCE] || 0),
                        };
                    }
                    return item;
                });
                dispatch(updateLeaveBalanceList(updatedList))
                reset()
                TOAST_SUCCESS(response?.message);
                closeLeaveModelFunc()
                dispatch(setLoader(false))
            } else {
                TOAST_ERROR(response?.message)
                dispatch(setLoader(false))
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

    const funcStatusChange = (rowData) => {
        openLeaveModelFunc()
        // setIs_loading(true)
        // loanDetails({ loan_id: rowData?.id }).then((response) => {
        //     if (response?.status_code === Codes.SUCCESS) {
        //         let responseDetails = response?.data?.loan_application;
        //         if (!responseDetails?.aadhaar_verified) {
        //             SWIT_FAILED("Aadhaar card verification is pending.");
        //         } else if (responseDetails?.status === "DISBURSED") {
        //             return
        //         } else if (responseDetails?.status === "DISBURSEMENT_APPROVAL_PENDING") {
        //             const bankDetails = responseDetails?.bank_accounts[0]
        //             const approvalDetails = responseDetails?.approval_details[0]
        //             const disbursementDetails = responseDetails?.loan_disbursement[0]
        //             setSelecteLoan(responseDetails)
        //             // if (responseDetails?.status === "DISBURSED") {

        //             //     if (disbursementDetails?.payment_type === "BANK_TRANSFER") {
        //             //         setValue('bank_name', disbursementDetails?.bank_name)
        //             //         setValue('account_number', disbursementDetails?.account_number)
        //             //         setValue('ifsc_code', disbursementDetails?.ifsc_code)
        //             //         setValue('account_holder_name', disbursementDetails?.account_holder_name)
        //             //     }
        //             //     else if (disbursementDetails?.payment_type === "UPI") {
        //             //         setValue('upi_id', disbursementDetails?.upi_id)
        //             //         setValue('transaction_id', disbursementDetails?.transaction_id)
        //             //     }
        //             //     else if (disbursementDetails?.payment_type === "CHEQUE") {
        //             //         setValue('cheque_number', disbursementDetails?.cheque_number)
        //             //     }
        //             //     setValue('approved_amount', Number(disbursementDetails?.transferred_amount || 0).toFixed(2))
        //             //     setValue('payment_status', PAYMENT_STATUS.find(item => item.key === disbursementDetails?.payment_type)?.key)
        //             //     setProofFileName(getFileNameFromUrl(disbursementDetails?.payment_file))
        //             //     setShowProofImage(disbursementDetails?.payment_file)
        //             //     setPaymentDate(dayjs(disbursementDetails?.payment_date))
        //             //     //  setPaymentDate(dayjs(disbursementDetails?.payment_date).format("YYYY-MM-DD HH:mm:ss"));
        //             // } else {
        //             setValue('payment_status', PAYMENT_STATUS.find(item => item.key === "BANK_TRANSFER")?.key)
        //             setValue('approved_amount', Number(approvalDetails?.disbursed_amount || 0).toFixed(2))
        //             setValue('bank_name', bankDetails?.bank_name)
        //             setValue('account_number', bankDetails?.account_number)
        //             setValue('ifsc_code', bankDetails?.ifsc_code)
        //             setValue('account_holder_name', bankDetails?.account_holder_name)
        //             // }
        //             setIs_loading(false)
        //             setStatusModal(true)
        //         }
        //     } else {
        //         setIs_loading(false)
        //     }
        // })
    }

    const changeStatusFunction = (data) => {
        setValue('payment_status', PAYMENT_STATUS.find(item => item.key === data)?.key)
        const statusExists = selectedLeave?.status === data;
        setValue('remarks', statusExists ? selectedLeave?.remarks : '')
        const bankDetails = selectedLeave?.bank_accounts[0]
        const approvalDetails = selectedLeave?.approval_details[0]
        // setValue('payment_status', PAYMENT_STATUS.find(item => item.key === "BANK_TRANSFER")?.key)
        setValue('approved_amount', Number(approvalDetails?.disbursed_amount || 0).toFixed(2))
        setValue('bank_name', bankDetails?.bank_name)
        setValue('account_number', bankDetails?.account_number)
        setValue('ifsc_code', bankDetails?.ifsc_code)
        setValue('account_holder_name', bankDetails?.account_holder_name)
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

    const handleProofImageChange = (e) => {
        const image = e.target.files[0]
        setShowProofImage(image)
        setProofFileName(image?.name)
        clearErrors('proof_image');
    };

    const onChangeApiCalling = async (data) => {
        try {
            const request = {
                emp_leave_company: data?.key,
            };
            await dispatch(getEmpLeaveBalanceListThunk(request));
        } finally {
        }
    };
    return (
        <>
            {/* <Slidebar /> */}
            {/* <div className="body-wrapper"> */}
            {/* <Header /> */}

            <div className="container-fluid mw-100">
                <SubNavbar title={"Leave Balance List"} header={'Leave Balance List'} />

                <div className="widget-content searchable-container list">
                    {/* Executive Filter Bar (Option B Desktop / Option C Mobile) */}
                    <ExecutiveFilterBar
                        searchValue={globalFilterValue}
                        onSearchChange={(e) => { setFirst(0); onGlobalFilterChange(e); }}
                        onSearchClear={() => { setFirst(0); onGlobalFilterChange({ target: { value: '' } }); }}
                        searchPlaceholder="Search leave balance..."
                        actions={
                            <>
                                <StatusFilterPill
                                    options={EMPLOYEE_STATUS}
                                    selected={employeeStatus}
                                    onSelect={(option) => {
                                        setFirst(0);
                                        onChangeApiCalling(option);
                                        setEmployeeStatus(option);
                                    }}
                                />
                                <button
                                    type="button"
                                    id="btn-add-contact"
                                    className="btn btn-primary d-inline-flex align-items-center justify-content-center"
                                    style={{ height: '40px', padding: '0 16px', fontSize: '12.5px', gap: '6px', whiteSpace: 'nowrap' }}
                                    onClick={() => { funcStatusChange(); }}
                                >
                                    <IoAddCircleOutline size={17} />
                                    <span>Add Balance</span>
                                </button>
                            </>
                        }
                        chips={[
                            {
                                key: 'status',
                                label: employeeStatus?.value || 'Active',
                                tone: employeeStatus?.key === '1' ? 'red' : 'green',
                                dotColor: employeeStatus?.key === '1' ? '#DC2626' : '#059669',
                            },
                        ]}
                        activeFilterCount={employeeStatus?.key === '1' ? 1 : 0}
                    />

                    {/* Mobile Cards (< 768px) */}
                    <div className="d-md-none d-flex flex-column" style={{ gap: '12px' }}>
                        {(loading || isBalanceLoading) && (!updatedLeaveLeast || updatedLeaveLeast.length === 0) ? (
                            <TableSkeleton variant="cards" rows={4} withAvatar cardBadge cardActionsCount={0} />
                        ) : updatedLeaveLeast?.length > 0 ? (
                            updatedLeaveLeast.map((rowData, idx) => {
                                const nameStr = rowData?.name || '-';
                                const initials = nameStr === '-' ? '?' : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
                                return (
                                    <div key={rowData?.employee_id || idx} className="hrms-card" style={{ padding: '14px', borderRadius: '12px' }}>
                                        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                                            <div className="d-flex align-items-center" style={{ gap: '10px', minWidth: 0 }}>
                                                <span className="d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: '34px', height: '34px', backgroundColor: '#EAF4F8', color: '#1F7494', fontSize: '12px', fontWeight: 600, flexShrink: 0 }}>
                                                    {initials}
                                                </span>
                                                <div style={{ minWidth: 0 }}>
                                                    <div className="text-truncate" style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>
                                                        {nameStr}
                                                    </div>
                                                    <div style={{ fontSize: '11.5px', color: '#64748B' }}>{rowData?.employee_id || '-'}</div>
                                                </div>
                                            </div>
                                            <span className="badge status_font status-success">
                                                {rowData?.total_balance ?? '0'} Left
                                            </span>
                                        </div>
                                        <div className="d-flex align-items-center justify-content-between pt-2" style={{ borderTop: '1px solid #F1F5F9', fontSize: '12px', color: '#475569' }}>
                                            <span>Casual (CL): <strong style={{ color: '#0F172A' }}>{rowData?.casual ?? '-'}</strong></span>
                                            <span>Comp Off (CO): <strong style={{ color: '#0F172A' }}>{rowData?.compoff ?? '-'}</strong></span>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="hrms-card text-center" style={{ padding: '32px', color: '#64748B', fontSize: '13.5px' }}>
                                Leave Balance Not Found.
                            </div>
                        )}
                    </div>

                    {/* Desktop Table (Figma 33:323) */}
                    <div className="d-none d-md-block">
                        {(loading || isBalanceLoading) && (!updatedLeaveLeast || updatedLeaveLeast.length === 0) ? (
                            <TableSkeleton
                                variant="table"
                                rows={6}
                                schema={['index', 'avatar', 'compact', 'compact', 'compact']}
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
                                        globalFilterFields={['name', 'employee_id']}
                                        sortField={sortField}
                                        sortOrder={sortOrder}
                                        onSort={handleSort}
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
                                                title="No leave balances found"
                                                description="Try adjusting your search or employee status filter."
                                                onReset={globalFilterValue ? () => onGlobalFilterChange({ target: { value: '' } }) : undefined}
                                            />
                                        }
                                    >
                                        <Column
                                            field="id"
                                            header="#"
                                            style={{ width: '4.5rem', whiteSpace: 'nowrap' }}
                                            body={(_, options) => (
                                                <span style={{ fontWeight: 500, color: '#475569' }}>
                                                    {String(options.rowIndex + 1).padStart(2, '0')}
                                                </span>
                                            )}
                                        />
                                        <Column
                                            field="name"
                                            header="Employee"
                                            sortable
                                            style={{ minWidth: '16rem', textTransform: 'capitalize' }}
                                            body={(rowData) => {
                                                const nameStr = rowData?.name || '-';
                                                const initials = nameStr === '-' ? '?' : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
                                                return (
                                                    <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                                                        <span className="d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: '32px', height: '32px', backgroundColor: '#EAF4F8', color: '#1F7494', fontSize: '11.5px', fontWeight: 600, flexShrink: 0 }}>
                                                            {initials}
                                                        </span>
                                                        <div>
                                                            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>{truncateWords(nameStr)}</div>
                                                            <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B' }}>{rowData?.employee_id || '-'}</div>
                                                        </div>
                                                    </div>
                                                );
                                            }}
                                        />
                                        <Column field="casual" header="Casual (CL)" sortable style={{ minWidth: '9rem', whiteSpace: 'nowrap' }} body={(rowData) => <span style={{ fontWeight: 600, color: '#0F172A' }}>{rowData?.casual ?? '-'}</span>} />
                                        <Column field="compoff" header="Comp Off (CO)" sortable style={{ minWidth: '9rem', whiteSpace: 'nowrap' }} body={(rowData) => <span style={{ fontWeight: 600, color: '#0F172A' }}>{rowData?.compoff ?? '-'}</span>} />
                                        <Column field="total_balance" header="Total Balance" sortable style={{ minWidth: '9rem', whiteSpace: 'nowrap' }} body={(rowData) => <span style={{ fontWeight: 600, color: '#059669' }}>{rowData?.total_balance ?? '0'}</span>} />
                                    </DataTable>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Upgraded Add Leave Balance Modal */}
            <div className={`modal custom-modal ${addLeaveModal ? "fade show d-block hrms-glass-backdrop" : "d-none"}`}
                id="addLeaveBalanceModal" tabIndex={-1} role="dialog" aria-labelledby="addLeaveBalanceModalTitle" aria-hidden="true"
                style={{ zIndex: 1055 }}>
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '500px' }}>
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid #EEF2F6', boxShadow: '0 16px 36px -6px rgba(15, 23, 42, 0.16)' }}>
                        <div className="modal-header d-flex align-items-center justify-content-between" style={{ backgroundColor: '#1F7494', borderBottom: 'none', padding: '18px 24px' }}>
                            <div>
                                <h5 className="modal-title text-white mb-0" style={{ fontSize: '16px', fontWeight: 600 }}>Add Leave Balance</h5>
                                <div style={{ fontSize: '11.5px', color: '#D9EDF5', fontWeight: 500, marginTop: '2px' }}>
                                    Update employee CL or Comp Off leave allocation
                                </div>
                            </div>
                            <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeLeaveModelFunc() }} />
                        </div>

                        <div className="modal-body" style={{ padding: '20px 24px 22px' }}>
                            <form onSubmit={handleSubmit(onSubmitData)}>
                                <div className="d-flex flex-column" style={{ gap: '14px' }}>
                                    <div className="row g-3">
                                        <div className="col-12 col-sm-6">
                                            <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                Employee <span style={{ color: '#DC2626' }}>*</span>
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
                                                        style={{ minHeight: '42px', height: '42px', borderRadius: '9px', fontSize: '13px' }}
                                                    >
                                                        <option value="">Select employee</option>
                                                        {selectOptionCustomer(customerList)}
                                                    </ThemeSelect>
                                                )}
                                            />
                                            {errors[AstroInputTypesEnum.EMPLOYEE]?.message && (
                                                <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.EMPLOYEE]?.message}</div>
                                            )}
                                        </div>

                                        <div className="col-12 col-sm-6">
                                            <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                Leave Type <span style={{ color: '#DC2626' }}>*</span>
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
                                                        placeholder="Select leave type"
                                                        isInvalid={Boolean(errors[AstroInputTypesEnum.LEAVE_TYPE])}
                                                        style={{ minHeight: '42px', height: '42px', borderRadius: '9px', fontSize: '13px' }}
                                                    >
                                                        {selectOption(LEAVE_TYPE_LIST)}
                                                    </ThemeSelect>
                                                )}
                                            />
                                            {errors[AstroInputTypesEnum.LEAVE_TYPE]?.message && (
                                                <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.LEAVE_TYPE]?.message}</div>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                            Leave Balance <span style={{ color: '#DC2626' }}>*</span>
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            className="form-control"
                                            placeholder="Enter leave balance (e.g. 6.0)"
                                            autoComplete="false"
                                            style={{ minHeight: '42px', height: '42px', borderRadius: '9px', fontSize: '13px' }}
                                            {...register(AstroInputTypesEnum.LEAVE_BALANCE, { required: "Enter leave balance" })}
                                        />
                                        {errors[AstroInputTypesEnum.LEAVE_BALANCE]?.message && (
                                            <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.LEAVE_BALANCE]?.message}</div>
                                        )}
                                    </div>
                                </div>

                                <div className="modal-footer justify-content-end border-0 px-0 pb-0 pt-3 mt-1" style={{ gap: '10px' }}>
                                    <button type="button" className="btn btn-light" style={{ height: '40px', minWidth: '90px', borderRadius: '9px', fontSize: '12.5px' }} onClick={() => { closeLeaveModelFunc() }}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" style={{ height: '40px', minWidth: '130px', borderRadius: '9px', fontSize: '12.5px' }}>Save Balance</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
            {
                addLeaveModal && (
                    <div className="modal-backdrop fade show" style={{ display: 'none' }}></div>
                )
            }
        </>
    )
}


