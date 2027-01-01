import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../layout/Header';
import Slidebar from '../../layout/Slidebar';
import SubNavbar from '../../layout/SubNavbar';
import { EditDailyWork, DailyTaskList, AddDailyTask, DeleteDailyWork } from '../../utils/api.services';
import { TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { STALE_MS, getDailyTaskListThunk, setLoader, updateDailyTaskList } from '../../Store/slices/MasterSlice';
import Constatnt, { Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, dayjsDateFormat, dayjsNormalDateFormat, disableFutureDates, formatDate, formatDateDyjs, getAllStatusObject, getLoanStatusObject, momentDateFormat, momentNormalDateFormat, openModel, QuillContentRowWise, textInputValidation } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import Pagination from '../../component/Pagination';
import { AstroInputTypesEnum, DateFormat, EMPLOYEE_STATUS, STATUS_COLORS } from '../../config/commonVariable';
import { IoAddCircleOutline } from 'react-icons/io5';
import { FiArrowRight } from 'react-icons/fi';
import { Controller, useForm } from 'react-hook-form';
import ThemeSelect from '../../components/ui/ThemeSelect';
import TableSkeleton from '../../components/ui/TableSkeleton';
import ExecutiveFilterBar from '../../components/ui/ExecutiveFilterBar';
import EmptyState from '../../components/ui/EmptyState';
import { DatePicker } from 'antd';
import dayjs from 'dayjs';
import ReactQuill from 'react-quill-new';
import "react-quill-new/dist/quill.snow.css";

export default function ManageWorkUpdate() {

    let navigat = useNavigate();
    const dispatch = useDispatch();

    const { register, handleSubmit, setValue, clearErrors, reset, watch, trigger, control, formState: { errors } } = useForm({
        defaultValues: {
            [AstroInputTypesEnum.DATE]: dayjs().format(DateFormat?.DATE_FORMAT), // today as default
        },
    });

    const { dailyTaskList: { data: dailyTaskList }, loadingByKey, lastFetched } = useSelector((state) => state.masterslice);
    const { customModel } = useSelector((state) => state.masterslice);
    const isDailyLoading = (loadingByKey?.dailyTaskList || 0) > 0;
    const [first, setFirst] = useState(0);

    const [loading, setLoading] = useState(false);
    const [globalFilterValue, setGlobalFilterValue] = useState('');
    const debounce = useDebounce(globalFilterValue, SEARCH_DELAY);
    const [filters, setFilters] = useState({ global: { value: '' } });
    const [sortField, setSortField] = useState('created_at');
    const [sortOrder, setSortOrder] = useState(-1);
    const [perPage, setPerPage] = useState(15);
    const [page, setPage] = useState(1);
    const [startDate, setStartDate] = useState(dayjs().startOf("month")); // ✅ 1st day of month
    const [endDate, setEndDate] = useState(dayjs());
    const [employeeStatus, setEmployeeStatus] = useState(EMPLOYEE_STATUS[0]);
    const [addWorkUpdateModal, setAddWorkUpdate] = useState(false);
    const [viewModel, setViewModel] = useState(false);
    const [selectedWork, setSelectedWork] = useState({})
    const [isWorkEdit, setIsWorkEdit] = useState(false)

    const hasInitialLoaded = useRef(false);

    const fetchData = async () => {
        try {
            const request = {
                start_date: startDate ? dayjsDateFormat(startDate, DateFormat?.DATE_DASH_TIME_FORMAT) : null,
                end_date: endDate ? dayjsDateFormat(endDate, DateFormat?.DATE_DASH_TIME_FORMAT) : null,
            };
            await dispatch(getDailyTaskListThunk(request));
        } finally {
            // dispatch(setLoader(false));
        }
    };

    useEffect(() => {
        const last = lastFetched?.dailyTaskList || 0;
        if (!dailyTaskList || dailyTaskList.length === 0 || Date.now() - last > STALE_MS) {
            fetchData();
        }
    }, []);

    const handleDelete = async (is_true) => {
        if (!is_true) return;

        dispatch(setLoader(true));
        try {
            let submitData = {
                work_id: selectedWork?.id,
            };
            const response = await DeleteDailyWork(submitData);
            if (response.code == Codes?.SUCCESS) {
                const updatedList = dailyTaskList?.filter(item => item.id !== selectedWork?.id);
                dispatch(updateDailyTaskList(updatedList));
                closeModel(dispatch);
                TOAST_SUCCESS(response?.message);
            } else {
                closeModel(dispatch);
                TOAST_ERROR(response?.message);
            }
        } catch (error) {
            closeModel(dispatch);
            TOAST_ERROR("Something went wrong. Please try again.");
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

    const disabledEndDate = (current) => {
        if (!startDate) return false;
        return current.isBefore(startDate, 'day');
    };

    const openWorkUpdateModelFunc = (data) => {
        if (data) {
            setIsWorkEdit(true)
            setValue(AstroInputTypesEnum.ID, data?.id)
            setValue(AstroInputTypesEnum.DATE, momentNormalDateFormat(data?.date, DateFormat?.DATE_DASH_TIME_FORMAT, DateFormat?.DATE_FORMAT))
            setValue(AstroInputTypesEnum.TITLE, data?.title)
            setValue(AstroInputTypesEnum.DESCRIPTION, data?.description)
        }
        setAddWorkUpdate(true)
    }

    const closeWorkUpdateModelFunc = () => {
        reset()
        setAddWorkUpdate(false)
        setIsWorkEdit(false)
    }

    const openViewModelFunc = (data) => {
        setSelectedWork(data);
        setViewModel(true)
    }

    const closeViewModelFunc = () => {
        setViewModel(false)
        setSelectedWork({})
    }

    const onSubmitData = async (data) => {
        dispatch(setLoader(true));
        try {
            let submitData = {
                date: momentNormalDateFormat(data?.date, DateFormat?.DATE_FORMAT, DateFormat?.DATE_DASH_TIME_FORMAT),
                description: data[AstroInputTypesEnum.DESCRIPTION],
                title: data[AstroInputTypesEnum.TITLE],
            };
            let response;
            if (isWorkEdit) {
                submitData.work_id = data[AstroInputTypesEnum.ID];
                submitData.remark = "";
                response = await EditDailyWork(submitData);
            } else {
                response = await AddDailyTask(submitData);
            }

            if (response.code == Codes.SUCCESS) {
                TOAST_SUCCESS(response?.message);
                dispatch(getDailyTaskListThunk());
                closeWorkUpdateModelFunc();
            } else {
                TOAST_ERROR(response?.message);
            }
        } catch (error) {
            console.error("Error in onSubmitData:", error);
            TOAST_ERROR("Something went wrong. Please try again.");
        } finally {
            dispatch(setLoader(false));
            closeWorkUpdateModelFunc();
        }
    };

    const onChangeApiCalling = async (data) => {
        try {
            const request = {
                start_date: data?.start_date ? dayjsNormalDateFormat(data?.start_date, DateFormat?.DATE_DASH_TIME_FORMAT) : null,
                end_date: data?.end_date ? dayjsNormalDateFormat(data?.end_date, DateFormat?.DATE_DASH_TIME_FORMAT) : null,
            };
            await dispatch(getDailyTaskListThunk(request));
        } finally {
        }
    };

    return (
        <>
            <div className="container-fluid mw-100">

                <SubNavbar title={"Daily Work Update List"} header={'Daily Work Update List'} />

                <div className="widget-content searchable-container list">
                    {/* Executive Two-Row Filter Bar (Option B Desktop / Option C Mobile) */}
                    <ExecutiveFilterBar
                        inlineFilters
                        searchValue={globalFilterValue}
                        onSearchChange={(e) => { setFirst(0); onGlobalFilterChange(e); }}
                        onSearchClear={() => { setFirst(0); onGlobalFilterChange({ target: { value: '' } }); }}
                        searchPlaceholder="Search work update..."
                        filters={
                            <div className="d-flex align-items-center" style={{ gap: '6px' }}>
                                <DatePicker
                                    className="custom-datepicker"
                                    format={DateFormat?.DATE_FORMAT}
                                    value={startDate}
                                    placeholder="Start Date"
                                    style={{ height: '40px', minHeight: '40px', width: '130px', borderRadius: '10px', backgroundColor: '#FFFFFF' }}
                                    onChange={(date) => {
                                        setStartDate(date);
                                        setEndDate(null);
                                    }}
                                    disabledDate={disableFutureDates}
                                />
                                <FiArrowRight size={13} color="#94A3B8" aria-hidden="true" style={{ flexShrink: 0 }} />
                                <DatePicker
                                    className="custom-datepicker"
                                    format={DateFormat?.DATE_FORMAT}
                                    value={endDate}
                                    placeholder="End Date"
                                    style={{ height: '40px', minHeight: '40px', width: '130px', borderRadius: '10px', backgroundColor: '#FFFFFF' }}
                                    onChange={(end_date) => {
                                        setEndDate(end_date);
                                        setFirst(0);
                                        setPage(1);
                                        onChangeApiCalling({
                                            end_date: end_date,
                                            start_date: startDate,
                                            status: ""
                                        });
                                    }}
                                    disabled={!startDate}
                                    disabledDate={disabledEndDate}
                                />
                            </div>
                        }
                        chips={
                            startDate && endDate
                                ? [{
                                    key: 'range',
                                    label: `${dayjs(startDate).format('DD MMM')} – ${dayjs(endDate).format('DD MMM')}`,
                                    tone: 'teal',
                                    onRemove: () => {
                                        setStartDate(null);
                                        setEndDate(null);
                                        setFirst(0);
                                        onChangeApiCalling({ start_date: null, end_date: null });
                                    },
                                }]
                                : []
                        }
                        activeFilterCount={startDate && endDate ? 1 : 0}
                        onClearAll={() => {
                            setStartDate(null);
                            setEndDate(null);
                            setFirst(0);
                            onGlobalFilterChange({ target: { value: '' } });
                            onChangeApiCalling({ start_date: null, end_date: null });
                        }}
                    />

                    {/* Mobile Cards (< 768px) */}
                    <div className="d-md-none d-flex flex-column" style={{ gap: '12px' }}>
                        {(loading || isDailyLoading) && (!dailyTaskList || dailyTaskList.length === 0) ? (
                            <TableSkeleton variant="cards" rows={4} withAvatar={false} cardBadge={false} cardActionsCount={2} />
                        ) : dailyTaskList?.length > 0 ? (
                            dailyTaskList.map((rowData, idx) => (
                                <div key={rowData?.id || idx} className="hrms-card" style={{ padding: '14px', borderRadius: '12px' }}>
                                    <div className="d-flex align-items-start justify-content-between gap-2 mb-1">
                                        <div style={{ minWidth: 0 }}>
                                            <div className="text-truncate" style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>
                                                {rowData.name || '-'}
                                            </div>
                                            <div className="text-truncate" style={{ fontSize: '12.5px', color: '#475569' }}>
                                                {rowData.title || '-'}
                                            </div>
                                        </div>
                                        <span style={{ fontSize: '11.5px', color: '#64748B', whiteSpace: 'nowrap' }}>
                                            {momentNormalDateFormat(rowData?.date, DateFormat?.DATE_DASH_TIME_FORMAT, DateFormat?.DATE_FORMAT) || '-'}
                                        </span>
                                    </div>
                                    <div className="d-flex align-items-center justify-content-end pt-2" style={{ borderTop: '1px solid #F1F5F9', gap: '8px' }}>
                                        <div className="action-btn">
                                            <a className="cursor_pointer" onClick={() => openViewModelFunc(rowData)} title="View Details"><i className="ti ti-eye" /></a>
                                            <a className="delete cursor_pointer" onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedWork(rowData) }} title="Delete"><i className="ti ti-trash" /></a>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="hrms-card text-center" style={{ padding: '32px', color: '#64748B', fontSize: '13.5px' }}>Daily work update not found.</div>
                        )}
                    </div>

                    {/* Desktop DataTable */}
                    <div className="d-none d-md-block">
                        {(loading || isDailyLoading) && (!dailyTaskList || dailyTaskList.length === 0) ? (
                            <TableSkeleton
                                variant="table"
                                rows={6}
                                schema={['index', 'text', 'date', 'text', 'actions']}
                                actionsCount={2}
                            />
                        ) : (
                            <div className="card p-0 overflow-hidden">
                                <div className="table-responsive">
                                    <DataTable
                                        value={dailyTaskList?.length > 0 ? dailyTaskList : []}
                                        paginator
                                        first={first}
                                        rows={perPage}
                                        onPage={(e) => setFirst(e.first)}
                                        globalFilter={globalFilterValue}
                                        globalFilterFields={['name', 'title']}
                                        currentPageReportTemplate='Showing {first} to {last} of {totalRecords} updates'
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
                                        sortField={sortField}
                                        sortOrder={sortOrder}
                                        emptyMessage={
                                            <EmptyState
                                                title="No work updates found"
                                                description="Try clearing your search or selected date range."
                                                onReset={() => {
                                                    setStartDate(null);
                                                    setEndDate(null);
                                                    setFirst(0);
                                                    onGlobalFilterChange({ target: { value: '' } });
                                                    onChangeApiCalling({ start_date: null, end_date: null });
                                                }}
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
                                            style={{ minWidth: '12rem', whiteSpace: 'nowrap', textTransform: 'capitalize' }}
                                            body={(rowData) => <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>{rowData.name || '-'}</span>}
                                        />

                                        <Column
                                            field="date"
                                            header="Date"
                                            sortable
                                            style={{ minWidth: '9.5rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => (
                                                <span style={{ color: '#475569', fontSize: '12.5px' }}>
                                                    {momentNormalDateFormat(rowData?.date, DateFormat?.DATE_DASH_TIME_FORMAT, DateFormat?.DATE_FORMAT) || '-'}
                                                </span>
                                            )}
                                        />

                                        <Column
                                            field="title"
                                            header="Title"
                                            style={{ minWidth: '14rem', textTransform: 'capitalize' }}
                                            body={(rowData) => <span style={{ color: '#334155', fontSize: '13px' }}>{rowData.title || '-'}</span>}
                                        />

                                        <Column
                                            field="status"
                                            header="Actions"
                                            style={{ minWidth: '8rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => (
                                                <div className="action-btn">
                                                    <a className="cursor_pointer" onClick={() => openViewModelFunc(rowData)} title="View Details">
                                                        <i className="ti ti-eye" />
                                                    </a>
                                                    <a
                                                        className="delete cursor_pointer"
                                                        onClick={() => {
                                                            openModel(dispatch, ModelName.DELETE_MODEL);
                                                            setSelectedWork(rowData)
                                                        }}
                                                        title="Delete Update"
                                                    >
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
            </div>

            <div className={`modal custom-modal  ${addWorkUpdateModal ? "fade show d-block " : "d-none"}`}
                id="addnotesmodal" tabIndex={-1} role="dialog" aria-labelledby="addnotesmodalTitle" aria-hidden="true">
                <div className="modal-dialog modal-lg modal-dialog-centered" role="document" >
                    <div className="modal-content hrms-modal-flex border-0" style={{ borderRadius: '16px' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h6 className="modal-title mb-1" style={{ color: '#FFFFFF', fontSize: '16px', fontWeight: 600 }}>
                                    {isWorkEdit ? 'Edit Work Update' : 'Add Work Update'}
                                </h6>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    {isWorkEdit ? 'Update daily work title and summary notes' : 'Log daily work progress, title, and detailed notes'}
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeWorkUpdateModelFunc() }} />
                        </div>

                        <div className="modal-body" style={{ padding: '20px 22px' }}>
                            <form onSubmit={handleSubmit(onSubmitData)}>
                                <div className="col-lg-12">
                                    <div className="card-body p-2">
                                        <div className="row g-3">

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
                                                                disabled={isWorkEdit}
                                                                className="form-control custom-datepicker w-100"
                                                                format={DateFormat?.DATE_FORMAT}
                                                                value={
                                                                    field.value
                                                                        ? dayjs(field.value, DateFormat?.DATE_FORMAT)
                                                                        : dayjs()
                                                                }
                                                                onChange={(date) =>
                                                                    field.onChange(
                                                                        date
                                                                            ? dayjs(date).format(DateFormat?.DATE_FORMAT)
                                                                            : dayjs()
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
                                                    <label htmlFor="lastname" className="form-label fw-semibold">
                                                        Title <span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <div className="input-group border rounded-1">
                                                        <input
                                                            type="text"
                                                            className="form-control ps-2"
                                                            placeholder="Enter title"
                                                            autoComplete="nope"
                                                            {...register(
                                                                AstroInputTypesEnum.TITLE,
                                                                textInputValidation(AstroInputTypesEnum.TITLE, "Enter title")
                                                            )}
                                                        />
                                                    </div>
                                                    <label className="errorc ps-1 pt-1">
                                                        {errors[AstroInputTypesEnum.TITLE]?.message}
                                                    </label>
                                                </div>
                                            </div>

                                            {/* Work Description */}
                                            <div className="mb-3">
                                                <label
                                                    htmlFor="leave_reason"
                                                    className="form-label fw-semibold"
                                                >
                                                    Work Description <span className="text-danger ms-1">*</span>
                                                </label>
                                                <div className="input-group border rounded-1">
                                                    <Controller
                                                        name={AstroInputTypesEnum.DESCRIPTION}
                                                        control={control}
                                                        rules={{ required: "Enter work description" }}
                                                        render={({ field }) => (
                                                            <ReactQuill
                                                                {...field}
                                                                theme="snow"
                                                                placeholder="Enter work description"
                                                                className="custom-quill w-100"
                                                                style={{ minHeight: "250px" }} // ~4 lines
                                                            />
                                                        )}
                                                    />
                                                </div>
                                                <label className="errorc ps-1 pt-1">
                                                    {errors[AstroInputTypesEnum.DESCRIPTION]?.message}
                                                </label>
                                            </div>

                                            {/* Footer */}
                                            <div className="d-flex justify-content-end align-items-center pt-3 mt-2" style={{ borderTop: '1px solid #EEF2F6', gap: '10px' }}>
                                                <button
                                                    type="button"
                                                    className="btn btn-light"
                                                    style={{ height: '38px', minWidth: '92px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }}
                                                    onClick={() => {
                                                        closeWorkUpdateModelFunc();
                                                    }}
                                                >
                                                    Cancel
                                                </button>
                                                <button type="submit" className="btn btn-primary" style={{ height: '38px', minWidth: '112px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }}>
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
                addWorkUpdateModal && (
                    <div className="modal-backdrop fade show"></div>
                )
            }

            <div className={`modal custom-modal ${viewModel ? "fade show d-block" : "d-none"}`}
                id="workUpdateDetailsModal" tabIndex={-1} role="dialog" aria-labelledby="workUpdateDetailsModalTitle" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '580px' }}>
                    <div className="modal-content hrms-modal-flex border-0" style={{ borderRadius: '16px' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h6 className="modal-title mb-1" id="workUpdateDetailsModalTitle" style={{ color: '#FFFFFF', fontSize: '16px', fontWeight: 600 }}>
                                    Work Update Details
                                </h6>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    {selectedWork?.name ? `${selectedWork.name} · ` : ''}{momentNormalDateFormat(selectedWork?.date, DateFormat?.DATE_DASH_TIME_FORMAT, DateFormat?.DATE_FORMAT) || '—'}
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeViewModelFunc() }} />
                        </div>
                        <div className="modal-body" style={{ padding: '20px 22px' }}>
                            <div className="row g-2 mb-3">
                                <div className="col-12 col-sm-5">
                                    <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #EEF2F6', backgroundColor: '#FFFFFF' }}>
                                        <div style={{ fontSize: '11px', fontWeight: 500, color: '#64748B', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Date</div>
                                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>
                                            {momentNormalDateFormat(selectedWork?.date, DateFormat?.DATE_DASH_TIME_FORMAT, DateFormat?.DATE_FORMAT) || '—'}
                                        </div>
                                    </div>
                                </div>
                                <div className="col-12 col-sm-7">
                                    <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #EEF2F6', backgroundColor: '#FFFFFF' }}>
                                        <div style={{ fontSize: '11px', fontWeight: 500, color: '#64748B', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Title</div>
                                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>
                                            {selectedWork?.title || '—'}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="hrms-reason-box" style={{ padding: '14px 16px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #EEF2F6' }}>
                                <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748B', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Work Description</div>
                                <div>{QuillContentRowWise(selectedWork?.description ? selectedWork.description : "")}</div>
                            </div>

                            {(selectedWork?.reason || selectedWork?.admin_reason) && (
                                <div className="row g-2 mt-2">
                                    {selectedWork?.reason && (
                                        <div className="col-12 col-sm-6">
                                            <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #EEF2F6' }}>
                                                <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748B', marginBottom: '3px', textTransform: 'uppercase' }}>Reason</div>
                                                <div style={{ fontSize: '13px', color: '#0F172A' }}>{selectedWork.reason}</div>
                                            </div>
                                        </div>
                                    )}
                                    {selectedWork?.admin_reason && (
                                        <div className="col-12 col-sm-6">
                                            <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: '#EAF4F8', border: '1px solid rgba(31, 116, 148, 0.16)' }}>
                                                <div style={{ fontSize: '11px', fontWeight: 600, color: '#1F7494', marginBottom: '3px', textTransform: 'uppercase' }}>Admin Reason</div>
                                                <div style={{ fontSize: '13px', color: '#0F172A' }}>{selectedWork.admin_reason}</div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="modal-footer justify-content-end">
                            <button type="button" className="btn btn-light" style={{ height: '38px', minWidth: '88px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }} onClick={() => { closeViewModelFunc() }}>Close</button>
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


