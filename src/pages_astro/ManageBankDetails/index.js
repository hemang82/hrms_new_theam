import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../layout/Header';
import Slidebar from '../../layout/Slidebar';
import SubNavbar from '../../layout/SubNavbar';
import { updateLoanDetails, loanDetails, addDisbursementLoan, addLeaves, approvedRejectLeaves, addBankDetails, deleteBankDetails } from '../../utils/api.services';
import { ExportToCSV, ExportToExcel, ExportToPdf, SWIT_DELETE, SWIT_DELETE_SUCCESS, SWIT_FAILED, TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import profile_image from '../../assets/Images/default.jpg'
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { STALE_MS, getCustomerListThunk, getAllLoanListThunk, setLoader, getSalaryListThunk, getlistLeavesThunk, updateLeaveList, getEmpLeaveBalanceListThunk, updateLeaveBalanceList, getListBankDetailsThunk, updateBankDetailsList } from '../../Store/slices/MasterSlice';
import Constatnt, { AwsFolder, Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, formatDate, formatDateDyjs, formatIndianPrice, getFileNameFromUrl, getLoanStatusObject, openModel, selectOption, selectOptionCustomer, textInputValidation, truncateWords } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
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
    const [selectedUser, setSelectedUser] = useState()

    const { bankDetailsList: { data: bankDetailsList }, loadingByKey, lastFetched } = useSelector((state) => state.masterslice);
    const isBankLoading = (loadingByKey?.bankDetailsList || 0) > 0;
    const { customerList: { data: customerList }, } = useSelector((state) => state.masterslice);
    const { customModel } = useSelector((state) => state.masterslice);

    const { register, handleSubmit, setValue, clearErrors, reset, watch, trigger, control, formState: { errors } } = useForm();

    const { register: register2, handleSubmit: handleSubmit2, formState: { errors: errors2 }, reset: reset2 } = useForm();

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

    const [selectedBankDetails, setSelectedBankDetails] = useState({})
    const [loading, setLoading] = useState(false);
    const [globalFilterValue, setGlobalFilterValue] = useState('');
    const debounce = useDebounce(globalFilterValue, SEARCH_DELAY);
    const [filters, setFilters] = useState({ global: { value: '' } });
    const [actionModal, setAction] = useState(false);

    const [selectedOption, setSelectedOption] = useState(ALLSTATUS_LIST[0]);
    const [sortField, setSortField] = useState(null);
    const [sortOrder, setSortOrder] = useState(-1);

    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [perPage, setPerPage] = useState(15);
    const [first, setFirst] = useState(0);
    const [page, setPage] = useState(1);
    const [showProofImage, setShowProofImage] = useState(null);
    const [proofFileName, setProofFileName] = useState('');
    const [updatedLeaveLeast, setupdatedLeavList] = useState(bankDetailsList);

    const [addBankDetailsModal, setAddBankDetails] = useState(false);
    const [editBankDetails, setEditBankDetails] = useState(false);
    const [editBankDetailsModal, setBankDetailsLeave] = useState(false);
    const [employeeStatus, setEmployeeStatus] = useState(EMPLOYEE_STATUS[0]);

    useEffect(() => {
        const last = lastFetched?.bankDetailsList || 0;
        if (!bankDetailsList || bankDetailsList.length === 0 || Date.now() - last > STALE_MS) {
            const request = {
                emp_leave_company: employeeStatus?.key,
            };
            dispatch(getListBankDetailsThunk(request));
        }
        setSelectedOption({});
    }, []);

    useEffect(() => {
        if (!customerList || customerList.length === 0) {
            const request = {
                emp_leave_company: employeeStatus?.key,
            };
            dispatch(getCustomerListThunk(request));
        }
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

        const filteredList = bankDetailsList?.filter((item) => {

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

    }, [bankDetailsList, endDate, selectedOption]);

    const handleStatus = async (data) => {
        console.log('handleStatus dataaa', data);
        setis_load(true)
        let submitData = {
            leaveId: selectedBankDetails?.leave_id,
            status: selectedBankDetails?.actionType === "approved" ? '1' : '2',
            admin_reason: data?.reason ? data?.reason : ""
        }
        approvedRejectLeaves(submitData).then((response) => {
            if (response.code == Codes.SUCCESS) {
                TOAST_SUCCESS(response?.message)
                let updatedList = bankDetailsList?.map((item) => {
                    if (selectedBankDetails?.leave_id === item.leave_id) {
                        return {
                            ...item,
                            status: selectedBankDetails?.actionType === "approved" ? '1' : '2'
                        };
                    }
                    return item;
                });
                dispatch(updateLeaveList(updatedList))
                setSelectedBankDetails({});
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
                employee_id: selectedUser?.id,
                is_deleted: 1,
            }
            deleteBankDetails(submitData).then((response) => {
                if (response?.code == Codes?.SUCCESS) {
                    const updatedList = bankDetailsList?.filter((item) => item.id !== selectedUser?.id)
                    dispatch(updateBankDetailsList(updatedList))
                    closeModel(dispatch)
                    dispatch(setLoader(false))
                    TOAST_SUCCESS(response?.message);
                } else {
                    dispatch(setLoader(false));
                }
            });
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


    const onPageChange = (Data) => {
        setPage(Data)
    }

    // {
    //     "ifsc_code": "PUNB016231000",
    //     "account_no": "54545151515111",
    //     "account_holder_name": "Hemang Chanekarr",
    //     "branch": "Ahmedbadd",
    //     "bank_name": "Test Data",
    //     "employee_id": "69",
    //     "id": "TRACEWAVE046",
    //     "name": "hemang Testv React",
    //     "salary_monthly": "500000"
    // }

    const onSubmitData = async (data) => {

        dispatch(setLoader(true))
        let sendRequest = {
            employee_id: data[AstroInputTypesEnum?.EMPLOYEE],
            bank_name: data[AstroInputTypesEnum?.BANK_NAME],
            branch: data[AstroInputTypesEnum?.BANK_BRANCH],
            account_holder_name: data[AstroInputTypesEnum?.ACCOUNT_HOLDER_NAME],
            account_no: data[AstroInputTypesEnum?.ACCOUNT_NUMBER],
            ifsc_code: data[AstroInputTypesEnum?.IFSC_CODE],
            pan_card: data[AstroInputTypesEnum?.PANCARD],
        };
        if (editBankDetailsModal) {
        }
        addBankDetails(sendRequest).then((response) => {
            if (response?.code == Codes.SUCCESS) {
                dispatch(setLoader(false))
                TOAST_SUCCESS(response?.message);
                const request = {
                    emp_leave_company: employeeStatus?.key,
                };
                dispatch(getListBankDetailsThunk(request))
                closeBankDetailsModelFunc()
            } else {
                dispatch(setLoader(false))
                TOAST_ERROR(response?.message)
            }
        })
    }

    const closeActionModelFunc = () => {
        setAction(false)
        setSelectedBankDetails({});
    }

    const openBankDetailsModelFunc = () => {
        setAddBankDetails(true)
    }

    const openEditBankDetailsModelFunc = (data) => {
        setAddBankDetails(true)
        setEditBankDetails(true)
        setBankDetailsLeave(true)
        setSelectedUser(data)
        setValue(AstroInputTypesEnum?.EMPLOYEE, data?.id)
        setValue(AstroInputTypesEnum?.BANK_NAME, data?.bank_name)
        setValue(AstroInputTypesEnum?.BANK_BRANCH, data?.branch)
        setValue(AstroInputTypesEnum?.ACCOUNT_HOLDER_NAME, data?.account_holder_name)
        setValue(AstroInputTypesEnum?.ACCOUNT_NUMBER, data?.account_no)
        setValue(AstroInputTypesEnum?.IFSC_CODE, data?.ifsc_code)
        setValue(AstroInputTypesEnum?.PANCARD, data?.pan_card)
    }

    const closeBankDetailsModelFunc = () => {
        setAddBankDetails(false)
        setBankDetailsLeave(false)
        setEditBankDetails(false)
        setSelectedUser({})
        reset()
    }

    const handleSort = (event) => {
        console.log("Sort event triggered:", event);
        setSortField(event?.sortField); // ✅ correct key
        setSortOrder(event?.sortOrder);
    };

    // ---------------------------------- Formate date filter----------------------------------------

    const handleInputChange = async (key, value) => {
        let filteredValue = value;
        if (key === AstroInputTypesEnum.ACCOUNT_NUMBER) {
            filteredValue = value.replace(InputRegex.ONCHANGE_PANNUMBER_REGEX, '');
        } else if (key === AstroInputTypesEnum.ADHARCARD) {
            filteredValue = value.replace(InputRegex.ONCHANGE_AADHAR_REGEX, '');
        } else if (key === AstroInputTypesEnum.MOBILE || AstroInputTypesEnum?.ANNUAL_INCOME || AstroInputTypesEnum?.DESIRED_LOAN_AMOUNT) {
            filteredValue = value.replace(InputRegex.ONCHANGE_MOBILE_REGEX, '');
        }
        else if (key === AstroInputTypesEnum.MOBILE || AstroInputTypesEnum?.ANNUAL_INCOME || AstroInputTypesEnum?.DESIRED_LOAN_AMOUNT) {
            filteredValue = value.replace(InputRegex.ONCHANGE_MOBILE_REGEX, '');
        }
        setValue(key, filteredValue)
        clearErrors(key);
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
            await dispatch(getListBankDetailsThunk(request));
        } finally {
        }
    };

    return (
        <>
            <div className="container-fluid mw-100">
                <SubNavbar title={"Bank Details List"} header={'Bank Details List'} />
                <div className="widget-content searchable-container list">

                    <ExecutiveFilterBar
                        searchValue={globalFilterValue}
                        onSearchChange={onGlobalFilterChange}
                        onSearchClear={() => onGlobalFilterChange({ target: { value: '' } })}
                        searchPlaceholder="Search bank details..."
                        actions={
                            <>
                                <StatusFilterPill
                                    options={EMPLOYEE_STATUS}
                                    selected={employeeStatus}
                                    onSelect={(option) => {
                                        onChangeApiCalling(option);
                                        setEmployeeStatus(option);
                                    }}
                                />
                                <button
                                    type="button"
                                    id="btn-add-contact"
                                    className="btn btn-primary d-inline-flex align-items-center justify-content-center"
                                    style={{ height: '40px', whiteSpace: 'nowrap', gap: '6px' }}
                                    onClick={() => { openBankDetailsModelFunc(); }}
                                >
                                    <IoAddCircleOutline style={{ fontSize: '1.15rem' }} />
                                    <span>Add Bank Details</span>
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

                    {/* Mobile Bank Details Cards (< 768px) */}
                    <div className="d-md-none d-flex flex-column" style={{ gap: '12px' }}>
                        {(loading || isBankLoading) && (!updatedLeaveLeast || updatedLeaveLeast.length === 0) ? (
                            <TableSkeleton variant="cards" rows={4} withAvatar cardBadge={false} cardActionsCount={2} />
                        ) : updatedLeaveLeast?.length > 0 ? (
                            updatedLeaveLeast.map((rowData, idx) => (
                                <div key={rowData?.id || idx} className="hrms-card" style={{ padding: '16px' }}>
                                    <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                                        <div style={{ minWidth: 0 }}>
                                            <div className="text-truncate" style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>
                                                {rowData?.name || '-'}
                                            </div>
                                            <div style={{ fontSize: '12px', fontWeight: 500, color: '#64748B' }}>
                                                {rowData?.employee_id || '-'} · {rowData?.bank_name || '-'}
                                            </div>
                                        </div>
                                        <div className="action-btn">
                                            <a className="cursor_pointer" onClick={() => { openEditBankDetailsModelFunc(rowData); }} title="Edit">
                                                <i className="ti ti-edit" />
                                            </a>
                                            <a className="delete cursor_pointer" onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedUser(rowData); }} title="Delete">
                                                <i className="ti ti-trash" />
                                            </a>
                                        </div>
                                    </div>
                                    <div className="pt-2 d-flex flex-column" style={{ borderTop: '1px solid #F1F5F9', gap: '4px', fontSize: '12.5px', color: '#334155' }}>
                                        <div><span style={{ color: '#64748B' }}>A/C:</span> {rowData?.account_no || '-'}</div>
                                        <div><span style={{ color: '#64748B' }}>IFSC:</span> {rowData?.ifsc_code || '-'} · <span style={{ color: '#64748B' }}>PAN:</span> {rowData?.pan_card || '-'}</div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="hrms-card text-center" style={{ padding: '32px', color: '#64748B', fontSize: '13.5px' }}>
                                Bank Details Not Found.
                            </div>
                        )}
                    </div>

                    <div className="d-none d-md-block">
                        {(loading || isBankLoading) && (!updatedLeaveLeast || updatedLeaveLeast.length === 0) ? (
                            <TableSkeleton
                                variant="table"
                                rows={6}
                                schema={['avatar', 'text', 'text', 'text', 'text', 'text', 'text', 'actions']}
                                actionsCount={2}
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
                                sortField={sortField}
                                sortOrder={sortOrder}
                                onSort={handleSort}
                                currentPageReportTemplate="Showing {first} to {last} of {totalRecords} bank accounts"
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
                                        title="No bank details found"
                                        description="Try changing your search or employee status filter."
                                        onReset={globalFilterValue ? () => onGlobalFilterChange({ target: { value: '' } }) : undefined}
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
                                            <div className="d-flex align-items-center" style={{ gap: '12px' }}>
                                                <span
                                                    className="d-inline-flex align-items-center justify-content-center rounded-circle"
                                                    style={{
                                                        width: '34px',
                                                        height: '34px',
                                                        backgroundColor: '#EAF4F8',
                                                        color: '#1F7494',
                                                        fontSize: '12px',
                                                        fontWeight: 600,
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    {initials}
                                                </span>
                                                <div style={{ lineHeight: 1.3 }}>
                                                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>
                                                        {truncateWords(nameStr)}
                                                    </div>
                                                    <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B' }}>
                                                        {rowData?.employee_id || '-'}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    }}
                                />

                                <Column field="bank_name" header="Bank Name" style={{ minWidth: '11rem' }} body={(rowData) => (
                                    <span style={{ fontWeight: 500, color: '#0F172A' }}>{rowData?.bank_name || '-'}</span>
                                )} />

                                <Column field="branch" header="Branch" style={{ minWidth: '9rem' }} body={(rowData) => (
                                    <span style={{ color: '#334155' }}>{rowData?.branch || '-'}</span>
                                )} />

                                <Column field="account_holder_name" header="Account Holder" style={{ minWidth: '12rem' }} body={(rowData) => (
                                    <span style={{ color: '#334155' }}>{rowData?.account_holder_name || '-'}</span>
                                )} />

                                <Column field="account_no" header="Account No" style={{ minWidth: '11rem', whiteSpace: 'nowrap' }} body={(rowData) => (
                                    <span style={{ fontWeight: 500, color: '#0F172A' }}>{rowData?.account_no || '-'}</span>
                                )} />

                                <Column field="ifsc_code" header="IFSC Code" style={{ minWidth: '9rem', whiteSpace: 'nowrap' }} body={(rowData) => (
                                    <span style={{ color: '#334155' }}>{rowData?.ifsc_code || '-'}</span>
                                )} />

                                <Column field="pan_card" header="PAN Card" sortable style={{ minWidth: '9rem', textTransform: 'uppercase' }} body={(rowData) => (
                                    <span style={{ color: '#334155' }}>{truncateWords(rowData.pan_card) || '-'}</span>
                                )} />

                                <Column field="statuss" header="Actions" style={{ width: '7.5rem' }} body={(rowData) => (
                                    <div className="action-btn">
                                        <a className="cursor_pointer" onClick={() => { openEditBankDetailsModelFunc(rowData); }} title="Edit">
                                            <i className="ti ti-edit" />
                                        </a>
                                        <a className="delete cursor_pointer" onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedUser(rowData); }} title="Delete">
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

            <div className={`modal custom-modal  ${addBankDetailsModal ? "fade show d-block " : "d-none"}`}
                id="addnotesmodal" tabIndex={-1} role="dialog" aria-labelledby="addnotesmodalTitle" aria-hidden="true">
                <div className="modal-dialog modal-md modal-dialog-centered" role="document" style={{ maxWidth: '520px' }}>
                    <div className="modal-content hrms-modal-flex border-0" style={{ borderRadius: '16px' }}>

                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h5 className="modal-title mb-1" style={{ fontSize: '16px', fontWeight: 600, color: '#FFFFFF' }}>
                                    {editBankDetailsModal ? 'Edit Bank Details' : 'Add Bank Details'}
                                </h5>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    {editBankDetailsModal ? 'Update employee banking, IFSC & PAN records' : 'Add employee bank account & PAN details for payroll'}
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeBankDetailsModelFunc(); }} />
                        </div>

                        <form onSubmit={handleSubmit(onSubmitData)}>
                            <div className="modal-body" style={{ padding: '20px 22px' }}>
                                <div className="d-flex flex-column" style={{ gap: '14px' }}>
                                    <div>
                                        <label htmlFor="payment_status" className="form-label">
                                            Select Employee <span style={{ color: '#DC2626' }}>*</span>
                                        </label>
                                        <Controller
                                            name={AstroInputTypesEnum.EMPLOYEE}
                                            control={control}
                                            rules={{ required: 'Select employee' }}
                                            render={({ field }) => (
                                                <ThemeSelect
                                                    id="payment_status"
                                                    name={field.name}
                                                    value={field.value ?? ''}
                                                    onChange={field.onChange}
                                                    onBlur={field.onBlur}
                                                    disabled={editBankDetails}
                                                    placeholder="Select employee"
                                                    isInvalid={Boolean(errors[AstroInputTypesEnum.EMPLOYEE])}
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

                                    <div className="row g-3">
                                        <div className="col-12 col-sm-6">
                                            <label className="form-label">
                                                Bank Name <span style={{ color: '#DC2626' }}>*</span>
                                            </label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                placeholder="Enter bank name"
                                                autoComplete="nope"
                                                {...register(AstroInputTypesEnum.BANK_NAME, textInputValidation(AstroInputTypesEnum.BANK_NAME, 'Enter bank name'))}
                                            />
                                            {errors[AstroInputTypesEnum.BANK_NAME]?.message && (
                                                <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.BANK_NAME]?.message}</div>
                                            )}
                                        </div>

                                        <div className="col-12 col-sm-6">
                                            <label className="form-label">
                                                Branch <span style={{ color: '#DC2626' }}>*</span>
                                            </label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                placeholder="Enter Branch"
                                                autoComplete="nope"
                                                {...register(AstroInputTypesEnum.BANK_BRANCH, textInputValidation(AstroInputTypesEnum.BANK_BRANCH, 'Enter Branch'))}
                                            />
                                            {errors[AstroInputTypesEnum.BANK_BRANCH]?.message && (
                                                <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.BANK_BRANCH]?.message}</div>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="form-label">
                                            Account Holder Name <span style={{ color: '#DC2626' }}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            placeholder="Enter Account Holder Name"
                                            autoComplete="nope"
                                            {...register(AstroInputTypesEnum.ACCOUNT_HOLDER_NAME, textInputValidation(AstroInputTypesEnum.ACCOUNT_HOLDER_NAME, 'Enter Account Holder Name'))}
                                        />
                                        {errors[AstroInputTypesEnum.ACCOUNT_HOLDER_NAME]?.message && (
                                            <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.ACCOUNT_HOLDER_NAME]?.message}</div>
                                        )}
                                    </div>

                                    <div className="row g-3">
                                        <div className="col-12 col-sm-6">
                                            <label className="form-label">
                                                Account Number <span style={{ color: '#DC2626' }}>*</span>
                                            </label>
                                            <input
                                                type="number"
                                                className="form-control"
                                                placeholder="Enter Account Number"
                                                autoComplete="nope"
                                                {...register(AstroInputTypesEnum.ACCOUNT_NUMBER, textInputValidation(AstroInputTypesEnum.ACCOUNT_NUMBER, 'Enter Account Number'))}
                                            />
                                            {errors[AstroInputTypesEnum.ACCOUNT_NUMBER]?.message && (
                                                <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.ACCOUNT_NUMBER]?.message}</div>
                                            )}
                                        </div>

                                        <div className="col-12 col-sm-6">
                                            <label className="form-label">
                                                IFSC Code <span style={{ color: '#DC2626' }}>*</span>
                                            </label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                placeholder="Enter IFSC Code"
                                                autoComplete="nope"
                                                {...register(AstroInputTypesEnum.IFSC_CODE, textInputValidation(AstroInputTypesEnum.IFSC_CODE, 'Enter IFSC Code'))}
                                            />
                                            {errors[AstroInputTypesEnum.IFSC_CODE]?.message && (
                                                <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.IFSC_CODE]?.message}</div>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="form-label">
                                            PAN Card Number <span style={{ color: '#DC2626' }}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            placeholder="Enter PAN card number"
                                            maxLength={11}
                                            autoComplete="nope"
                                            {...register(AstroInputTypesEnum.PANCARD, textInputValidation(AstroInputTypesEnum.PANCARD, 'Enter Pancard Number'))}
                                            onChange={(e) => {
                                                e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                                            }}
                                        />
                                        {errors[AstroInputTypesEnum.PANCARD]?.message && (
                                            <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.PANCARD]?.message}</div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="modal-footer justify-content-end gap-2">
                                <button type="button" className="btn btn-light" style={{ height: '40px', minWidth: '96px', borderRadius: '10px', fontSize: '13px', fontWeight: 600 }} onClick={() => { closeBankDetailsModelFunc(); }}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary" style={{ height: '40px', padding: '0 20px', borderRadius: '10px', fontSize: '13px', fontWeight: 600 }}>
                                    {editBankDetailsModal ? 'Update Bank Details' : 'Save Bank Details'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div >
            {
                addBankDetailsModal && (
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


