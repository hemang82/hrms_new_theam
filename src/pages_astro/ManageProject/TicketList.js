import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../layout/Header';
import Slidebar from '../../layout/Slidebar';
import SubNavbar from '../../layout/SubNavbar';
import { updateLoanDetails, loanDetails, addDisbursementLoan, addLeaves, editAttendance, deleteProject, deleteAssignTask, deleteTicket, editTicket } from '../../utils/api.services';
import { ExportToCSV, ExportToExcel, ExportToPdf, SWIT_DELETE, SWIT_DELETE_SUCCESS, SWIT_FAILED, TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import profile_image from '../../assets/Images/default.jpg'
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { STALE_MS, getCustomerListThunk, setLoader, getlistLeavesThunk, updateLeaveList, getlistAttendanceThunk, updateAttendanceList, getProjectListThunk, updateProjectList, getAssignTaskListThunk, updateAssignTaskList, updateTicketList, getListTicketThunk, updateTicketStatus } from '../../Store/slices/MasterSlice';
import Constatnt, { AwsFolder, Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, convertToUTC, formatDate, formatDateDyjs, formatIndianPrice, getBreakMinutes, getFileNameFromUrl, getLoanStatusObject, getWorkingHours, momentDateFormat, momentNormalDateFormat, momentTimeFormate, openModel, QuillContentRowWise, selectOption, selectOptionCustomer, textInputValidation, truncateWords } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import Pagination from '../../component/Pagination';
import { AstroInputTypesEnum, AttendanceStatus, DateFormat, EMPLOYEE_STATUS, getAttendanceStatusColor, getStatus, InputRegex, LEAVE_TYPE_LIST, PAYMENT_STATUS, STATUS_COLORS, TaskStatus, TimeFormat } from '../../config/commonVariable';
import { RiUserReceivedLine } from 'react-icons/ri';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import ThemeSelect from '../../components/ui/ThemeSelect';
import TableSkeleton from '../../components/ui/TableSkeleton';
import ExecutiveFilterBar from '../../components/ui/ExecutiveFilterBar';
import { DatePicker, ConfigProvider } from 'antd';
import dayjs from 'dayjs';
import 'dayjs/locale/en'; // or your locale
import { IoAddCircleOutline, IoClose } from 'react-icons/io5';
import { PATHS } from '../../Router/PATHS';
// import moment from 'moment';
import Spinner from '../../component/Spinner';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
const cloneDeep = (value) => JSON.parse(JSON.stringify(value ?? []));
import { Select } from 'antd';

dayjs.extend(utc);
dayjs.extend(timezone);

export default function AssignTaskList() {

    let navigat = useNavigate();
    const dispatch = useDispatch();

    const { ticketList: { data: ticketList }, loadingByKey, lastFetched } = useSelector((state) => state.masterslice);
    const { projectList: { data: projectList } } = useSelector((state) => state.masterslice);
    const { customerList: { data: customerList }, } = useSelector((state) => state.masterslice);
    const { customModel } = useSelector((state) => state.masterslice);
    const isTicketLoading = (loadingByKey?.ticketList || 0) > 0;
    const [first, setFirst] = useState(0);

    const { register, handleSubmit, setValue, clearErrors, reset, watch, control, trigger, formState: { errors }, } = useForm({
        defaultValues: {
            breaks: [{ start: null, end: null }], // ✅ at least one row
        },
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: "breaks",
    });

    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [selectedTicketList, setSelectedTicketList] = useState({})
    const [loading, setLoading] = useState(false);
    const [globalFilterValue, setGlobalFilterValue] = useState('');
    const [filters, setFilters] = useState({ global: { value: '' } });
    const [assignTaskViewModal, setAssignTaskViewModal] = useState(false);
    const [selectedOption, setSelectedOption] = useState({});
    const [sortField, setSortField] = useState(null);
    const [sortOrder, setSortOrder] = useState(-1);
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [perPage, setPerPage] = useState(15);
    const [page, setPage] = useState(1);
    const [is_loding, setIs_loading] = useState(false);
    const [updatedTicketList, setUpdateTicketList] = useState([]);
    const [projectEditModal, setProjectEditModel] = useState(false);
    const [employeeStatus, setEmployeeStatus] = useState(EMPLOYEE_STATUS[0]);
    const [selectedProject, setSelectedProject] = useState({});

    useEffect(() => {
        if (projectList?.length === 0) {
            dispatch(getProjectListThunk({}));
        }
        setSelectedOption({})
    }, [])

    useEffect(() => {
        const last = lastFetched?.ticketList || 0;
        if (!ticketList || ticketList.length === 0 || Date.now() - last > STALE_MS) {
            dispatch(getListTicketThunk({}));
        }
    }, []);

    const updatedData = (taskList, startDate, endDate, priority, projectId) => {
        console.log('taskList', taskList);

        console.log('projectId', projectId);

        let start, end;

        if (startDate) {
            start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
        }
        if (endDate) {
            end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
        }

        const filtered = taskList?.filter((task) => {
            const currentDate = new Date(task?.created_at);

            // ✅ Date filter
            let dateCondition = true;
            if (start && !end) dateCondition = currentDate >= start;
            else if (!start && end) dateCondition = currentDate <= end;
            else if (start && end) dateCondition = currentDate >= start && currentDate <= end;

            // ✅ Priority filter
            let priorityCondition = true;
            if (priority) {
                priorityCondition = task?.priority?.toLowerCase() === priority.toLowerCase();
            }

            // ✅ Project filter
            let projectCondition = true;
            if (projectId) {
                projectCondition = task?.project_id == projectId;
            }

            return dateCondition && priorityCondition && projectCondition;
        });

        const sorted = filtered?.sort(
            (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );

        setUpdateTicketList(sorted);
    };

    useEffect(() => {
        if (ticketList && ticketList?.length > 0) {
            updatedData(ticketList)
        } else {
            setUpdateTicketList([])
        }
    }, [ticketList, startDate]);

    const handleDelete = (is_true) => {
        if (is_true) {
            dispatch(setLoader(true));
            let submitData = {
                ticket_id: selectedTicketList?.id,
            }
            deleteTicket(submitData).then((response) => {
                if (response.code == Codes?.SUCCESS) {
                    const updatedList = ticketList?.filter((item) => item.id !== selectedTicketList?.id)
                    dispatch(updateTicketList(updatedList))
                    closeModel(dispatch)
                    dispatch(setLoader(false))
                    TOAST_SUCCESS(response?.message);
                } else {
                    TOAST_ERROR(response?.message);
                    dispatch(setLoader(false))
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

    // ---------------------------------- Export Data ----------------------------------

    const onPageChange = (Data) => {
        setPage(Data)
    }

    const onSubmitData = async (data) => {
        dispatch(setLoader(true))

        let sendRequest = {
            employee_id: selectedEmployee?.id,
            date: formatDateDyjs(data?.dob1, DateFormat?.DATE_DASH_TIME_FORMAT),
            check_in_time: data?.checkIn ? dayjs(data.checkIn).format("HH:mm") : null,
            check_out_time: data?.checkOut ? dayjs(data.checkOut).format("HH:mm") : null,
            // breaks: data?.breaks.length > 0 ? data?.breaks : [],
            breaks: Array.isArray(data?.breaks) && data.breaks.length > 0
                ? data.breaks.map(b => ({
                    start: b?.start
                        ? dayjs(b.start, TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT).format("HH:mm")
                        : null,
                    end: b?.end
                        ? dayjs(b.end, TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT).format("HH:mm")
                        : null
                }))
                : [],
            lat: "0.000",
            log: "0.000",
            location_id: "TRACEWAVE",
        };

        editAttendance(sendRequest).then((response) => {
            if (response?.code == Codes.SUCCESS) {
                dispatch(setLoader(false))
                TOAST_SUCCESS(response?.message);

                let updatedList = cloneDeep(updatedTicketList); // shallow copy (optional, if immutability needed)
                let target = updatedList.find(item => item.emp_id == selectedEmployee?.id);
                if (target) {
                    target.checkInTimes = data?.checkIn ? [convertToUTC(sendRequest?.date, sendRequest?.check_in_time, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT)] : [];
                    target.checkOutTimes = data?.checkOut ? [convertToUTC(sendRequest?.date, sendRequest?.check_out_time, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT)] : [];
                    target.breaks = Array.isArray(data?.breaks) && data?.breaks?.length > 0 ? data?.breaks?.map(b => ({
                        // start: b?.start ? convertToUTC(sendRequest?.date, b.start, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT) : null,
                        // end: b?.end ? convertToUTC(sendRequest?.date, b.end, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT) : null
                        start: b?.start ? convertToUTC(sendRequest?.date, dayjs(b.start, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT).format(TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT), TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT) : null,
                        end: b?.end ? convertToUTC(sendRequest?.date, dayjs(b.end, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT).format(TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT), TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT) : null
                    })) : [];
                }
                console.log("updatedList", updatedList);
                setUpdateTicketList(updatedList);

                closeAttendanceModel()
            } else {
                TOAST_ERROR(response?.message)
            }
        })
    }

    const openModelFunc = (data) => {
        setAssignTaskViewModal(true)
        setSelectedTicketList(data)
    }

    const closeModelFunc = () => {
        setAssignTaskViewModal(false)
        setSelectedTicketList({})
    }

    const closeAttendanceModel = () => {
        setProjectEditModel(false)
        setSelectedTicketList({})
        reset()
    }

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
            updatedData(ticketList, data?.start_date ? formatDateDyjs(data.start_date, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null, data?.end_date ? formatDateDyjs(data.end_date, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null);
        } finally {
        }
    };

    const handleSelect = (option) => {
        setSelectedOption(option);
        updatedData(ticketList, startDate, endDate, null, option?.id);
        setPage(1);
    };

    const { Option } = Select;

    const StatusColumn = ({ rowData }) => {

        const handleChange = (value, taskId) => {
            editTicket({
                status: value,
                ticket_id: rowData?.id
            }).then((response) => {
                if (response?.code == Codes.SUCCESS) {
                    TOAST_SUCCESS(response?.message);

                    // ✅ Soft update Redux state
                    dispatch(updateTicketStatus({ ticket_id: rowData?.id, status: value }));
                    // dispatch(getListTicketThunk({ loader: true }));
                } else {
                    TOAST_ERROR(response.message);
                }
            });
        };

        const renderStatusItem = (statusKey, isMenu = false) => {
            const st = TaskStatus[statusKey] || TaskStatus.open;
            if (isMenu) {
                return (
                    <div
                        className="d-flex align-items-center"
                        style={{
                            gap: '7px',
                            fontSize: '12px',
                            fontWeight: 600,
                            color: st.textColor,
                            backgroundColor: st.color,
                            border: `1px solid ${st.border || st.color}`,
                            borderRadius: '7px',
                            padding: '5px 10px',
                            width: '100%',
                        }}
                    >
                        <span
                            style={{
                                width: '7px',
                                height: '7px',
                                borderRadius: '999px',
                                backgroundColor: st.dot || st.textColor,
                                flexShrink: 0,
                                display: 'inline-block',
                            }}
                        />
                        {st.label}
                    </div>
                );
            }
            return (
                <span
                    className="d-inline-flex align-items-center"
                    style={{
                        gap: '6px',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: st.textColor,
                    }}
                >
                    <span
                        style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '999px',
                            backgroundColor: st.dot || st.textColor,
                            flexShrink: 0,
                            display: 'inline-block',
                        }}
                    />
                    {st.label}
                </span>
            );
        };

        const currentKey = rowData?.status || 'open';

        return (
            <Select
                defaultValue={currentKey}
                style={{ minWidth: 128 }}
                onChange={handleChange}
                dropdownMatchSelectWidth={false}
                popupClassName="hrms-status-popup"
                optionLabelProp="label"
                className={`task-status task-status--${currentKey}`}
                value={currentKey}
            >
                {Object.entries(TaskStatus)
                    .filter(([, meta]) => meta.u_key === 'ticket_status')
                    .map(([key]) => (
                        <Option key={key} value={key} label={renderStatusItem(key, false)}>
                            {renderStatusItem(key, true)}
                        </Option>
                    ))}
            </Select>
        );

    };

    return (
        <>
            <div className="container-fluid mw-100">

                <SubNavbar title={"Ticket List"} header={'Ticket List'} />

                <div className="widget-content searchable-container list">

                    {/* Executive Two-Row Filter Bar (Option B Desktop / Option C Mobile) */}
                    <ExecutiveFilterBar
                        searchValue={globalFilterValue}
                        onSearchChange={(e) => { setFirst(0); onGlobalFilterChange(e); }}
                        onSearchClear={() => { setFirst(0); onGlobalFilterChange({ target: { value: '' } }); }}
                        searchPlaceholder="Search tickets..."
                        actions={
                            <button
                                type="button"
                                className="btn btn-primary d-inline-flex align-items-center justify-content-center"
                                style={{ height: '40px', padding: '0 16px', borderRadius: '10px', fontSize: '12.5px', gap: '6px', whiteSpace: 'nowrap' }}
                                onClick={() => navigat(PATHS.ADD_TICKET)}
                            >
                                <IoAddCircleOutline size={17} />
                                <span>Add Ticket</span>
                            </button>
                        }
                        filters={
                            <>
                                <div className="btn-group">
                                    <button
                                        type="button"
                                        className="btn btn-info dropdown-toggle d-inline-flex align-items-center text-truncate"
                                        data-bs-toggle="dropdown"
                                        aria-haspopup="true"
                                        aria-expanded="false"
                                        style={{ height: '40px', minHeight: '40px', maxWidth: '210px', gap: '4px', whiteSpace: 'nowrap', fontSize: '12.5px', padding: '0 12px', borderRadius: '10px' }}
                                    >
                                        <span style={{ color: '#64748B', fontWeight: 500 }}>Project: </span>
                                        <span className="text-truncate" style={{ color: '#0F172A', fontWeight: 600 }}>{selectedOption?.name || 'All Projects'}</span>
                                    </button>
                                    <ul className="dropdown-menu" style={{ maxHeight: '280px', overflowY: 'auto' }}>
                                        <li key="all">
                                            <a
                                                className={`dropdown-item cursor_pointer ${!selectedOption?.id ? 'active' : ''}`}
                                                onClick={() => { setFirst(0); handleSelect({}); }}
                                            >
                                                All Projects
                                            </a>
                                        </li>
                                        {projectList?.map((option) => (
                                            <li key={option.id || option.value}>
                                                <a
                                                    className={`dropdown-item cursor_pointer ${selectedOption?.id === option.id ? 'active' : ''}`}
                                                    onClick={() => { setFirst(0); handleSelect(option); }}
                                                >
                                                    {option?.name}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="d-flex align-items-center" style={{ gap: '6px' }}>
                                    <DatePicker
                                        className="custom-datepicker"
                                        format={DateFormat?.DATE_FORMAT}
                                        value={startDate}
                                        placeholder="Start Date"
                                        style={{ height: '40px', minHeight: '40px', width: '128px', borderRadius: '10px', backgroundColor: '#FFFFFF' }}
                                        onChange={(date) => {
                                            setStartDate(date);
                                            setEndDate(null);
                                        }}
                                    />
                                    <span style={{ color: '#94A3B8', fontSize: '12px', fontWeight: 600 }}>{' 🠚'}</span>
                                    <DatePicker
                                        className="custom-datepicker"
                                        format={DateFormat?.DATE_FORMAT}
                                        value={endDate}
                                        placeholder="End Date"
                                        style={{ height: '40px', minHeight: '40px', width: '128px', borderRadius: '10px', backgroundColor: '#FFFFFF' }}
                                        onChange={(end_date) => {
                                            setEndDate(end_date);
                                            setFirst(0);
                                            setPage(1);
                                            onChangeApiCalling({
                                                end_date: end_date,
                                                start_date: startDate,
                                            });
                                        }}
                                        disabledDate={disabledEndDate}
                                        disabled={!startDate}
                                    />
                                </div>
                            </>
                        }
                        chips={[
                            ...(selectedOption?.id
                                ? [{
                                    key: 'proj',
                                    label: selectedOption.name,
                                    tone: 'neutral',
                                    onRemove: () => { setFirst(0); handleSelect({}); },
                                }]
                                : []),
                            ...(startDate && endDate
                                ? [{
                                    key: 'range',
                                    label: `${dayjs(startDate).format('DD MMM')} – ${dayjs(endDate).format('DD MMM')}`,
                                    tone: 'teal',
                                    onRemove: () => {
                                        setStartDate(null);
                                        setEndDate(null);
                                        setFirst(0);
                                        updatedData(ticketList, null, null, null, selectedOption?.id);
                                    },
                                }]
                                : []),
                        ]}
                        activeFilterCount={(selectedOption?.id ? 1 : 0) + (startDate && endDate ? 1 : 0)}
                        onClearAll={() => {
                            setStartDate(null);
                            setEndDate(null);
                            setSelectedOption({});
                            setFirst(0);
                            onGlobalFilterChange({ target: { value: '' } });
                            updatedData(ticketList);
                        }}
                    />

                    {/* Mobile Cards (< 768px) */}
                    <div className="d-md-none d-flex flex-column" style={{ gap: '12px' }}>
                        {(loading || isTicketLoading) && (!updatedTicketList || updatedTicketList.length === 0) ? (
                            <TableSkeleton variant="cards" rows={4} withAvatar={false} />
                        ) : updatedTicketList?.length > 0 ? (
                            updatedTicketList.map((rowData, idx) => (
                                <div key={rowData?.id || idx} className="hrms-card" style={{ padding: '14px', borderRadius: '12px' }}>
                                    <div className="mb-2">
                                        <div className="text-truncate" style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>
                                            {truncateWords(rowData?.title) || '-'}
                                        </div>
                                        <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '2px' }}>
                                            {truncateWords(rowData?.project_name) || '-'} · {truncateWords(rowData?.reported_by_name) || '-'}
                                        </div>
                                    </div>
                                    <div className="d-flex align-items-center justify-content-between pt-2" style={{ borderTop: '1px solid #F1F5F9', gap: '8px' }}>
                                        <StatusColumn rowData={rowData} />
                                        <div className="action-btn">
                                            <a className="cursor_pointer" onClick={() => openModelFunc(rowData)} title="View Details"><i className="ti ti-eye" /></a>
                                            <a className="cursor_pointer" onClick={() => navigat(PATHS?.EDIT_TICKET, { state: rowData })} title="Edit"><i className="ti ti-edit" /></a>
                                            <a className="delete cursor_pointer" onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedTicketList(rowData) }} title="Delete"><i className="ti ti-trash" /></a>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="hrms-card text-center" style={{ padding: '32px', color: '#64748B', fontSize: '13.5px' }}>Ticket Not Found.</div>
                        )}
                    </div>

                    {/* Desktop DataTable */}
                    <div className="d-none d-md-block">
                        {(loading || isTicketLoading) && (!updatedTicketList || updatedTicketList.length === 0) ? (
                            <TableSkeleton variant="table" rows={6} columns={6} withAvatar={false} />
                        ) : (
                            <div className="card p-0 overflow-hidden">
                                <div className="table-responsive">
                                    <DataTable
                                        value={updatedTicketList?.length > 0 ? updatedTicketList : []}
                                        paginator
                                        first={first}
                                        rows={perPage}
                                        onPage={(e) => setFirst(e.first)}
                                        globalFilter={globalFilterValue}
                                        globalFilterFields={['title', 'project_name', 'reported_by_name']}
                                        sortField={sortField}
                                        sortOrder={sortOrder}
                                        onSort={handleSort}
                                        currentPageReportTemplate='Showing {first} to {last} of {totalRecords} tickets'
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
                                        emptyMessage={<span style={{ textAlign: 'center', display: 'block', padding: '24px', color: '#64748B' }}>Ticket Not Found.</span>}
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
                                            field="title"
                                            header="Ticket Name"
                                            sortable
                                            style={{ minWidth: '13rem', textTransform: 'capitalize' }}
                                            body={(rowData) => (
                                                <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>
                                                    {truncateWords(rowData?.title) || '-'}
                                                </span>
                                            )}
                                        />

                                        <Column
                                            field="project_name"
                                            header="Project"
                                            style={{ minWidth: '11rem', textTransform: 'capitalize' }}
                                            body={(rowData) => (
                                                <span style={{ color: '#334155', fontSize: '13px' }}>
                                                    {truncateWords(rowData?.project_name) || '-'}
                                                </span>
                                            )}
                                        />

                                        <Column
                                            field="created_at"
                                            header="Created Date"
                                            sortable
                                            style={{ minWidth: '9.5rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => (
                                                <span style={{ color: '#475569', fontSize: '12.5px' }}>
                                                    {rowData?.created_at ? momentDateFormat(rowData.created_at, DateFormat?.DATE_FORMAT) : '-'}
                                                </span>
                                            )}
                                        />

                                        <Column
                                            field="reported_by_name"
                                            header="Reported By"
                                            style={{ minWidth: '11rem', textTransform: 'capitalize' }}
                                            body={(rowData) => (
                                                <span style={{ color: '#334155', fontSize: '13px' }}>
                                                    {truncateWords(rowData?.reported_by_name) || '-'}
                                                </span>
                                            )}
                                        />

                                        <Column
                                            field="status"
                                            header="Status"
                                            sortable
                                            style={{ minWidth: '9.5rem' }}
                                            body={(rowData) => <StatusColumn rowData={rowData} />}
                                        />

                                        <Column
                                            field="actions"
                                            header="Actions"
                                            style={{ minWidth: '9.5rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => (
                                                <div className="action-btn">
                                                    <a className="cursor_pointer" onClick={() => openModelFunc(rowData)} title="View Details">
                                                        <i className="ti ti-eye" />
                                                    </a>
                                                    <a className="cursor_pointer" onClick={() => navigat(PATHS?.EDIT_TICKET, { state: rowData })} title="Edit Ticket">
                                                        <i className="ti ti-edit" />
                                                    </a>
                                                    <a className="delete cursor_pointer" onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedTicketList(rowData) }} title="Delete Ticket">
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

            <div className={`modal custom-modal ${assignTaskViewModal ? "fade show d-block" : "d-none"}`}
                id="ticketDetailsModal" tabIndex={-1} role="dialog" aria-labelledby="ticketDetailsModalTitle" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '580px' }}>
                    <div className="modal-content hrms-modal-flex border-0" style={{ borderRadius: '16px' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h6 className="modal-title mb-1" id="ticketDetailsModalTitle" style={{ color: '#FFFFFF', fontSize: '16px', fontWeight: 600 }}>
                                    Ticket Details
                                </h6>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    {selectedTicketList?.project_name ? `${selectedTicketList.project_name} · ` : ''}{selectedTicketList?.title || 'Ticket Overview'}
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeModelFunc() }} />
                        </div>

                        <div className="modal-body" style={{ padding: '20px 22px' }}>
                            <div className="row g-2 mb-3">
                                <div className="col-12 col-sm-7">
                                    <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #EEF2F6', backgroundColor: '#FFFFFF' }}>
                                        <div style={{ fontSize: '11px', fontWeight: 500, color: '#64748B', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Ticket Name</div>
                                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A' }}>{selectedTicketList?.title || '—'}</div>
                                    </div>
                                </div>
                                <div className="col-12 col-sm-5">
                                    <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #EEF2F6', backgroundColor: '#FFFFFF' }}>
                                        <div style={{ fontSize: '11px', fontWeight: 500, color: '#64748B', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Created Date</div>
                                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>{momentNormalDateFormat(selectedTicketList?.created_at, DateFormat?.DATE_DASH_TIME_FORMAT, DateFormat?.DATE_FORMAT) || '—'}</div>
                                    </div>
                                </div>
                                <div className="col-6">
                                    <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #EEF2F6', backgroundColor: '#FFFFFF' }}>
                                        <div style={{ fontSize: '11px', fontWeight: 500, color: '#64748B', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Project</div>
                                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A' }}>{selectedTicketList?.project_name || '—'}</div>
                                    </div>
                                </div>
                                <div className="col-6">
                                    <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #EEF2F6', backgroundColor: '#FFFFFF' }}>
                                        <div style={{ fontSize: '11px', fontWeight: 500, color: '#64748B', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Status</div>
                                        {(() => {
                                            const tk = TaskStatus[selectedTicketList?.status] || TaskStatus.open;
                                            const cls = selectedTicketList?.status === 'resolved' ? 'status-success' : 'status-danger';
                                            return (
                                                <span className={`badge status_font ${cls}`}>
                                                    <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: tk?.dot || '#DC2626', display: 'inline-block' }} />
                                                    {tk?.label || selectedTicketList?.status || '—'}
                                                </span>
                                            );
                                        })()}
                                    </div>
                                </div>
                            </div>

                            {selectedTicketList?.assigned_employee_names && (
                                <div className="mb-3" style={{ padding: '12px', borderRadius: '10px', border: '1px solid #EEF2F6', backgroundColor: '#FFFFFF' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748B', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Team Members</div>
                                    <div className="d-flex flex-wrap" style={{ gap: '6px' }}>
                                        {selectedTicketList.assigned_employee_names.split(",").map((n) => n.trim()).filter(Boolean).map((name, index) => (
                                            <span key={index} style={{ padding: '4px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 500, backgroundColor: '#F1F5F9', color: '#0F172A' }}>
                                                {name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="hrms-reason-box" style={{ padding: '14px 16px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #EEF2F6' }}>
                                <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748B', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Ticket Description</div>
                                <div>{QuillContentRowWise(selectedTicketList?.description ? selectedTicketList.description : "")}</div>
                            </div>
                        </div>

                        <div className="modal-footer justify-content-end">
                            <button type="button" className="btn btn-light" style={{ height: '38px', minWidth: '88px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600 }} onClick={() => { closeModelFunc() }}>Close</button>
                        </div>
                    </div>
                </div>
            </div>
            {
                assignTaskViewModal && (
                    <div className="modal-backdrop fade show"></div>
                )
            }

            <div className={`modal custom-modal  ${projectEditModal ? "fade show d-block " : "d-none"}`}
                id="addnotesmodal" tabIndex={-1} role="dialog" aria-labelledby="addnotesmodalTitle" aria-hidden="true">
                <div className="modal-dialog modal-md modal-dialog-centered" role="document" >
                    <div className="modal-content border-0">
                        <div className="modal-header bg-primary" style={{ borderRadius: '10px 10px 0px 0px' }}>
                            <h3 className="modal-title fs-5">{projectEditModal ? 'Edit Attendance Details' : 'Add Attendance Details'} </h3>
                            <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeAttendanceModel() }} />
                        </div>

                        <div className="modal-body">
                            <div className="row">
                                {
                                    selectedEmployee &&
                                    <div className="col-12 justify-content-center">
                                        <div className="mb-3">
                                            <div className="row">
                                                {[
                                                    // { label: "Employee Id", value: selectedEmployee?.employee_id },
                                                    // { label: "Name", value: selectedEmployee?.name },
                                                    // { label: "Gender", value: selectedEmployee?.gender == "M" ? "Male" : selectedEmployee?.gender == "F" ? "Female" : "Other" },
                                                    { label: "Work Hours", value: getWorkingHours(watch('checkIn') ? dayjs(watch('checkIn')).format("HH:mm:ss") : 0, dayjs(watch('checkOut') || dayjs()).format("HH:mm:ss"), getBreakMinutes(watch('breaks') || 0)) || 0 },
                                                    { label: "Total Break", value: getBreakMinutes(watch('breaks')) + 'm' || '-' },
                                                ].map((item, index) => (
                                                    <div className='col-12 col-sm-6'>
                                                        <div key={index} className="card border-1 zoom-in them-light shadow-sm m-1 ">
                                                            <div className="card-body text-center m-1 p-1">
                                                                <p className="fw-semibold fs-4 text-custom-theam ">{item.label}</p>
                                                                <h5 className="fw-semibold text-dark mb-0 fs-5">
                                                                    {item.value || '-'}
                                                                </h5>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                }
                            </div>
                            <form onSubmit={handleSubmit(onSubmitData)}>
                                <div className='row col-12 col-md-12 '>
                                    <div className="mb-3">
                                        <label htmlFor="gender1" className="form-label fw-semibold">
                                            Select Employee<span className="text-danger ms-1">*</span>
                                        </label>
                                        <Controller
                                            name={AstroInputTypesEnum.EMPLOYEE}
                                            control={control}
                                            rules={{ required: "Select employee" }}
                                            render={({ field }) => (
                                                <ThemeSelect
                                                    id="gender1"
                                                    name={field.name}
                                                    value={field.value ?? ''}
                                                    onBlur={field.onBlur}
                                                    placeholder="Select employee"
                                                    isInvalid={Boolean(errors[AstroInputTypesEnum.EMPLOYEE])}
                                                    onChange={(e) => {
                                                        field.onChange(e);
                                                        const selectedId = e.target.value;
                                                        const selectedObj = customerList.find((c) => String(c.id) === String(selectedId));
                                                        setSelectedEmployee(selectedObj || null);
                                                        setValue(AstroInputTypesEnum?.EMPLOYEE_ID, selectedObj?.id || '');
                                                    }}
                                                >
                                                    <option value="">Select employee</option>
                                                    {selectOptionCustomer(customerList)}
                                                </ThemeSelect>
                                            )}
                                        />
                                        <label className="errorc ps-1 pt-1">
                                            {errors[AstroInputTypesEnum.EMPLOYEE]?.message}
                                        </label>
                                    </div>

                                    <div className="mb-3">
                                        <div className="col-12 ">
                                            <label htmlFor="dob1" className="form-label fw-semibold">
                                                Date <span className="text-danger ms-1">*</span>
                                            </label>
                                            <Controller
                                                name="dob1"
                                                control={control}
                                                rules={{ required: "Date is required" }}
                                                render={({ field }) => (
                                                    <DatePicker
                                                        id="dob1"
                                                        picker="date"
                                                        className="form-control custom-datepicker w-100"
                                                        format={DateFormat?.DATE_FORMAT} // ✅ change format as needed
                                                        value={field.value ? dayjs(field.value, DateFormat?.DATE_FORMAT) : null}
                                                        // onChange={(date) => field.onChange(date ? date.toISOString() : null)}                                                        allowClear={false}
                                                        onChange={(date) => field.onChange(date ? dayjs(date).format(DateFormat?.DATE_FORMAT) : null)}
                                                    />
                                                )}
                                            />

                                            {/* ✅ Error Message */}
                                            {errors.dob1 && (
                                                <small className="text-danger">{errors.dob1.message}</small>
                                            )}
                                        </div>
                                    </div>


                                    <div className="mb-3">
                                        <div className='row'>
                                            <div className="col-12 col-md-6">
                                                <label htmlFor="checkIn" className="form-label fw-semibold">
                                                    Check In Time <span className="text-danger ms-1">*</span>
                                                </label>
                                                <Controller
                                                    name="checkIn"
                                                    control={control}
                                                    rules={{ required: "Check In time is required" }}
                                                    render={({ field }) => (
                                                        <DatePicker
                                                            {...field}
                                                            id="checkIn"
                                                            className="form-control custom-datepicker w-100"
                                                            picker="time"
                                                            format={TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT}
                                                            value={field.value}
                                                            onChange={(time) => field.onChange(time)}
                                                            allowClear={false}
                                                        />
                                                    )}
                                                />
                                                {errors.checkIn && (
                                                    <span className="text-danger small">{errors.checkIn.message}</span>
                                                )}
                                            </div>
                                            <div className="col-12 col-md-6">
                                                <label htmlFor="checkOut" className="form-label fw-semibold">
                                                    Check Out Time <span className="text-danger ms-1">*</span>
                                                </label>
                                                <Controller
                                                    name="checkOut"
                                                    control={control}
                                                    rules={{ required: "Check Out time is required" }}
                                                    render={({ field }) => (
                                                        <DatePicker
                                                            {...field}
                                                            id="checkOut"
                                                            className="form-control custom-datepicker w-100"
                                                            picker="time"
                                                            format={TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT}
                                                            value={field.value}
                                                            onChange={(time) => field.onChange(time)}
                                                            allowClear={false}
                                                        />
                                                    )}
                                                />
                                                {errors.checkOut && (
                                                    <span className="text-danger small">{errors.checkOut.message}</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mb-3">
                                        {fields.map((field, index) => (
                                            <div className="row g-3 mb-3" key={field.id}>

                                                <div className={`col-12  ${fields.length > 1 ? 'col-md-5' : 'col-md-6'}`}>
                                                    <label
                                                        htmlFor={`breaks[${index}].start`}
                                                        className="form-label fw-semibold"
                                                    >
                                                        Break In Time <span className="text-danger">*</span>
                                                    </label>

                                                    <Controller
                                                        name={`breaks.${index}.start`}
                                                        control={control}
                                                        rules={{ required: "Break In is required" }}
                                                        render={({ field, fieldState: { error } }) => (
                                                            <>
                                                                <DatePicker
                                                                    id={`breakIn-${index}`}
                                                                    className="form-control custom-datepicker w-100"
                                                                    picker="time"
                                                                    format={TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT}
                                                                    value={field.value ? dayjs(field.value, TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null}
                                                                    onChange={(time) =>
                                                                        field.onChange(time ? dayjs(time).format(TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null)
                                                                    }
                                                                    allowClear={false}
                                                                />
                                                                {error && (
                                                                    <small className="text-danger">{error.message}</small>
                                                                )}
                                                            </>
                                                        )}
                                                    />
                                                </div>

                                                <div className="col-12 col-md-6">
                                                    <label
                                                        htmlFor={`breaks[${index}].end`}
                                                        className="form-label fw-semibold"
                                                    >
                                                        Break Out Time <span className="text-danger">*</span>
                                                    </label>

                                                    <Controller
                                                        name={`breaks.${index}.end`}
                                                        control={control}
                                                        rules={{ required: "Break Out is required" }}
                                                        render={({ field, fieldState: { error } }) => (
                                                            <>
                                                                <DatePicker
                                                                    id={`breakOut-${index}`}
                                                                    className="form-control custom-datepicker w-100"
                                                                    picker="time"
                                                                    format={TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT}
                                                                    value={field.value ? dayjs(field.value, TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null}
                                                                    onChange={(time) =>
                                                                        field.onChange(time ? dayjs(time).format(TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null)
                                                                    }
                                                                    allowClear={false}
                                                                />
                                                                {error && (
                                                                    <small className="text-danger">{error.message}</small>
                                                                )}
                                                            </>
                                                        )}
                                                    />
                                                </div>

                                                {fields.length > 1 && (
                                                    <div className="col-12 col-md-1 d-flex align-items-end">
                                                        <button
                                                            type="button"
                                                            className="btn text-white bg-danger btn-sm mb-1"
                                                            style={{ border: "1px solid transparent" }}
                                                            onMouseEnter={(e) =>
                                                                (e.currentTarget.style.border = "1px solid #fa896b")
                                                            }
                                                            onMouseLeave={(e) =>
                                                                (e.currentTarget.style.border = "1px solid transparent")
                                                            }
                                                            onClick={() => remove(index)}
                                                        >
                                                            <IoClose />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}

                                        {/* ✅ Add Break Row */}
                                        <button
                                            type="button"
                                            className="btn btn-primary"
                                            onClick={() => append({ start: null, end: null })}
                                        >
                                            + Add Break
                                        </button>
                                    </div>
                                </div>

                                <div className="modal-footer justify-content-center mb-3">

                                    <button type='button' className="btn btn-danger m-2" onClick={() => { closeAttendanceModel(); }}>Cancel</button>
                                    <button type='submit' className="btn btn-primary" >Submit</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div >
            {
                projectEditModal && (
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


