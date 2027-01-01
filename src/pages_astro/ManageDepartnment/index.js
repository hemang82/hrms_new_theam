import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../layout/Header';
import Slidebar from '../../layout/Slidebar';
import SubNavbar from '../../layout/SubNavbar';
import { updateLoanDetails, loanDetails, addDisbursementLoan, addLeaves, approvedRejectLeaves, addBankDetails, deleteBankDetails, addDepartnment, editDepartnment, deleteDepartnment } from '../../utils/api.services';
import { ExportToCSV, ExportToExcel, ExportToPdf, SWIT_DELETE, SWIT_DELETE_SUCCESS, SWIT_FAILED, TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import profile_image from '../../assets/Images/default.jpg'
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { STALE_MS, getCustomerListThunk, setLoader, getListDepartnmentThunk, updateDepartnmentList } from '../../Store/slices/MasterSlice';
import Constatnt, { AwsFolder, Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, formatDate, formatDateDyjs, formatIndianPrice, getFileNameFromUrl, getLoanStatusObject, openModel, selectOption, selectOptionCustomer, textInputValidation, truncateWords } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import Pagination from '../../component/Pagination';
import { AstroInputTypesEnum, DateFormat, EMPLOYEE_STATUS, InputRegex, LEAVE_TYPE_LIST, PAYMENT_STATUS, STATUS_COLORS } from '../../config/commonVariable';
import { RiUserReceivedLine } from 'react-icons/ri';
import { useForm } from 'react-hook-form';
import { DatePicker, ConfigProvider } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/en'; // or your locale
import { IoAddCircleOutline } from 'react-icons/io5';
import { PATHS } from '../../Router/PATHS';
import { BsQuestionOctagon } from 'react-icons/bs';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import TableSkeleton from '../../components/ui/TableSkeleton';
import ThemeSelect from '../../components/ui/ThemeSelect';
import EmptyState from '../../components/ui/EmptyState';
import { GoDotFill } from 'react-icons/go';
import { CiCalendarDate } from 'react-icons/ci';


export default function ManageDepartnment() {

    let navigat = useNavigate();
    const dispatch = useDispatch();

    const dateFormat = 'YYYY-MM-DD';

    const [is_load, setis_load] = useState(false);
    const [selectedUser, setSelectedUser] = useState()

    const { departnmentList: { data: departnmentList }, loadingByKey, lastFetched } = useSelector((state) => state.masterslice);
    const isDeptLoading = (loadingByKey?.departnmentList || 0) > 0;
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
    const [updatedLeaveLeast, setupdatedLeavList] = useState(departnmentList);

    const [addLeaveModal, setAddLeave] = useState(false);
    const [editLeaveModal, setEditLeave] = useState(false);

    useEffect(() => {
        const last = lastFetched?.departnmentList || 0;
        if (!departnmentList || departnmentList.length === 0 || Date.now() - last > STALE_MS) {
            dispatch(getListDepartnmentThunk({}));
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

        const filteredList = departnmentList?.filter((item) => {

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

    }, [departnmentList, endDate, selectedOption]);

    const handleDelete = (is_true) => {
        if (is_true) {
            dispatch(setLoader(true));
            let submitData = {
                dept_id: selectedUser?.id,
                // is_deleted: 1,
            }
            deleteDepartnment(submitData).then((response) => {
                if (response?.code == Codes?.SUCCESS) {
                    const updatedList = departnmentList?.filter((item) => item.id !== selectedUser?.id)
                    dispatch(updateDepartnmentList(updatedList))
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

    const onPageChange = (Data) => {
        setPage(Data)
    }

    const onSubmitData = async (data) => {
        dispatch(setLoader(true))

        let sendRequest = {
            dept_name: data[AstroInputTypesEnum?.DEPARTMENT],
            // total_emp: data[AstroInputTypesEnum?.NO_OF_EMPLOYEE],
        };
        if (editLeaveModal) {
            sendRequest.dept_id = selectedUser?.id;
            editDepartnment(sendRequest).then((response) => {
                if (response?.code == Codes.SUCCESS) {
                    dispatch(setLoader(false))
                    TOAST_SUCCESS(response?.message);
                    closeBankDetailsModelFunc()
                    dispatch(getListDepartnmentThunk({}))

                } else {
                    dispatch(setLoader(false))
                    TOAST_ERROR(response?.message)
                }
            })
        } else {
            addDepartnment(sendRequest).then((response) => {
                if (response?.code == Codes.SUCCESS) {
                    dispatch(setLoader(false))
                    TOAST_SUCCESS(response?.message);
                    closeBankDetailsModelFunc()
                    dispatch(getListDepartnmentThunk({}))
                } else {
                    dispatch(setLoader(false))
                    TOAST_ERROR(response?.message)
                }
            })
        }
    }

    const openActionModelFunc = (data, action) => {
        setAction(true)
        setSelectedBankDetails({
            ...data,
            actionType: action,
        });
    }

    const closeActionModelFunc = () => {
        setAction(false)
        setSelectedBankDetails({});
    }

    const openBankDetailsModelFunc = () => {
        setAddLeave(true)
    }

    const openEditBankDetailsModelFunc = (data) => {
        setAddLeave(true)
        setEditLeave(true)
        setSelectedUser(data)
        setValue(AstroInputTypesEnum?.DEPARTMENT, data?.dept_name)
        setValue(AstroInputTypesEnum?.NO_OF_EMPLOYEE, data?.total_emp)
    }

    const closeBankDetailsModelFunc = () => {
        setAddLeave(false)
        setEditLeave(false)
        setSelectedUser({})
        reset()
    }

    const handleSort = (event) => {
        console.log("Sort event triggered:", event);
        setSortField(event?.sortField); // ✅ correct key
        setSortOrder(event?.sortOrder);
    };

    const DepartnmentCard = ({ dept }) => {
        return (
            <Col xs={12} sm={6} lg={4} xl={3} className="mb-3">
                <div
                    className="hrms-card h-100 d-flex flex-column justify-content-between"
                    style={{ padding: '20px' }}
                >
                    <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                        <div
                            className="d-flex align-items-center justify-content-center"
                            style={{
                                width: '42px',
                                height: '42px',
                                borderRadius: '12px',
                                backgroundColor: '#EAF4F8',
                                color: '#1F7494',
                                flexShrink: 0,
                            }}
                        >
                            <i className="ti ti-building fs-5" />
                        </div>
                        <div className="action-btn">
                            <a
                                className="cursor_pointer"
                                onClick={() => { openEditBankDetailsModelFunc(dept); }}
                                title="Edit"
                            >
                                <i className="ti ti-edit" />
                            </a>
                            <a
                                className="delete cursor_pointer"
                                onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedUser(dept); }}
                                title="Delete"
                            >
                                <i className="ti ti-trash" />
                            </a>
                        </div>
                    </div>

                    <div>
                        <h5
                            className="text-truncate mb-1"
                            style={{ fontSize: '16px', fontWeight: 600, color: '#0F172A' }}
                        >
                            {dept?.dept_name}
                        </h5>
                        {dept?.dept_code && (
                            <div style={{ fontSize: '12px', fontWeight: 500, color: '#64748B', marginBottom: '12px' }}>
                                Code: {dept?.dept_code}
                            </div>
                        )}
                        <div className="d-flex align-items-center justify-content-between pt-3" style={{ borderTop: '1px solid #F1F5F9', marginTop: dept?.dept_code ? 0 : '12px' }}>
                            <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#64748B' }}>Members</span>
                            <span className="badge status_font status-blue">
                                {dept?.total_emp ? String(dept.total_emp).padStart(2, '0') : '00'} Employees
                            </span>
                        </div>
                    </div>
                </div>
            </Col>
        );
    };

    const visibleDepartments = (departnmentList || []).filter((dept) =>
        !globalFilterValue?.trim()
            ? true
            : String(dept?.dept_name || '').toLowerCase().includes(globalFilterValue.trim().toLowerCase()) ||
              String(dept?.dept_code || '').toLowerCase().includes(globalFilterValue.trim().toLowerCase())
    );

    return (
        <>
            <div className="container-fluid mw-100" style={{ fontFamily: 'var(--font-sans), "Manrope", sans-serif' }}>
                <div className="card card-body p-3 mb-3">
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div className="position-relative" style={{ flex: '1 1 240px', maxWidth: '320px' }}>
                            <input
                                type="text"
                                className="form-control product-search ps-5"
                                id="input-search"
                                placeholder="Search department name..."
                                value={globalFilterValue}
                                onChange={onGlobalFilterChange}
                                style={{ height: '40px' }}
                            />
                            <i className="ti ti-search position-absolute top-50 start-0 translate-middle-y fs-6 text-muted ms-3" />
                        </div>

                        <div className="d-flex flex-wrap align-items-center" style={{ gap: '12px' }}>
                            <span style={{ fontSize: '13px', fontWeight: 500, color: '#475569', whiteSpace: 'nowrap' }}>
                                Total Departments: <span style={{ color: '#0F172A', fontWeight: 600 }}>{visibleDepartments.length}</span>
                            </span>
                            <button
                                type="button"
                                id="btn-add-contact"
                                className="btn btn-primary d-inline-flex align-items-center justify-content-center"
                                style={{ height: '40px', whiteSpace: 'nowrap', gap: '6px' }}
                                onClick={() => { openBankDetailsModelFunc(); }}
                            >
                                <IoAddCircleOutline style={{ fontSize: '1.15rem' }} />
                                <span>Add Department</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile Department Cards (< 768px) */}
                <div className="d-md-none d-flex flex-column" style={{ gap: '12px' }}>
                    {(loading || isDeptLoading) && visibleDepartments.length === 0 ? (
                        <TableSkeleton variant="cards" rows={4} withAvatar={false} cardBadge cardActionsCount={2} />
                    ) : visibleDepartments.length > 0 ? (
                        visibleDepartments.map((dept, idx) => (
                            <div key={dept?.id || idx} className="hrms-card" style={{ padding: '16px' }}>
                                <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                                    <div className="d-flex align-items-center" style={{ gap: '10px', minWidth: 0 }}>
                                        <span
                                            className="d-inline-flex align-items-center justify-content-center"
                                            style={{
                                                width: '36px',
                                                height: '36px',
                                                borderRadius: '10px',
                                                backgroundColor: '#EAF4F8',
                                                color: '#1F7494',
                                                flexShrink: 0,
                                            }}
                                        >
                                            <i className="ti ti-building" style={{ fontSize: '18px' }} />
                                        </span>
                                        <div style={{ minWidth: 0 }}>
                                            <div className="text-truncate" style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A' }}>
                                                {dept?.dept_name}
                                            </div>
                                            {dept?.dept_code && (
                                                <div style={{ fontSize: '12px', color: '#64748B' }}>Code: {dept.dept_code}</div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="action-btn">
                                        <a className="cursor_pointer" onClick={() => { openEditBankDetailsModelFunc(dept); }} title="Edit">
                                            <i className="ti ti-edit" />
                                        </a>
                                        <a className="delete cursor_pointer" onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedUser(dept); }} title="Delete">
                                            <i className="ti ti-trash" />
                                        </a>
                                    </div>
                                </div>
                                <div className="d-flex align-items-center justify-content-between pt-2" style={{ borderTop: '1px solid #F1F5F9' }}>
                                    <span className="badge status_font status-blue">
                                        {dept?.total_emp ? String(dept.total_emp).padStart(2, '0') : '0'} Members
                                    </span>
                                    <span className="badge status_font status-success">
                                        <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: '#059669', display: 'inline-block' }} />
                                        Active
                                    </span>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="hrms-card text-center" style={{ padding: '32px', color: '#64748B', fontSize: '13.5px' }}>
                            No departments found.
                        </div>
                    )}
                </div>

                {/* Desktop Department DataTable (Exact Figma 09) */}
                <div className="d-none d-md-block">
                    {(loading || isDeptLoading) && visibleDepartments.length === 0 ? (
                        <TableSkeleton
                                variant="table"
                                rows={6}
                                schema={['index', 'text', 'compact', 'pill', 'actions']}
                                actionsCount={2}
                            />
                    ) : (
                    <div className="card p-0 overflow-hidden">
                    <div className="table-responsive">
                        <DataTable
                            value={visibleDepartments}
                            paginator
                            first={first}
                            rows={perPage}
                            onPage={(e) => setFirst(e.first)}
                            currentPageReportTemplate="Showing {first} to {last} of {totalRecords} departments"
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
                                    title="No departments found"
                                    description="No departments match your search. Try clearing the search filter."
                                    onReset={globalFilterValue ? () => onGlobalFilterChange({ target: { value: '' } }) : undefined}
                                />
                            }
                        >
                            <Column
                                field="id"
                                header="#"
                                style={{ width: '5rem', whiteSpace: 'nowrap' }}
                                body={(_, options) => (
                                    <span style={{ fontWeight: 500, color: '#475569' }}>
                                        {String(options.rowIndex + 1).padStart(2, '0')}
                                    </span>
                                )}
                            />
                            <Column
                                field="dept_name"
                                header="Department Name"
                                sortable
                                style={{ minWidth: '15rem' }}
                                body={(rowData) => (
                                    <div className="d-flex align-items-center" style={{ gap: '12px' }}>
                                        <span
                                            className="d-inline-flex align-items-center justify-content-center"
                                            style={{
                                                width: '34px',
                                                height: '34px',
                                                borderRadius: '10px',
                                                backgroundColor: '#EAF4F8',
                                                color: '#1F7494',
                                                flexShrink: 0,
                                            }}
                                        >
                                            <i className="ti ti-building" style={{ fontSize: '17px' }} />
                                        </span>
                                        <div style={{ lineHeight: 1.3 }}>
                                            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>
                                                {rowData?.dept_name || '-'}
                                            </div>
                                            {rowData?.dept_code && (
                                                <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B' }}>
                                                    {rowData.dept_code}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            />
                            <Column
                                field="total_emp"
                                header="Members"
                                sortable
                                style={{ minWidth: '10rem' }}
                                body={(rowData) => (
                                    <span className="badge status_font status-blue">
                                        {rowData?.total_emp ? rowData.total_emp : 0} Members
                                    </span>
                                )}
                            />
                            <Column
                                field="status"
                                header="Status"
                                style={{ minWidth: '8rem' }}
                                body={() => (
                                    <span className="badge status_font status-success">
                                        <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: '#059669', display: 'inline-block' }} />
                                        Active
                                    </span>
                                )}
                            />
                            <Column
                                header="Actions"
                                style={{ width: '8rem' }}
                                body={(rowData) => (
                                    <div className="action-btn">
                                        <a className="cursor_pointer" onClick={() => { openEditBankDetailsModelFunc(rowData); }} title="Edit">
                                            <i className="ti ti-edit" />
                                        </a>
                                        <a className="delete cursor_pointer" onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedUser(rowData); }} title="Delete">
                                            <i className="ti ti-trash" />
                                        </a>
                                    </div>
                                )}
                            />
                        </DataTable>
                    </div>
                    </div>
                    )}
                </div>
            </div>

            {/* Figma 09m — Add / Edit Department Modal */}
            <div
                className={`modal custom-modal ${addLeaveModal ? 'fade show d-block' : 'd-none'}`}
                id="addnotesmodal"
                tabIndex={-1}
                role="dialog"
                aria-labelledby="addnotesmodalTitle"
                aria-hidden="true"
            >
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '460px', width: '94vw', margin: 'auto' }}>
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h5 className="modal-title mb-1" style={{ fontSize: '16px', fontWeight: 600, color: '#FFFFFF' }}>
                                    {editLeaveModal ? 'Edit Department' : 'Add Department'}
                                </h5>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    {editLeaveModal ? 'Update department name and organization details' : 'Create a new department to organize your team'}
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeBankDetailsModelFunc(); }} />
                        </div>

                        <div className="modal-body" style={{ padding: '20px 22px' }}>
                            <form onSubmit={handleSubmit(onSubmitData)}>
                                <div>
                                    <label htmlFor="deptNameInput" className="form-label">
                                        Department Name <span style={{ color: '#DC2626' }}>*</span>
                                    </label>
                                    <input
                                        id="deptNameInput"
                                        type="text"
                                        className="form-control"
                                        placeholder="e.g. Engineering"
                                        autoComplete="nope"
                                        {...register(AstroInputTypesEnum.DEPARTMENT, textInputValidation(AstroInputTypesEnum.DEPARTMENT, 'Enter Department Name'))}
                                    />
                                    {errors[AstroInputTypesEnum.DEPARTMENT]?.message && (
                                        <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                            {errors[AstroInputTypesEnum.DEPARTMENT]?.message}
                                        </div>
                                    )}
                                </div>

                                <div className="d-flex justify-content-end gap-2 mt-4">
                                    <button type="button" className="btn btn-light" style={{ height: '42px', padding: '0 20px' }} onClick={() => { closeBankDetailsModelFunc(); }}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn btn-primary" style={{ height: '42px', padding: '0 22px' }}>
                                        {editLeaveModal ? 'Update Department' : 'Save Department'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
            {addLeaveModal && <div className="modal-backdrop fade show" />}

            {customModel.isOpen && customModel?.modalType === ModelName.DELETE_MODEL && (
                <Model>
                    <DeleteComponent onConfirm={handleDelete} />
                </Model>
            )}
        </>
    );
}


//  <div className="card card-body p-3 mb-2">
//                         <div className="row">

//                             <div className="col-12 col-md-6 col-lg-3 mb-3 mb-md-0">
//                                 <div className="position-relative">
//                                     <input
//                                         type="text"
//                                         className="form-control product-search ps-5"
//                                         id="input-search"
//                                         placeholder="Search Department ..."
//                                         value={globalFilterValue}
//                                         onChange={onGlobalFilterChange}
//                                     />
//                                     <i className="ti ti-search position-absolute top-50 start-0 translate-middle-y fs-6 text-dark ms-3" />
//                                 </div>
//                             </div>

//                             <div className="col-12 col-md-6 col-lg-5 mb-3 mb-md-0">
//                             </div>

//                             <div className="col-12 col-md-6 col-lg-2 mb-3 mb-md-0">
//                             </div>

//                             <div className="col-12 col-md-6 col-lg-2">
//                                 <div className="d-flex justify-content-end">
//                                     <Link
//                                         id="btn-add-contact"
//                                         className="btn btn-info d-flex align-items-center justify-content-center w-100 w-md-auto"
//                                         style={{ height: '40px' }}
//                                         onClick={() => { openBankDetailsModelFunc() }}

//                                     >
//                                         <span className="me-1">
//                                             <IoAddCircleOutline style={{ fontSize: '1.2rem' }} />
//                                         </span>
//                                         <span className="fw-semibold">Add Department</span>
//                                     </Link>
//                                 </div>
//                             </div>

//                         </div>
//                     </div>

//                     <div className="card card-body">
//                         <div className="table-responsive">
//                             <DataTable
//                                 value={updatedLeaveLeast?.length > 0 ? updatedLeaveLeast : []}
//                                 paginator
//                                 rows={20}
//                                 globalFilter={globalFilterValue}
//                                 sortField={sortField}
//                                 sortOrder={sortOrder}
//                                 onSort={handleSort}
//                                 rowsPerPageOptions={
//                                     updatedLeaveLeast?.length > 50
//                                         ? [20, 30, 50, updatedLeaveLeast?.length]
//                                         : [20, 30, 40]
//                                 }

//                                 currentPageReportTemplate='Showing {first} to {last} of {totalRecords} entries'
//                                 paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
//                                 loading={loading}
//                                 // globalFilterFields={['name', 'annual_income']}
//                                 emptyMessage={<span style={{ textAlign: 'center', display: 'block' }}>Department Not Found.</span>}>

//                                 <Column
//                                     field="id"
//                                     header="Id"
//                                     style={{ minWidth: '4rem' }}
//                                     body={(rowData, options) => options?.rowIndex + 1}
//                                     showFilterMenu={true}
//                                     sortable
//                                 />

//                                 <Column field="dept_name" header="Department Name	" style={{ minWidth: '8rem' }} body={(rowData) => (
//                                     <span className='me-2'>{rowData?.dept_name || '-'} </span>
//                                 )} />

//                                 <Column field="total_emp" header="No of Employees" sortable style={{ minWidth: '8rem', textTransform: 'capitalize' }} body={(rowData) => (
//                                     <span className='me-2'>{truncateWords(rowData.total_emp) || '-'} </span>
//                                 )} />

//                                 <Column field="created_at" header="Create Date" style={{ minWidth: '8rem' }} body={(rowData) => (
//                                     <span className='me-2'>{formatDate(rowData.created_at, DateFormat?.DATE_FORMAT) || '-'} </span>
//                                 )} />

//                                 {/* <Column field="end_date" header="To" style={{ minWidth: '6em' }} body={(rowData) => (
//                                     <span className='me-2'>{formatDate(rowData.end_date, DateFormat?.DATE_WEEK_MONTH_NAME_FORMAT) || '-'} </span>
//                                 )} /> */}

//                                 <Column field="statuss" header="Action" style={{ minWidth: '10rem' }} body={(rowData) => (
//                                     <div className="action-btn">
//                                         <a className="text-custom-theam edit cursor_pointer cursor_pointer" onClick={() => { openEditBankDetailsModelFunc(rowData) }} >
//                                             <i class="ti ti-edit fs-7"></i>
//                                         </a>
//                                         <a className="text-dark delete ms-2 cursor_pointer cursor_pointer" onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedUser(rowData) }}>
//                                             <i className="ti ti-trash fs-7 text-danger" />
//                                         </a>
//                                     </div>
//                                 )} />
//                             </DataTable>

//                             <div className=''>
//                                 <Pagination per_page={50 || perPage} pageCount={departnmentList?.total_count} onPageChange={onPageChange} page={page} />
//                             </div>
//                         </div>
//                     </div>

