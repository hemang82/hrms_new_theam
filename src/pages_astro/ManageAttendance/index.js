import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../layout/Header';
import Slidebar from '../../layout/Slidebar';
import SubNavbar from '../../layout/SubNavbar';
import { updateLoanDetails, loanDetails, addDisbursementLoan, addLeaves, addAttendance, editAttendance, approveFullDay } from '../../utils/api.services';
import { ExportToCSV, ExportToExcel, ExportToPdf, SWIT_DELETE, SWIT_DELETE_SUCCESS, SWIT_FAILED, TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import profile_image from '../../assets/Images/default.jpg'
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { STALE_MS, getCustomerListThunk, setLoader, getlistAttendanceThunk, updateAttendanceList } from '../../Store/slices/MasterSlice';
import Constatnt, { AwsFolder, Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, convertToUTC, formatDate, formatDateDyjs, formatDateIncommingDyjs, formatIndianPrice, getBreakMinutes, getFileNameFromUrl, getLoanStatusObject, getLocalStorageItem, getWorkingHours, getWorkingHoursDetails, momentDateFormat, momentTimeFormate, openModel, selectOption, selectOptionCustomer, textInputValidation, truncateWords } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import Pagination from '../../component/Pagination';
import { AstroInputTypesEnum, AttendanceStatus, DateFormat, EMPLOYEE_STATUS, getAttendanceStatusColor, getStatus, InputRegex, LEAVE_TYPE_LIST, PAYMENT_STATUS, STATUS_COLORS, TimeFormat } from '../../config/commonVariable';
import { RiAddCircleFill, RiRestartLine, RiUserReceivedLine } from 'react-icons/ri';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import ThemeSelect from '../../components/ui/ThemeSelect';
import { DatePicker, ConfigProvider } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/en'; // or your locale
import { IoAddCircleOutline, IoClose } from 'react-icons/io5';
import { PATHS } from '../../Router/PATHS';
// import moment from 'moment';
import moment from 'moment-timezone';
import Spinner from '../../component/Spinner';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
const cloneDeep = (value) => JSON.parse(JSON.stringify(value ?? []));
import { FaDownload } from 'react-icons/fa';
import { FiCalendar, FiRotateCcw, FiArrowRight } from 'react-icons/fi';
import TableSkeleton from '../../components/ui/TableSkeleton';
import ExecutiveFilterBar, { SegmentedControl, StatusFilterPill } from '../../components/ui/ExecutiveFilterBar';
import EmptyState from '../../components/ui/EmptyState';

dayjs.extend(utc);
dayjs.extend(timezone);

export default function ManageAttendance() {

    let navigat = useNavigate();
    const dispatch = useDispatch();

    const dateFormat = 'YYYY-MM-DD';

    const [totalRows, setTotalRows] = useState(0);

    const { attendanceList: { data: attendanceList }, loadingByKey, lastFetched } = useSelector((state) => state.masterslice);
    const { customerList: { data: customerList } } = useSelector((state) => state.masterslice);
    const { customModel } = useSelector((state) => state.masterslice);
    const isAttendanceLoading = (loadingByKey?.attendanceList || 0) > 0;

    // const { register, handleSubmit, setValue, clearErrors, reset, watch, trigger, control, formState: { errors } } = useForm();
    const {
        register,
        handleSubmit,
        setValue,
        clearErrors,
        reset,
        watch,
        control,
        trigger,
        formState: { errors },
    } = useForm({
        defaultValues: {
            breaks: [{ start: null, end: null }], // ✅ at least one row
        },
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: "breaks",
    });

    const ALLSTATUS_LIST = [
        // { key: "", value: "ALL STATUS" },
        { key: "2", value: "Pending" },
        { key: "1", value: "Accepted" },
        { key: "0", value: "Cancelled" },
    ];

    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [selectedAttendance, setSelectedAttendance] = useState({})
    const [loading, setLoading] = useState(false);
    const [globalFilterValue, setGlobalFilterValue] = useState('');
    const debounce = useDebounce(globalFilterValue, SEARCH_DELAY);
    const [filters, setFilters] = useState({ global: { value: '' } });
    const [statusModal, setStatusModal] = useState(false);
    const INTERN_FILTER_OPTIONS = [
        { key: "", value: "All Types" },
        { key: "0", value: "Permanent" },
        { key: "1", value: "Intern" }
    ];
    const [internStatus, setInternStatus] = useState(INTERN_FILTER_OPTIONS[1]);
    const [selectedOption, setSelectedOption] = useState({});
    const [sortField, setSortField] = useState(null);
    const [sortOrder, setSortOrder] = useState(-1);

    const localStartDate = JSON.parse(localStorage.getItem(Constatnt?.START_DATE)) || null;
    const localEndDate = JSON.parse(localStorage.getItem(Constatnt?.END_DATE)) || null;
    const localEMPID = JSON.parse(localStorage.getItem(Constatnt?.EMP_ID)) || null;
    const localEmpLeaveCompany = JSON.parse(localStorage.getItem(Constatnt?.EMP_LEAVE_COMPANY)) || "0";


    const [startDate, setStartDate] = useState(localStartDate ? dayjs(localStartDate) : dayjs().startOf("month")); // ✅ start of previous month
    const [endDate, setEndDate] = useState(localEndDate ? dayjs(localEndDate) : dayjs());
    const [perPage, setPerPage] = useState(15);
    const [first, setFirst] = useState(0);
    const [page, setPage] = useState(1);
    const [showProofImage, setShowProofImage] = useState(null);
    const [proofFileName, setProofFileName] = useState('');
    const [is_loding, setIs_loading] = useState(false);
    const [updatedAttendanceList, setUpdateAttendanceList] = useState([]);
    const [attendanceEditModal, setAttendanceEditModel] = useState(false);
    const [isAddAttendanceMode, setIsAddAttendanceMode] = useState(false);
    const [modalSubmitting, setModalSubmitting] = useState(false);
    const [employeeStatus, setEmployeeStatus] = useState(EMPLOYEE_STATUS[0]);

    // Approve Full Day Modal State
    const [approveModal, setApproveModal] = useState(false);
    const [approveData, setApproveData] = useState({
        emp_id: '',
        name: '',
        work_date: '',
        attendance_type: 'full',
        remainingMinutes: 0
    });
    const [approveLoading, setApproveLoading] = useState(false);

    useEffect(() => {
        if (!customerList || customerList.length === 0) {
            const request = {
                emp_leave_company: localEmpLeaveCompany ? localEmpLeaveCompany : employeeStatus?.key,
            };
            dispatch(getCustomerListThunk(request));
        }
        setSelectedOption({})
    }, [localEmpLeaveCompany])

    const updatedData = (attendanceList, startDate, endDate) => {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0); // normalize start date
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // include full day for end date
        const modified = [];
        for (let i = 0; i < attendanceList.length; i++) {
            const item = attendanceList[i];
            if (item?.dates) {
                for (let j = 0; j < item.dates.length; j++) {
                    const dates = item.dates[j];
                    const currentDate = new Date(dates?.date);
                    if (currentDate >= start && currentDate <= end) {
                        modified.push({
                            emp_id: item?.emp_id,
                            name: item?.name,
                            date: dates?.date,
                            dateMs: currentDate.getTime(), // Parse timestamp once
                            type: dates?.type,
                            status: dates?.status,
                            checkInTimes: dates?.checkInTimes,
                            checkOutTimes: dates?.checkOutTimes,
                            actual_checkout: dates?.actual_checkout ?? dates?.actual_checkout_time ?? dates?.actualCheckoutTime ?? null,
                            breaks: dates?.breaks,
                            remainingMinutes: dates?.remainingMinutes ?? dates?.remaining_minutes ?? 0,
                            attendance_type: dates?.attendance_type || dates?.type || "full",
                        });
                    }
                }
            }
        }
        const sorted = modified.sort((a, b) => b.dateMs - a.dateMs); // High-performance numeric sort
        setUpdateAttendanceList(sorted);
    }

    useEffect(() => {
        if (attendanceList && attendanceList?.length > 0 && startDate && endDate) {
            updatedData(attendanceList, startDate, endDate);
        } else {
            setUpdateAttendanceList([])
        }
    }, [attendanceList, employeeStatus, startDate, endDate]);

    useEffect(() => {
        const last = lastFetched?.attendanceList || 0;
        const isStale = !attendanceList || attendanceList.length === 0 || Date.now() - last > STALE_MS;
        if (isStale) {
            let request = {
                start_date: startDate ? formatDateDyjs(startDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
                end_date: endDate ? formatDateDyjs(endDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
                employee_id: localEMPID ? localEMPID : "",
                status: selectedOption?.key || "",
                emp_leave_company: localEmpLeaveCompany ? localEmpLeaveCompany : employeeStatus?.key,
                is_intern: internStatus?.key || "",
            };
            dispatch(getlistAttendanceThunk(request));
        }
    }, []);

    useEffect(() => {

        const selectedObj = localEMPID ? customerList?.find((c) => String(c.id) == String(localEMPID)) : null;
        const employeLeaveCompany = EMPLOYEE_STATUS?.find((c) => String(c.key) == String(localEmpLeaveCompany));

        handleSelect(selectedObj || { id: "", name: "All Employees" });
        if (employeLeaveCompany) {
            setEmployeeStatus(employeLeaveCompany);
        }

    }, [customerList, localEMPID, localEmpLeaveCompany])

    const handleDelete = (is_true) => {
        if (is_true) {
            // dispatch(setLoader(true));
            // let submitData = {
            //     loan_id: selectedAttendance?.id,
            //     is_deleted: true,
            // }
            // updateLoanDetails(submitData).then((response) => {
            //     if (response.status_code === Codes?.SUCCESS) {

            //         setis_load(false)
            //         const updatedList = attendanceList?.filter((item) => item.id !== selectedAttendance?.id)
            //         dispatch(updateLoanList({
            //             ...attendanceList,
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

    const onPageChange = (Data) => {
        setPage(Data)
    }

    const onSubmitData = async (data) => {
        setModalSubmitting(true);
        let sendRequest = {
            employee_id: selectedEmployee?.id,
            date: formatDateIncommingDyjs(data?.dob1, DateFormat?.DATE_FORMAT, DateFormat?.DATE_DASH_TIME_FORMAT),
            check_in_time: data?.checkIn ? dayjs(data.checkIn).format("HH:mm") : null,
            check_out_time: data?.checkOut ? dayjs(data.checkOut).format("HH:mm") : null,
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

        try {
            if (isAddAttendanceMode) {
                const response = await addAttendance(sendRequest);
                if (response?.code == Codes.SUCCESS) {
                    TOAST_SUCCESS(response?.message);
                    closeAttendanceModel();
                    const refreshReq = {
                        start_date: startDate ? formatDateDyjs(startDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
                        end_date: endDate ? formatDateDyjs(endDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
                        employee_id: selectedOption?.id || "",
                        emp_leave_company: employeeStatus?.key || "0",
                    };
                    if (internStatus?.key !== "") refreshReq.is_intern = internStatus.key;
                    dispatch(getlistAttendanceThunk(refreshReq));
                } else {
                    TOAST_ERROR(response?.message);
                }
            } else {
                const response = await editAttendance(sendRequest);
                if (response?.code == Codes.SUCCESS) {
                    TOAST_SUCCESS(response?.message);

                    let updatedList = cloneDeep(updatedAttendanceList);
                    let target = updatedList.find(item => item.emp_id == selectedEmployee?.id && item.date == sendRequest?.date);
                    if (!target) {
                        target = updatedList.find(item => item.emp_id == selectedEmployee?.id);
                    }

                    if (target) {
                        target.checkInTimes = data?.checkIn ? [convertToUTC(sendRequest?.date, sendRequest?.check_in_time, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT)] : [];
                        target.checkOutTimes = data?.checkOut ? [convertToUTC(sendRequest?.date, sendRequest?.check_out_time, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT)] : [];
                        target.breaks = Array.isArray(data?.breaks) && data?.breaks?.length > 0 ? sendRequest?.breaks?.map(b => ({
                            start: b?.start ? convertToUTC(sendRequest?.date, b.start, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT) : null,
                            end: b?.end ? convertToUTC(sendRequest?.date, b.end, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT) : null
                        })) : [];
                    }

                    setUpdateAttendanceList(updatedList);
                    closeAttendanceModel();
                } else {
                    TOAST_ERROR(response?.message);
                }
            }
        } catch (error) {
            TOAST_ERROR('Something went wrong');
        } finally {
            setModalSubmitting(false);
        }
    }

    console.log("updatedAttendanceList", updatedAttendanceList);


    const openModelFunc = (data) => {
        setStatusModal(true)
        setSelectedAttendance(data)
    }

    const closeModelFunc = () => {
        setStatusModal(false)
        setSelectedAttendance({})
    }

    const openAddAttendanceModel = () => {
        setIsAddAttendanceMode(true);
        setSelectedAttendance({});
        setSelectedEmployee(null);
        reset({
            [AstroInputTypesEnum.EMPLOYEE]: '',
            dob1: dayjs().format(DateFormat?.DATE_FORMAT),
            checkIn: null,
            checkOut: null,
            breaks: [{ start: null, end: null }],
        });
        setAttendanceEditModel(true);
    };

    const openAttendanceModel = (attendanceData) => {
        setIsAddAttendanceMode(false);
        setAttendanceEditModel(true);
        setSelectedAttendance(attendanceData);

        const formattedBreaks = attendanceData?.breaks?.length > 0
            ? attendanceData.breaks.map(b => ({
                start: b.start ? dayjs(momentTimeFormate(b.start, 'HH:mm:ss'), 'HH:mm:ss').format(TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null,
                end: b.end ? dayjs(momentTimeFormate(b.end, 'HH:mm:ss'), 'HH:mm:ss').format(TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null
            }))
            : [{ start: null, end: null }];

        setValue('breaks', formattedBreaks);
        const selectedObj = customerList?.find((c) => String(c.id) === String(attendanceData?.emp_id));
        setSelectedEmployee(selectedObj || null);
        setValue(AstroInputTypesEnum?.EMPLOYEE, selectedObj?.id || '');

        setValue('dob1', attendanceData?.date ? dayjs(attendanceData?.date).format(DateFormat?.DATE_FORMAT) : null);
        setValue('checkIn', attendanceData?.checkInTimes?.[0] ? dayjs(`${attendanceData.date} ${momentTimeFormate(attendanceData.checkInTimes[0], 'HH:mm:ss')}`, 'YYYY-MM-DD HH:mm:ss') : null);
        setValue('checkOut', attendanceData?.checkOutTimes?.[0] ? dayjs(`${attendanceData.date} ${momentTimeFormate(attendanceData.checkOutTimes[0], 'HH:mm:ss')}`, 'YYYY-MM-DD HH:mm:ss') : null);
    }

    const closeAttendanceModel = () => {
        setAttendanceEditModel(false);
        setIsAddAttendanceMode(false);
        setSelectedAttendance({});
        setSelectedEmployee(null);
        reset({
            [AstroInputTypesEnum.EMPLOYEE]: '',
            dob1: null,
            checkIn: null,
            checkOut: null,
            breaks: [{ start: null, end: null }],
        });
    }

    const openApproveModal = (rowData) => {
        const checkIns = rowData?.checkInTimes || [];
        const checkOuts = rowData?.checkOutTimes || [];
        const breaks = rowData?.breaks || [];
        const hasRemaining = Number(rowData?.remainingMinutes) > 0;
        const effectiveCheckout = (hasRemaining && rowData?.actual_checkout)
            ? rowData?.actual_checkout
            : (checkOuts[0] || null);

        const workHoursStr = getWorkingHours(checkIns[0], effectiveCheckout, getBreakMinutes(breaks.length > 0 ? breaks : [])) || "-";

        let workedMinutes = 0;
        if (checkIns[0] && effectiveCheckout) {
            const start = moment.utc(checkIns[0], "HH:mm:ss");
            let end = moment.utc(effectiveCheckout, "HH:mm:ss");
            if (end.isBefore(start)) end.add(1, "day");
            const breakMins = getBreakMinutes(breaks);
            workedMinutes = Math.max(0, Math.round(moment.duration(end.diff(start)).asMinutes() - breakMins));
        }

        setApproveData({
            emp_id: rowData?.emp_id,
            name: rowData?.name || '',
            work_date: rowData?.date ? dayjs(rowData.date).format('YYYY-MM-DD') : '',
            attendance_type: 'full',
            remainingMinutes: rowData?.remainingMinutes || 0,
            workHoursStr: workHoursStr,
            workedMinutes: workedMinutes,
        });
        setApproveModal(true);
    };

    const closeApproveModal = () => {
        setApproveModal(false);
        setApproveData({
            emp_id: '',
            name: '',
            work_date: '',
            attendance_type: 'full',
            remainingMinutes: 0,
            workHoursStr: '',
            workedMinutes: 0
        });
    };

    const handleApproveSubmit = async (e) => {
        if (e) e.preventDefault();
        try {
            setApproveLoading(true);
            const request = {
                emp_id: approveData?.emp_id,
                work_date: approveData?.work_date,
                attendance_type: approveData?.attendance_type, // 'full' or 'half'
                name: approveData?.name || ''
            };
            const response = await approveFullDay(request);
            if (
                String(response?.code) === "1" ||
                response?.status === true ||
                response?.code === Codes.SUCCESS ||
                response?.status_code === Codes.SUCCESS
            ) {
                TOAST_SUCCESS(response?.message || 'Attendance approved successfully');
                closeApproveModal();
                // Refresh attendance list
                const fetchRequest = {
                    start_date: startDate ? formatDateDyjs(startDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
                    end_date: endDate ? formatDateDyjs(endDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
                    employee_id: selectedOption?.id || (localEMPID ? localEMPID : ""),
                    status: selectedOption?.key || "",
                    emp_leave_company: employeeStatus?.key || (localEmpLeaveCompany ? localEmpLeaveCompany : "0"),
                    is_intern: internStatus?.key || "",
                };
                dispatch(getlistAttendanceThunk(fetchRequest));
            } else {
                TOAST_ERROR(response?.message || 'Failed to update attendance');
            }
        } catch (error) {
            TOAST_ERROR(error?.response?.data?.message || 'Something went wrong');
        } finally {
            setApproveLoading(false);
        }
    };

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
            const resolvedIsIntern = data?.hasOwnProperty('is_intern') ? data.is_intern : (internStatus?.key || "");
            const request = {
                start_date: data?.start_date ? formatDateDyjs(data.start_date, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
                end_date: data?.end_date ? formatDateDyjs(data.end_date, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
                employee_id: data?.employee_id || "",
                emp_leave_company: data?.emp_leave_company || employeeStatus?.key || "0",
            };
            if (resolvedIsIntern !== "" && resolvedIsIntern !== null && resolvedIsIntern !== undefined) {
                request.is_intern = resolvedIsIntern;
            }
            await dispatch(getlistAttendanceThunk(request));
            await setLocalDateFunction(data?.start_date, data.end_date, data?.employee_id, data?.emp_leave_company || employeeStatus?.key || "0");
            const nextEmpStatus = data?.emp_leave_company || employeeStatus?.key || "0";
            if (!customerList || customerList.length === 0 || String(nextEmpStatus) !== String(employeeStatus?.key)) {
                dispatch(getCustomerListThunk({ emp_leave_company: nextEmpStatus }));
            }
        } finally {
        }
    };

    // ---------------------------------- Export Data -----------------------------------------------

    const handleExportApiCall = async () => {
        dispatch(setLoader(true));
        let submitData = {
            search: globalFilterValue
        }
        const AttendanceExportData = updatedAttendanceList?.map((item, index) => ({
            id: index + 1,
            // employeeID: `${salary?.emp_id || '-'}`,
            Name: `${item?.name || '-'}`,
            Date: momentDateFormat(item?.date, DateFormat?.DATE_FORMAT) || '-',
            Day: momentDateFormat(item?.date, DateFormat?.DATE_WEEK_NAME_FORMAT) || '-',
            DayType: item?.type || '-',
            Status: getStatus(item?.status) || "-",
            CheckIN: item?.checkInTimes[0]?.length > 0 ? momentTimeFormate(item?.checkInTimes[0], TimeFormat.TIME_12_HOUR_FORMAT) || '-' : "-" || '-',
            CheckOUT: item?.checkOutTimes[0]?.length > 0 ? momentTimeFormate(item?.checkOutTimes[0], TimeFormat.TIME_12_HOUR_FORMAT) || '-' : "-" || '-',
            WorkingHours: item?.checkInTimes[0]?.length > 0 ? getWorkingHours(item?.checkInTimes[0], item?.checkOutTimes[0], getBreakMinutes(item?.breaks?.length > 0 ? item?.breaks : [] || 0)) || '-' : "-",
            BreakTime: item.breaks?.length > 0 ? getBreakMinutes(item.breaks) + 'm' : '-' || '-',
            TotalBreak: item.breaks.length > 0 ? item.breaks.map((b, index) => `Break ${index + 1}: ${momentTimeFormate(b.start, TimeFormat.DATE_TIME_12_HOUR_FORMAT)} - ${momentTimeFormate(b.end, TimeFormat.DATE_TIME_12_HOUR_FORMAT)} `).join(" | ") : "N/A",
        }));
        return { code: 1, data: AttendanceExportData }
    };

    const handleExportToExcelManage = async () => {
        const { code, data } = await handleExportApiCall();
        if (code == Codes.SUCCESS) {
            ExportToExcel(data, 'Attendance List');
        }
        dispatch(setLoader(false));
    };

    const restFunction = (sDate, eDate) => {
        localStorage.removeItem(Constatnt?.START_DATE);
        localStorage.removeItem(Constatnt?.END_DATE);
        localStorage.removeItem(Constatnt?.EMP_LEAVE_COMPANY);
        localStorage.removeItem(Constatnt?.EMP_ID);

        setStartDate(sDate)
        setEndDate(eDate)
        setInternStatus(INTERN_FILTER_OPTIONS[1])
        onChangeApiCalling({ start_date: sDate, end_date: eDate, is_intern: "0" });
    }

    const setLocalDateFunction = (sDate, eDate, emp_id, emp_leave_company) => {

        setStartDate(sDate)
        setEndDate(eDate)

        emp_leave_company && localStorage.setItem(Constatnt?.EMP_LEAVE_COMPANY, JSON.stringify(emp_leave_company));
        if (emp_id) {
            localStorage.setItem(Constatnt?.EMP_ID, JSON.stringify(emp_id));
        } else {
            localStorage.removeItem(Constatnt?.EMP_ID);
        }
        sDate && localStorage.setItem(Constatnt?.START_DATE, JSON.stringify(sDate));
        eDate && localStorage.setItem(Constatnt?.END_DATE, JSON.stringify(eDate));

    }

    const getAttendanceRowMeta = (rowData) => {
        const isGreater = Number(rowData?.remainingMinutes) > 0;
        const rowDateStr = rowData?.date ? moment(rowData.date).format('YYYY-MM-DD') : null;
        const todayStr = moment().format('YYYY-MM-DD');
        const isToday = rowDateStr === todayStr;

        const checkIns = rowData?.checkInTimes || [];
        const checkOuts = rowData?.checkOutTimes || [];
        const breaks = rowData?.breaks || [];
        const effectiveCheckout = (isGreater && rowData?.actual_checkout)
            ? rowData?.actual_checkout
            : (checkOuts[0] || null);

        let workedMinutes = 0;
        let hasWorkHours = false;
        if (checkIns[0] && effectiveCheckout) {
            const start = moment.utc(checkIns[0], "HH:mm:ss");
            let end = moment.utc(effectiveCheckout, "HH:mm:ss");
            if (end.isBefore(start)) end.add(1, "day");
            const breakMins = getBreakMinutes(breaks);
            workedMinutes = Math.max(0, Math.round(moment.duration(end.diff(start)).asMinutes() - breakMins));
            hasWorkHours = workedMinutes > 0;
        }

        const isFullDayCompleted = workedMinutes >= 500;
        const isNoWorkHours = !hasWorkHours;
        const isDisabled = isToday || isGreater || isFullDayCompleted || isNoWorkHours;

        const tooltipText = isToday
            ? "Disabled (Today is running, settlement not allowed)"
            : isFullDayCompleted
                ? "Disabled (8h 20m already fulfilled)"
                : isNoWorkHours
                    ? "Disabled (No work hours recorded)"
                    : isGreater
                        ? `Disabled (Remaining: ${rowData?.remainingMinutes} mins)`
                        : "Mark as Full/Half Day";

        const settleLabel = isToday
            ? "Running Day"
            : isFullDayCompleted
                ? "Completed (8h 20m+)"
                : isNoWorkHours
                    ? "No Work Hours"
                    : isGreater
                        ? `Settled (${rowData?.remainingMinutes}m)`
                        : "Settle Full Day";

        const workHoursDisplay = (!isToday && !effectiveCheckout)
            ? "-"
            : (isToday && !effectiveCheckout && checkIns[0])
                ? "Running"
                : (getWorkingHours(checkIns[0], effectiveCheckout, getBreakMinutes(breaks.length > 0 ? breaks : [])) || "-");

        const nameStr = rowData?.name || '-';
        const initials = nameStr === '-'
            ? '?'
            : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

        return {
            isGreater,
            isToday,
            effectiveCheckout,
            isDisabled,
            tooltipText,
            settleLabel,
            workHoursDisplay,
            initials,
            nameStr,
            checkInFormatted: checkIns[0]?.length > 0 ? momentTimeFormate(checkIns[0], TimeFormat.TIME_12_HOUR_FORMAT) || '—' : '—',
            checkOutFormatted: effectiveCheckout ? momentTimeFormate(effectiveCheckout, TimeFormat.TIME_12_HOUR_FORMAT) || '—' : (isToday && checkIns[0] ? '--:--' : '—'),
        };
    };

    const formatAttendanceStatus = (rawStatus) => {
        const raw = String(rawStatus || '').trim();
        const normalized = raw.toLowerCase();
        if (normalized === 'half-day work and half-day absent') {
            return { label: 'HD Work / Absent', title: raw };
        }
        const label = getStatus(rawStatus) || '-';
        return { label, title: label };
    };

    const getStatusDotColor = (statusVal) => {
        const normalized = String(statusVal || '').trim().toLowerCase();
        if (normalized === 'half-day work and half-day absent') return '#D97706';
        const cls = getAttendanceStatusColor(statusVal) || '';
        if (cls.includes('success')) return '#059669';
        if (cls.includes('warning')) return '#D97706';
        if (cls.includes('danger')) return '#DC2626';
        if (cls.includes('blue') || cls.includes('info') || cls.includes('primary')) return '#1F7494';
        return '#64748B';
    };

    const getStatusBadgeClass = (statusVal) => {
        const normalized = String(statusVal || '').trim().toLowerCase();
        if (normalized === 'half-day work and half-day absent') return 'status-warning';
        return getAttendanceStatusColor(statusVal) || 'bg-secondary';
    };

    const mobileFilteredRows = useMemo(() => {
        const q = globalFilterValue.trim().toLowerCase();
        if (!q) return updatedAttendanceList || [];
        return (updatedAttendanceList || []).filter((item) =>
            String(item?.name || '').toLowerCase().includes(q) ||
            String(item?.date || '').toLowerCase().includes(q) ||
            String(getStatus(item?.status) || '').toLowerCase().includes(q)
        );
    }, [updatedAttendanceList, globalFilterValue]);

    return (
        <>
            <div className="container-fluid mw-100">

                <SubNavbar title={"Attendance List"} header={'Attendance List'} />

                <div className="widget-content searchable-container list">

                    {/* Executive Two-Row Filter Bar (Option B Desktop / Option C Mobile) */}
                    <ExecutiveFilterBar
                        searchValue={globalFilterValue}
                        onSearchChange={(e) => { setFirst(0); onGlobalFilterChange(e); }}
                        onSearchClear={() => { setFirst(0); onGlobalFilterChange({ target: { value: '' } }); }}
                        searchPlaceholder="Search employee name or ID..."
                        actions={
                            <>
                                <button
                                    type="button"
                                    className="btn btn-light d-inline-flex align-items-center justify-content-center"
                                    style={{ height: '40px', padding: '0 13px', borderRadius: '10px', fontSize: '12.5px', gap: '6px', whiteSpace: 'nowrap' }}
                                    title="Reset Filters"
                                    onClick={() => { setFirst(0); restFunction(dayjs().startOf("month"), dayjs()); }}
                                >
                                    <FiRotateCcw size={14} />
                                    <span>Reset</span>
                                </button>

                                <button
                                    type="button"
                                    className="btn d-inline-flex align-items-center justify-content-center"
                                    style={{
                                        height: '40px',
                                        padding: '0 13px',
                                        borderRadius: '10px',
                                        backgroundColor: '#EAF4F8',
                                        border: '1px solid #1F7494',
                                        color: '#1F7494',
                                        fontSize: '12.5px',
                                        fontWeight: 600,
                                        gap: '6px',
                                        whiteSpace: 'nowrap',
                                    }}
                                    onClick={handleExportToExcelManage}
                                    title="Export Excel"
                                >
                                    <FaDownload size={12} />
                                    <span>Export Excel</span>
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-primary d-inline-flex align-items-center justify-content-center"
                                    style={{ height: '40px', padding: '0 14px', borderRadius: '10px', fontSize: '12.5px', gap: '6px', whiteSpace: 'nowrap' }}
                                    onClick={openAddAttendanceModel}
                                    title="Add Attendance"
                                >
                                    <IoAddCircleOutline size={17} />
                                    <span>Add Attendance</span>
                                </button>
                            </>
                        }
                        filters={
                            <>
                                <SegmentedControl
                                    ariaLabel="Employee type filter"
                                    options={INTERN_FILTER_OPTIONS.map((o) => ({ key: o.key, label: o.value }))}
                                    value={internStatus?.key ?? ''}
                                    onChange={(opt) => {
                                        const matched = INTERN_FILTER_OPTIONS.find((o) => o.key === opt.key) || INTERN_FILTER_OPTIONS[0];
                                        setFirst(0);
                                        setInternStatus(matched);
                                        onChangeApiCalling({
                                            start_date: startDate,
                                            end_date: endDate,
                                            employee_id: "",
                                            emp_leave_company: employeeStatus?.key || "0",
                                            is_intern: matched.key
                                        });
                                        handleSelect({ id: "", name: "All Employees" });
                                    }}
                                />

                                <div className="btn-group">
                                    <button
                                        className="btn btn-info dropdown-toggle d-inline-flex align-items-center text-truncate"
                                        type="button"
                                        data-bs-toggle="dropdown"
                                        aria-expanded="false"
                                        style={{ height: '40px', minHeight: '40px', maxWidth: '210px', gap: '4px', whiteSpace: 'nowrap', fontSize: '12.5px', padding: '0 12px', borderRadius: '10px' }}
                                    >
                                        <span style={{ color: '#64748B', fontWeight: 500 }}>Employee: </span>
                                        <span className="text-truncate" style={{ color: '#0F172A', fontWeight: 600 }}>
                                            {selectedOption?.name || 'All Employees'}
                                        </span>
                                    </button>
                                    <ul className="dropdown-menu" style={{ maxHeight: '300px', overflowY: 'auto', minWidth: '220px' }}>
                                        <li key="all">
                                            <button
                                                className={`dropdown-item ${!selectedOption?.id ? 'active' : ''}`}
                                                type="button"
                                                onClick={() => {
                                                    setFirst(0);
                                                    onChangeApiCalling({
                                                        start_date: startDate,
                                                        end_date: endDate,
                                                        employee_id: "",
                                                        emp_leave_company: employeeStatus?.key
                                                    });
                                                    handleSelect({ id: "", name: "All Employees" });
                                                }}
                                            >
                                                All Employees
                                            </button>
                                        </li>
                                        {(customerList || [])
                                            .filter(item => {
                                                if (!internStatus || internStatus.key === "") return true;
                                                if (internStatus.key === "1") return item.is_intern == "1" || item.is_intern === true;
                                                if (internStatus.key === "0") return item.is_intern == "0" || item.is_intern === false || !item.is_intern;
                                                return true;
                                            })
                                            .map((option) => (
                                                <li key={option.id}>
                                                    <button
                                                        className={`dropdown-item ${String(selectedOption?.id) === String(option.id) ? 'active' : ''}`}
                                                        type="button"
                                                        onClick={() => {
                                                            setFirst(0);
                                                            onChangeApiCalling({
                                                                start_date: startDate,
                                                                end_date: endDate,
                                                                employee_id: option?.id,
                                                                emp_leave_company: employeeStatus?.key
                                                            });
                                                            handleSelect(option);
                                                        }}
                                                    >
                                                        {option?.name}
                                                    </button>
                                                </li>
                                            ))}
                                    </ul>
                                </div>

                                <StatusFilterPill
                                    options={EMPLOYEE_STATUS}
                                    selected={employeeStatus}
                                    onSelect={(option) => {
                                        setFirst(0);
                                        onChangeApiCalling({
                                            start_date: startDate,
                                            end_date: endDate,
                                            emp_leave_company: option?.key,
                                            employee_id: ""
                                        });
                                        setEmployeeStatus(option);
                                        handleSelect({ id: "", name: "All Employees" });
                                    }}
                                />

                                <div className="d-flex align-items-center" style={{ gap: '6px' }}>
                                    <DatePicker
                                        className="custom-datepicker"
                                        format={DateFormat?.DATE_FORMAT}
                                        value={startDate}
                                        placeholder="Start Date"
                                        style={{ height: '40px', minHeight: '40px', width: '126px', borderRadius: '10px', backgroundColor: '#FFFFFF' }}
                                        onChange={(date) => {
                                            setStartDate(date);
                                            setEndDate(null);
                                        }}
                                    />
                                    <FiArrowRight size={13} color="#94A3B8" aria-hidden="true" style={{ flexShrink: 0 }} />
                                    <DatePicker
                                        className="custom-datepicker"
                                        format={DateFormat?.DATE_FORMAT}
                                        value={endDate}
                                        placeholder="End Date"
                                        style={{ height: '40px', minHeight: '40px', width: '126px', borderRadius: '10px', backgroundColor: '#FFFFFF' }}
                                        onChange={(end_date) => {
                                            setEndDate(end_date);
                                            setFirst(0);
                                            setPage(1);
                                            onChangeApiCalling({
                                                end_date: end_date,
                                                start_date: startDate,
                                                status: "",
                                                emp_leave_company: employeeStatus?.key,
                                                employee_id: selectedOption?.id ? selectedOption?.id : ""
                                            });
                                        }}
                                        disabled={!startDate}
                                        disabledDate={disabledEndDate}
                                    />
                                </div>
                            </>
                        }
                        chips={[
                            {
                                key: 'status',
                                label: employeeStatus?.value || 'Active',
                                tone: employeeStatus?.key === '1' ? 'red' : 'green',
                                dotColor: employeeStatus?.key === '1' ? '#DC2626' : '#059669',
                            },
                            ...(internStatus?.key && internStatus.key !== '0'
                                ? [{
                                    key: 'type',
                                    label: internStatus.value,
                                    tone: 'teal',
                                    onRemove: () => {
                                        setFirst(0);
                                        setInternStatus(INTERN_FILTER_OPTIONS[1]);
                                        onChangeApiCalling({ start_date: startDate, end_date: endDate, employee_id: "", emp_leave_company: employeeStatus?.key || "0", is_intern: "0" });
                                        handleSelect({ id: "", name: "All Employees" });
                                    },
                                }]
                                : []),
                            ...(selectedOption?.id
                                ? [{
                                    key: 'emp',
                                    label: selectedOption.name,
                                    tone: 'neutral',
                                    onRemove: () => {
                                        setFirst(0);
                                        handleSelect({ id: "", name: "All Employees" });
                                        onChangeApiCalling({ start_date: startDate, end_date: endDate, employee_id: "", emp_leave_company: employeeStatus?.key });
                                    },
                                }]
                                : []),
                            ...(startDate && endDate
                                ? [{
                                    key: 'range',
                                    label: `${dayjs(startDate).format('DD MMM')} – ${dayjs(endDate).format('DD MMM')}`,
                                    tone: 'teal',
                                }]
                                : []),
                        ]}
                        activeFilterCount={
                            (internStatus?.key && internStatus.key !== '0' ? 1 : 0) +
                            (selectedOption?.id ? 1 : 0) +
                            (employeeStatus?.key === '1' ? 1 : 0) +
                            (startDate && endDate ? 1 : 0)
                        }
                        onClearAll={() => { setFirst(0); restFunction(dayjs().startOf("month"), dayjs()); }}
                    />

                    {/* Mobile Attendance View (Figma 29:248 — 390×844) */}
                    <div className="d-md-none d-flex flex-column" style={{ gap: '12px' }}>
                        <div className="d-flex flex-wrap align-items-center" style={{ gap: '8px' }}>
                            <span className="badge status_font status-blue">
                                {internStatus?.value || 'All Types'}
                            </span>
                            <span
                                className="badge status_font d-inline-flex align-items-center"
                                style={{ backgroundColor: '#FFFFFF', color: '#334155', border: '1px solid var(--border-theme-soft)', gap: '5px' }}
                            >
                                <FiCalendar size={11} />
                                {startDate ? dayjs(startDate).format('DD MMM') : '--'} – {endDate ? dayjs(endDate).format('DD MMM') : '--'}
                            </span>
                            <span className={`badge status_font ${employeeStatus?.key === '0' ? 'status-success' : 'status-danger'}`}>
                                <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: employeeStatus?.key === '0' ? '#059669' : '#DC2626', display: 'inline-block' }} />
                                {employeeStatus?.value || 'Active'}
                            </span>
                        </div>

                        {isAttendanceLoading && mobileFilteredRows.length === 0 ? (
                            <TableSkeleton variant="cards" rows={4} withAvatar cardBadge cardActionsCount={1} />
                        ) : mobileFilteredRows.length > 0 ? (
                            mobileFilteredRows.slice(0, 40).map((rowData, idx) => {
                                const meta = getAttendanceRowMeta(rowData);
                                const remMins = Number(rowData?.remainingMinutes) || 0;
                                const settStr = remMins > 0
                                    ? (Math.floor(remMins / 60) > 0 ? `${Math.floor(remMins / 60)}h ${remMins % 60}m` : `${remMins}m`)
                                    : '0h 00m';
                                const dotColor = getStatusDotColor(rowData?.status);
                                return (
                                    <div key={`${rowData?.emp_id}-${rowData?.date}-${idx}`} className="hrms-card" style={{ padding: '14px', borderRadius: '12px' }}>
                                        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                                            <div className="d-flex align-items-center" style={{ gap: '10px', minWidth: 0 }}>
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
                                                    {meta.initials}
                                                </span>
                                                <div style={{ minWidth: 0 }}>
                                                    <div className="text-truncate" style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>
                                                        {meta.nameStr}
                                                    </div>
                                                    <div className="text-truncate" style={{ fontSize: '11.5px', fontWeight: 500, color: '#475569' }}>
                                                        {momentDateFormat(rowData?.date, 'DD MMM') || '-'} · {meta.checkInFormatted} – {meta.checkOutFormatted}
                                                    </div>
                                                </div>
                                            </div>
                                            <span
                                                className={`badge status_font ${getStatusBadgeClass(rowData?.status)}`}
                                                title={formatAttendanceStatus(rowData?.status).title}
                                            >
                                                <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: dotColor, display: 'inline-block' }} />
                                                {formatAttendanceStatus(rowData?.status).label}
                                            </span>
                                        </div>

                                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2" style={{ borderTop: '1px solid #F1F5F9', fontSize: '11.5px', fontWeight: 600, color: '#334155' }}>
                                            <span>
                                                Work: <span style={{ color: '#0F172A' }}>{meta.workHoursDisplay}</span> · Sett-Time: <span style={{ color: remMins > 0 ? '#1F7494' : '#475569' }}>{settStr}</span>
                                            </span>
                                            <div className="d-flex align-items-center" style={{ gap: '6px' }}>
                                                {!meta.isDisabled && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm"
                                                        onClick={() => openApproveModal(rowData)}
                                                        style={{
                                                            height: '28px',
                                                            padding: '0 10px',
                                                            borderRadius: '7px',
                                                            backgroundColor: '#EAF4F8',
                                                            border: '1px solid #1F7494',
                                                            color: '#1F7494',
                                                            fontSize: '11px',
                                                            fontWeight: 600,
                                                        }}
                                                    >
                                                        Settle
                                                    </button>
                                                )}
                                                {getLocalStorageItem(Constatnt?.ROLE_KEY) == Constatnt?.ADMIN && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm d-inline-flex align-items-center justify-content-center"
                                                        onClick={() => openAttendanceModel(rowData)}
                                                        title="Edit Attendance"
                                                        style={{ width: '28px', height: '28px', padding: 0, borderRadius: '7px', backgroundColor: '#EAF4F8', color: '#1F7494', border: 'none' }}
                                                    >
                                                        <i className="ti ti-edit" style={{ fontSize: '14px' }} />
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    className="btn btn-sm d-inline-flex align-items-center justify-content-center"
                                                    onClick={() => openModelFunc(rowData)}
                                                    title="View Attendance Details"
                                                    aria-label="View Attendance Details"
                                                    style={{ width: '28px', height: '28px', padding: 0, borderRadius: '7px', backgroundColor: '#FFFFFF', color: '#334155', border: '1px solid #CBD5E1' }}
                                                >
                                                    <i className="ti ti-eye" style={{ fontSize: '14px' }} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="hrms-card text-center" style={{ padding: '32px', color: '#64748B', fontSize: '13.5px' }}>
                                Attendance Not Found.
                            </div>
                        )}
                    </div>

                    {/* Desktop Attendance Table (Figma 29:5) */}
                    <div className="d-none d-md-block">
                        {isAttendanceLoading && (!updatedAttendanceList || updatedAttendanceList.length === 0) ? (
                            <TableSkeleton
                                variant="table"
                                rows={6}
                                schema={['avatar', 'date', 'compact', 'compact', 'compact', 'compact', 'compact', 'pill', 'pill', 'actions']}
                                actionsCount={2}
                            />
                        ) : (
                            <div className="card p-0 overflow-hidden">
                                <div className="table-responsive">
                                    <DataTable
                                        value={updatedAttendanceList?.length > 0 ? updatedAttendanceList : []}
                                        paginator
                                        first={first}
                                        rows={perPage}
                                        onPage={(e) => setFirst(e.first)}
                                        globalFilter={globalFilterValue}
                                        globalFilterFields={['name', 'date']}
                                        sortField={sortField}
                                        sortOrder={sortOrder}
                                        onSort={handleSort}
                                        currentPageReportTemplate="Showing {first} to {last} of {totalRecords} logs"
                                        paginatorTemplate="CurrentPageReport PrevPageLink PageLinks NextPageLink"
                                        paginatorLeft={
                                            <div className="d-inline-flex align-items-center" style={{ gap: '8px', marginRight: '14px' }}>
                                                <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#64748B', whiteSpace: 'nowrap' }}>Rows:</span>
                                                <div style={{ width: '76px' }}>
                                                    <ThemeSelect
                                                        value={String(perPage)}
                                                        onChange={(e) => {
                                                            setPerPage(Number(e.target.value));
                                                            setFirst(0);
                                                        }}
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
                                                title="No attendance records found"
                                                description="No entries match the selected employee, type, or date range."
                                                onReset={() => { setFirst(0); restFunction(dayjs().startOf("month"), dayjs()); }}
                                            />
                                        }
                                    >
                                        <Column
                                            field="name"
                                            header="Employee"
                                            sortable
                                            style={{ minWidth: '14rem', textTransform: 'capitalize' }}
                                            body={(rowData) => {
                                                const meta = getAttendanceRowMeta(rowData);
                                                return (
                                                    <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                                                        <span
                                                            className="d-inline-flex align-items-center justify-content-center rounded-circle"
                                                            style={{
                                                                width: '32px',
                                                                height: '32px',
                                                                backgroundColor: '#EAF4F8',
                                                                color: '#1F7494',
                                                                fontSize: '11.5px',
                                                                fontWeight: 600,
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            {meta.initials}
                                                        </span>
                                                        <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>
                                                            {truncateWords(meta.nameStr) || '-'}
                                                        </span>
                                                    </div>
                                                );
                                            }}
                                        />

                                        <Column
                                            field="date"
                                            header="Date"
                                            sortable
                                            style={{ minWidth: '8.5rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => (
                                                <span style={{ color: '#334155', fontSize: '13px', fontWeight: 500 }}>
                                                    {momentDateFormat(rowData?.date, 'DD MMM, ddd') || '-'}
                                                </span>
                                            )}
                                        />

                                        <Column
                                            field="checkInTimes"
                                            header="Check In"
                                            style={{ minWidth: '7.5rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => (
                                                <span style={{ color: '#0F172A', fontSize: '13px', fontWeight: 500 }}>
                                                    {rowData?.checkInTimes[0]?.length > 0 ? momentTimeFormate(rowData?.checkInTimes[0], TimeFormat.TIME_12_HOUR_FORMAT) || '—' : '—'}
                                                </span>
                                            )}
                                        />

                                        <Column
                                            field="checkOutTimes"
                                            header="Check Out"
                                            style={{ minWidth: '7.5rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => {
                                                const meta = getAttendanceRowMeta(rowData);
                                                return (
                                                    <span style={{ color: '#0F172A', fontSize: '13px', fontWeight: 500 }}>
                                                        {meta.checkOutFormatted}
                                                    </span>
                                                );
                                            }}
                                        />

                                        <Column
                                            field="workHours"
                                            header="Work Hrs"
                                            style={{ minWidth: '7rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => {
                                                const meta = getAttendanceRowMeta(rowData);
                                                return (
                                                    <span style={{ color: '#0F172A', fontSize: '13px', fontWeight: 600 }}>
                                                        {meta.workHoursDisplay}
                                                    </span>
                                                );
                                            }}
                                        />

                                        <Column
                                            field="breaks"
                                            header="Break"
                                            style={{ minWidth: '5.5rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => (
                                                <span style={{ color: '#475569', fontSize: '13px', fontWeight: 500 }}>
                                                    {rowData.breaks?.length > 0 ? getBreakMinutes(rowData.breaks) + 'm' : '—'}
                                                </span>
                                            )}
                                        />

                                        <Column
                                            field="remainingMinutes"
                                            header="Sett-Time"
                                            style={{ minWidth: '6.5rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => {
                                                const remMins = Number(rowData?.remainingMinutes) || 0;
                                                if (remMins <= 0) return <span style={{ color: '#64748B', fontWeight: 500 }}>—</span>;
                                                const remHours = Math.floor(remMins / 60);
                                                const remMinutes = remMins % 60;
                                                const formatted = remHours > 0 ? `${remHours}h ${remMinutes}m` : `${remMinutes}m`;
                                                return (
                                                    <span style={{ color: '#1F7494', fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                                        {formatted}
                                                    </span>
                                                );
                                            }}
                                        />

                                        <Column
                                            field="type"
                                            sortable
                                            header="Day Type"
                                            style={{ minWidth: '7.5rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => (
                                                <span className={`badge status_font ${getAttendanceStatusColor(rowData?.type) || 'status-blue'}`}>
                                                    {getStatus(rowData?.type) || '-'}
                                                </span>
                                            )}
                                        />

                                        <Column
                                            field="status"
                                            sortable
                                            header="Status"
                                            style={{ minWidth: '8rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => {
                                                const dotColor = getStatusDotColor(rowData?.status);
                                                const statusObj = formatAttendanceStatus(rowData?.status);
                                                return (
                                                    <span
                                                        className={`badge status_font ${getStatusBadgeClass(rowData?.status)}`}
                                                        title={statusObj.title}
                                                    >
                                                        <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: dotColor, display: 'inline-block' }} />
                                                        {statusObj.label}
                                                    </span>
                                                );
                                            }}
                                        />

                                        <Column
                                            field="action"
                                            header="Action"
                                            style={{ minWidth: '15.5rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => {
                                                const meta = getAttendanceRowMeta(rowData);
                                                return (
                                                    <div className="d-inline-flex align-items-center" style={{ gap: '8px' }}>
                                                        <div className="action-btn">
                                                            {getLocalStorageItem(Constatnt?.ROLE_KEY) == Constatnt?.ADMIN && (
                                                                <a
                                                                    className="cursor_pointer"
                                                                    onClick={() => { openAttendanceModel(rowData); }}
                                                                    title="Edit Attendance"
                                                                >
                                                                    <i className="ti ti-edit" />
                                                                </a>
                                                            )}
                                                            <a
                                                                onClick={() => { if (rowData?.breaks?.length > 0) openModelFunc(rowData); }}
                                                                title={rowData?.breaks?.length > 0 ? "View Break Details" : "No breaks recorded"}
                                                                className={rowData?.breaks?.length > 0 ? "cursor_pointer" : "opacity-50"}
                                                                style={{ cursor: rowData?.breaks?.length > 0 ? 'pointer' : 'not-allowed' }}
                                                            >
                                                                <i className="ti ti-eye" />
                                                            </a>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => { if (!meta.isDisabled) openApproveModal(rowData); }}
                                                            disabled={meta.isDisabled}
                                                            title={meta.tooltipText}
                                                            style={{
                                                                height: '28px',
                                                                padding: '0 10px',
                                                                borderRadius: '7px',
                                                                fontSize: '11px',
                                                                fontWeight: 600,
                                                                whiteSpace: 'nowrap',
                                                                cursor: meta.isDisabled ? 'not-allowed' : 'pointer',
                                                                backgroundColor: meta.isDisabled ? '#F8FAFC' : '#EAF4F8',
                                                                border: meta.isDisabled ? '1px solid #E2E8F0' : '1px solid #1F7494',
                                                                color: meta.isDisabled ? '#475569' : '#1F7494',
                                                            }}
                                                        >
                                                            {meta.settleLabel}
                                                        </button>
                                                    </div>
                                                );
                                            }}
                                        />
                                    </DataTable>
                                </div>
                            </div>
                        )}

                        {/* Exact Figma 29:5 — Settlement Rule Info Banner */}
                        <div
                            className="mt-3"
                            style={{
                                backgroundColor: '#EAF4F8',
                                border: '1px solid #1F7494',
                                borderRadius: '10px',
                                padding: '12px 16px',
                                fontSize: '12px',
                                fontWeight: 600,
                                color: '#134E65',
                            }}
                        >
                            Settlement Rule: Button disabled on running day, no work hours, or ≥ 8h 20m completed (Full Day = 8h 20m · Half Day = 5h 00m).
                        </div>
                    </div>
                </div>
            </div >

            {/* Attendance Details / Break Timeline Modal — Clean Theme-Synced Design */}
            <div className={`modal custom-modal ${statusModal ? "fade show d-block hrms-glass-backdrop" : "d-none"}`}
                id="attendanceDetailsModal" tabIndex={-1} role="dialog" aria-labelledby="attendanceDetailsModalTitle" aria-hidden="true"
                style={{ zIndex: 1055 }}>
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '520px' }}>
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid #EEF2F6', boxShadow: '0 16px 36px -6px rgba(15, 23, 42, 0.16)' }}>
                        <div className="modal-header d-flex align-items-center justify-content-between" style={{ backgroundColor: '#1F7494', borderBottom: 'none', padding: '18px 24px' }}>
                            <div>
                                <h5 className="modal-title text-white mb-0" style={{ fontSize: '16px', fontWeight: 600 }}>Attendance Details</h5>
                                <div style={{ fontSize: '11.5px', color: '#D9EDF5', fontWeight: 500, marginTop: '2px' }}>
                                    {selectedAttendance?.name ? `${selectedAttendance.name} · ${momentDateFormat(selectedAttendance?.date, DateFormat?.DATE_FORMAT) || '-'}` : 'Daily check-in, check-out & break timeline'}
                                </div>
                            </div>
                            <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeModelFunc() }} />
                        </div>

                        <div className="modal-body" style={{ padding: '20px 24px 22px', backgroundColor: '#FFFFFF', maxHeight: '78vh', overflowY: 'auto' }}>
                            {(() => {
                                const nameStr = selectedAttendance?.name || '-';
                                const initials = nameStr === '-'
                                    ? '?'
                                    : nameStr.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
                                const dateFormatted = momentDateFormat(selectedAttendance?.date, 'DD MMM YYYY, ddd') || '-';
                                const checkInVal = selectedAttendance?.checkInTimes?.[0]
                                    ? dayjs(`${selectedAttendance?.date} ${momentTimeFormate(selectedAttendance?.checkInTimes[0], 'HH:mm:ss')}`, 'YYYY-MM-DD HH:mm:ss').format(TimeFormat?.TIME_12_HOUR_FORMAT)
                                    : '—';
                                const checkOutVal = selectedAttendance?.checkOutTimes?.[0]
                                    ? dayjs(`${selectedAttendance?.date} ${momentTimeFormate(selectedAttendance?.checkOutTimes[0], 'HH:mm:ss')}`, 'YYYY-MM-DD HH:mm:ss').format(TimeFormat?.TIME_12_HOUR_FORMAT)
                                    : '—';
                                const totalWorkVal = getWorkingHoursDetails(
                                    selectedAttendance?.checkInTimes?.length > 0 ? selectedAttendance.checkInTimes[0] : 0,
                                    selectedAttendance?.checkOutTimes?.length > 0 ? selectedAttendance.checkOutTimes[0] : 0,
                                    getBreakMinutes(selectedAttendance?.breaks?.length > 0 ? selectedAttendance.breaks : []),
                                    selectedAttendance?.date
                                ) || '—';
                                const breaksArr = Array.isArray(selectedAttendance?.breaks) ? selectedAttendance.breaks : [];
                                const totalBreakVal = breaksArr.length > 0 ? `${getBreakMinutes(breaksArr)}m` : '0m';
                                const statusObj = formatAttendanceStatus(selectedAttendance?.status);
                                const dotColor = getStatusDotColor(selectedAttendance?.status);

                                return (
                                    <div className="d-flex flex-column" style={{ gap: '16px' }}>
                                        {/* Compact Employee Summary Strip */}
                                        <div
                                            className="d-flex align-items-center justify-content-between gap-2"
                                            style={{
                                                padding: '12px 14px',
                                                borderRadius: '12px',
                                                backgroundColor: '#F8FAFC',
                                                border: '1px solid #EEF2F6',
                                            }}
                                        >
                                            <div className="d-flex align-items-center" style={{ gap: '12px', minWidth: 0 }}>
                                                <span
                                                    className="d-inline-flex align-items-center justify-content-center rounded-circle"
                                                    style={{
                                                        width: '40px',
                                                        height: '40px',
                                                        backgroundColor: '#EAF4F8',
                                                        color: '#1F7494',
                                                        fontSize: '13.5px',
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
                                                    <div style={{ fontSize: '12px', fontWeight: 500, color: '#64748B' }}>
                                                        {dateFormatted}
                                                    </div>
                                                </div>
                                            </div>
                                            <span
                                                className={`badge status_font ${getStatusBadgeClass(selectedAttendance?.status)}`}
                                                title={statusObj.title}
                                                style={{ flexShrink: 0 }}
                                            >
                                                <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: dotColor, display: 'inline-block' }} />
                                                {statusObj.label}
                                            </span>
                                        </div>

                                        {/* Clean 2x2 Summary Metrics Grid */}
                                        <div className="row g-2">
                                            <div className="col-6">
                                                <div style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF' }}>
                                                    <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B', marginBottom: '4px' }}>Check In</div>
                                                    <div style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>{checkInVal}</div>
                                                </div>
                                            </div>
                                            <div className="col-6">
                                                <div style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF' }}>
                                                    <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B', marginBottom: '4px' }}>Check Out</div>
                                                    <div style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>{checkOutVal}</div>
                                                </div>
                                            </div>
                                            <div className="col-6">
                                                <div style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid rgba(31, 116, 148, 0.25)', backgroundColor: '#EAF4F8' }}>
                                                    <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#1F7494', marginBottom: '4px' }}>Total Work Hours</div>
                                                    <div style={{ fontSize: '15px', fontWeight: 600, color: '#134E65' }}>{totalWorkVal}</div>
                                                </div>
                                            </div>
                                            <div className="col-6">
                                                <div style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF' }}>
                                                    <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B', marginBottom: '4px' }}>Total Break</div>
                                                    <div style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>{totalBreakVal}</div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Clean Break Timeline Card */}
                                        <div style={{ borderRadius: '12px', border: '1px solid var(--border-theme-soft)', backgroundColor: '#FFFFFF', overflow: 'hidden' }}>
                                            <div
                                                className="d-flex align-items-center justify-content-between"
                                                style={{ padding: '11px 14px', backgroundColor: '#F8FAFC', borderBottom: '1px solid #EEF2F6' }}
                                            >
                                                <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#0F172A' }}>Break Timeline</span>
                                                <span
                                                    style={{
                                                        padding: '2px 9px',
                                                        borderRadius: '999px',
                                                        backgroundColor: '#EAF4F8',
                                                        color: '#1F7494',
                                                        fontSize: '11px',
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    {breaksArr.length} {breaksArr.length === 1 ? 'Break' : 'Breaks'}
                                                </span>
                                            </div>

                                            <div style={{ padding: '12px 14px' }}>
                                                {breaksArr.length > 0 ? (
                                                    <div className="d-flex flex-column" style={{ gap: '0' }}>
                                                        {breaksArr.map((b, idx) => {
                                                            const mins = getBreakMinutes([b]);
                                                            const isLast = idx === breaksArr.length - 1;
                                                            return (
                                                                <div key={idx} className="d-flex align-items-stretch" style={{ gap: '12px' }}>
                                                                    <div className="d-flex flex-column align-items-center" style={{ width: '16px', flexShrink: 0 }}>
                                                                        <span
                                                                            style={{
                                                                                width: '10px',
                                                                                height: '10px',
                                                                                borderRadius: '999px',
                                                                                backgroundColor: '#1F7494',
                                                                                boxShadow: '0 0 0 3px #EAF4F8',
                                                                                marginTop: '6px',
                                                                                flexShrink: 0,
                                                                            }}
                                                                        />
                                                                        {!isLast && (
                                                                            <span style={{ width: '2px', flex: 1, backgroundColor: '#CBE3EC', margin: '4px 0' }} />
                                                                        )}
                                                                    </div>
                                                                    <div
                                                                        className="d-flex align-items-center justify-content-between flex-grow-1"
                                                                        style={{ paddingBottom: isLast ? '0' : '12px', gap: '8px' }}
                                                                    >
                                                                        <div>
                                                                            <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748B', marginBottom: '2px' }}>
                                                                                Break {idx + 1}
                                                                            </div>
                                                                            <div style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A' }}>
                                                                                {momentTimeFormate(b.start, TimeFormat.DATE_TIME_12_HOUR_FORMAT)} – {momentTimeFormate(b.end, TimeFormat.DATE_TIME_12_HOUR_FORMAT)}
                                                                            </div>
                                                                        </div>
                                                                        <span
                                                                            style={{
                                                                                padding: '3px 9px',
                                                                                borderRadius: '999px',
                                                                                backgroundColor: '#F1F5F9',
                                                                                color: '#334155',
                                                                                fontSize: '11.5px',
                                                                                fontWeight: 600,
                                                                                whiteSpace: 'nowrap',
                                                                            }}
                                                                        >
                                                                            {mins}m
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                ) : (
                                                    <div className="text-center" style={{ padding: '14px 8px', fontSize: '12.5px', color: '#64748B' }}>
                                                        No breaks recorded for this day.
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Clean Footer Actions */}
                                        <div className="modal-footer justify-content-end border-0 px-0 pb-0 pt-2" style={{ gap: '10px' }}>
                                            <button
                                                type="button"
                                                className="btn btn-light"
                                                style={{ height: '40px', minWidth: '90px', borderRadius: '9px', fontSize: '12.5px' }}
                                                onClick={() => { closeModelFunc(); }}
                                            >
                                                Close
                                            </button>
                                            {getLocalStorageItem(Constatnt?.ROLE_KEY) == Constatnt?.ADMIN && (
                                                <button
                                                    type="button"
                                                    className="btn btn-primary"
                                                    style={{ height: '40px', minWidth: '140px', borderRadius: '9px', fontSize: '12.5px' }}
                                                    onClick={() => {
                                                        const record = selectedAttendance;
                                                        closeModelFunc();
                                                        openAttendanceModel(record);
                                                    }}
                                                >
                                                    Edit Attendance
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>
                    </div>
                </div>
            </div>
            {
                statusModal && (
                    <div className="modal-backdrop fade show" style={{ display: 'none' }}></div>
                )
            }

            {/* Exact Figma 2002:2 — Add / Edit Attendance Modal */}
            <div className={`modal custom-modal ${attendanceEditModal ? "fade show d-block hrms-glass-backdrop" : "d-none"}`}
                id="editAttendanceModal" tabIndex={-1} role="dialog" aria-labelledby="editAttendanceModalTitle" aria-hidden="true"
                style={{ zIndex: 1055 }}>
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '520px' }}>
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid #EEF2F6', boxShadow: '0 16px 36px -6px rgba(15, 23, 42, 0.16)' }}>
                        <div className="modal-header d-flex align-items-center justify-content-between" style={{ backgroundColor: '#1F7494', borderBottom: 'none', padding: '18px 24px' }}>
                            <div>
                                <h5 className="modal-title text-white mb-0" style={{ fontSize: '16px', fontWeight: 600 }}>
                                    {isAddAttendanceMode ? 'Add Attendance' : 'Edit Attendance'}
                                </h5>
                                <div style={{ fontSize: '11.5px', color: '#D9EDF5', fontWeight: 500, marginTop: '2px' }}>
                                    {isAddAttendanceMode
                                        ? 'Log employee check-in, check-out & break timings'
                                        : 'Adjust employee check-in, check-out & breaks'}
                                </div>
                            </div>
                            <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeAttendanceModel() }} />
                        </div>

                        <div className="modal-body" style={{ padding: '20px 24px 22px', maxHeight: '78vh', overflowY: 'auto', backgroundColor: '#FFFFFF' }}>
                            {(() => {
                                const liveBreakMins = watch('breaks')?.length > 0 ? getBreakMinutes(watch('breaks')) : 0;
                                const liveWorkHours = watch('checkIn')
                                    ? (getWorkingHoursDetails(
                                        dayjs(watch('checkIn')).format("HH:mm:ss"),
                                        dayjs(watch('checkOut') || dayjs()).format("HH:mm:ss"),
                                        liveBreakMins
                                    ) || '—')
                                    : '—';
                                const liveStatusLabel = isAddAttendanceMode
                                    ? 'Auto-calculated'
                                    : formatAttendanceStatus(selectedAttendance?.status).label;

                                return (
                                    <form onSubmit={handleSubmit(onSubmitData)}>
                                        <div className="d-flex flex-column" style={{ gap: '14px' }}>
                                            {/* Row 1: Employee * */}
                                            <div>
                                                <label htmlFor="gender1" className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                    Employee <span style={{ color: '#DC2626' }}>*</span>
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
                                                            disabled={!isAddAttendanceMode}
                                                            placeholder="Select employee"
                                                            isInvalid={Boolean(errors[AstroInputTypesEnum.EMPLOYEE])}
                                                            style={{ minHeight: '42px', height: '42px', borderRadius: '9px', fontSize: '13px' }}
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
                                                {errors[AstroInputTypesEnum.EMPLOYEE]?.message && (
                                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                                        {errors[AstroInputTypesEnum.EMPLOYEE]?.message}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Row 2: Date * | Break Minutes */}
                                            <div className="row g-3">
                                                <div className="col-12 col-sm-6">
                                                    <label htmlFor="dob1" className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                        Date <span style={{ color: '#DC2626' }}>*</span>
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
                                                                format={DateFormat?.DATE_FORMAT}
                                                                style={{ minHeight: '42px', height: '42px', borderRadius: '9px', fontSize: '13px' }}
                                                                value={field.value ? dayjs(field.value, DateFormat?.DATE_FORMAT) : null}
                                                                onChange={(date) => field.onChange(date ? dayjs(date).format(DateFormat?.DATE_FORMAT) : null)}
                                                            />
                                                        )}
                                                    />
                                                    {errors.dob1 && (
                                                        <small className="text-danger d-block mt-1">{errors.dob1.message}</small>
                                                    )}
                                                </div>

                                                <div className="col-12 col-sm-6">
                                                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                        Break Minutes
                                                    </label>
                                                    <div
                                                        className="d-flex align-items-center"
                                                        style={{
                                                            height: '42px',
                                                            padding: '0 12px',
                                                            borderRadius: '9px',
                                                            border: '1px solid #E2E8F0',
                                                            backgroundColor: '#F8FAFC',
                                                            color: '#334155',
                                                            fontSize: '13px',
                                                            fontWeight: 500,
                                                        }}
                                                    >
                                                        {liveBreakMins > 0 ? `${liveBreakMins} mins` : '0 mins'}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Row 3: Check-In Time * | Check-Out Time * */}
                                            <div className="row g-3">
                                                <div className="col-12 col-sm-6">
                                                    <label htmlFor="checkIn" className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                        Check-In Time <span style={{ color: '#DC2626' }}>*</span>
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
                                                                style={{ minHeight: '42px', height: '42px', borderRadius: '9px', fontSize: '13px' }}
                                                                format={TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT}
                                                                value={field.value}
                                                                onChange={(time) => field.onChange(time)}
                                                                allowClear={false}
                                                            />
                                                        )}
                                                    />
                                                    {errors.checkIn && (
                                                        <small className="text-danger d-block mt-1">{errors.checkIn.message}</small>
                                                    )}
                                                </div>

                                                <div className="col-12 col-sm-6">
                                                    <label htmlFor="checkOut" className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                        Check-Out Time <span style={{ color: '#DC2626' }}>*</span>
                                                    </label>
                                                    <Controller
                                                        name="checkOut"
                                                        control={control}
                                                        render={({ field }) => (
                                                            <DatePicker
                                                                {...field}
                                                                id="checkOut"
                                                                className="form-control custom-datepicker w-100"
                                                                picker="time"
                                                                style={{ minHeight: '42px', height: '42px', borderRadius: '9px', fontSize: '13px' }}
                                                                format={TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT}
                                                                value={field.value}
                                                                onChange={(time) => field.onChange(time)}
                                                                allowClear={false}
                                                            />
                                                        )}
                                                    />
                                                    {errors.checkOut && (
                                                        <small className="text-danger d-block mt-1">{errors.checkOut.message}</small>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Row 4: Live Work Hours | Status (Read-Only Figma Summary Slots) */}
                                            <div className="row g-3">
                                                <div className="col-12 col-sm-6">
                                                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                        Work Hours
                                                    </label>
                                                    <div
                                                        className="d-flex align-items-center"
                                                        style={{
                                                            height: '42px',
                                                            padding: '0 12px',
                                                            borderRadius: '9px',
                                                            border: '1px solid #E2E8F0',
                                                            backgroundColor: '#F8FAFC',
                                                            color: '#0F172A',
                                                            fontSize: '13px',
                                                            fontWeight: 600,
                                                        }}
                                                    >
                                                        {liveWorkHours}
                                                    </div>
                                                </div>

                                                <div className="col-12 col-sm-6">
                                                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                        Status
                                                    </label>
                                                    <div
                                                        className="d-flex align-items-center"
                                                        style={{
                                                            height: '42px',
                                                            padding: '0 12px',
                                                            borderRadius: '9px',
                                                            border: '1px solid #E2E8F0',
                                                            backgroundColor: '#F8FAFC',
                                                            color: isAddAttendanceMode ? '#64748B' : '#1F7494',
                                                            fontSize: '13px',
                                                            fontWeight: 600,
                                                        }}
                                                    >
                                                        {liveStatusLabel}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Dynamic Breaks Section (100% existing useFieldArray functionality) */}
                                            <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #EEF2F6' }}>
                                                <div className="d-flex align-items-center justify-content-between mb-2">
                                                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A' }}>
                                                        Break Timings
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm"
                                                        style={{
                                                            height: '30px',
                                                            padding: '0 10px',
                                                            borderRadius: '7px',
                                                            backgroundColor: '#EAF4F8',
                                                            border: '1px solid rgba(31, 116, 148, 0.35)',
                                                            color: '#1F7494',
                                                            fontSize: '11.5px',
                                                            fontWeight: 600,
                                                        }}
                                                        onClick={() => append({ start: null, end: null })}
                                                    >
                                                        + Add Break
                                                    </button>
                                                </div>

                                                <div className="d-flex flex-column" style={{ gap: '10px' }}>
                                                    {fields.map((field, index) => (
                                                        <div className="row g-2 align-items-end" key={field.id}>
                                                            <div className={fields.length > 1 ? 'col-5' : 'col-6'}>
                                                                <label
                                                                    htmlFor={`breakIn-${index}`}
                                                                    className="form-label"
                                                                    style={{ fontSize: '11px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}
                                                                >
                                                                    Break In <span style={{ color: '#DC2626' }}>*</span>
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
                                                                                style={{ minHeight: '38px', height: '38px', borderRadius: '8px', fontSize: '12.5px' }}
                                                                                format={TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT}
                                                                                value={field.value ? dayjs(field.value, TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null}
                                                                                onChange={(time) =>
                                                                                    field.onChange(
                                                                                        time ? dayjs(time).format(TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null
                                                                                    )
                                                                                }
                                                                                allowClear={false}
                                                                            />
                                                                            {error && <small className="text-danger d-block">{error.message}</small>}
                                                                        </>
                                                                    )}
                                                                />
                                                            </div>

                                                            <div className={fields.length > 1 ? 'col-5' : 'col-6'}>
                                                                <label
                                                                    htmlFor={`breakOut-${index}`}
                                                                    className="form-label"
                                                                    style={{ fontSize: '11px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}
                                                                >
                                                                    Break Out <span style={{ color: '#DC2626' }}>*</span>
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
                                                                                style={{ minHeight: '38px', height: '38px', borderRadius: '8px', fontSize: '12.5px' }}
                                                                                format={TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT}
                                                                                value={field.value ? dayjs(field.value, TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null}
                                                                                onChange={(time) =>
                                                                                    field.onChange(time ? dayjs(time).format(TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null)
                                                                                }
                                                                                allowClear={false}
                                                                            />
                                                                            {error && <small className="text-danger d-block">{error.message}</small>}
                                                                        </>
                                                                    )}
                                                                />
                                                            </div>

                                                            {fields.length > 1 && (
                                                                <div className="col-2 d-flex justify-content-end">
                                                                    <button
                                                                        type="button"
                                                                        className="btn d-inline-flex align-items-center justify-content-center"
                                                                        style={{
                                                                            width: '38px',
                                                                            height: '38px',
                                                                            padding: 0,
                                                                            borderRadius: '8px',
                                                                            backgroundColor: '#FEF2F2',
                                                                            color: '#DC2626',
                                                                            border: '1px solid rgba(220, 38, 38, 0.2)',
                                                                        }}
                                                                        title="Remove Break"
                                                                        onClick={() => remove(index)}
                                                                    >
                                                                        <IoClose size={16} />
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="modal-footer justify-content-end border-0 px-0 pb-0 pt-3 mt-1" style={{ gap: '10px' }}>
                                            <button type="button" className="btn btn-light" style={{ height: '40px', minWidth: '90px', borderRadius: '9px', fontSize: '12.5px' }} onClick={() => { closeAttendanceModel(); }} disabled={modalSubmitting}>
                                                Cancel
                                            </button>
                                            <button type="submit" className="btn btn-primary" style={{ height: '40px', minWidth: '140px', borderRadius: '9px', fontSize: '12.5px' }} disabled={modalSubmitting}>
                                                {modalSubmitting ? 'Saving...' : 'Save Attendance'}
                                            </button>
                                        </div>
                                    </form>
                                );
                            })()}
                        </div>
                    </div>
                </div>
            </div>
            {
                attendanceEditModal && (
                    <div className="modal-backdrop fade show" style={{ display: 'none' }}></div>
                )
            }
            {
                customModel.isOpen && customModel?.modalType === ModelName.DELETE_MODEL && (
                    <Model>
                        <DeleteComponent onConfirm={handleDelete} />
                    </Model >
                )
            }

            {/* Attendance Settlement Modal — Synced to Figma 2002:2 */}
            <div className={`modal custom-modal ${approveModal ? "fade show d-block hrms-glass-backdrop" : "d-none"}`}
                id="approveFullDayModal" tabIndex={-1} role="dialog" aria-labelledby="approveFullDayModalTitle" aria-hidden="true"
                style={{ zIndex: 1055 }}>
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '520px' }}>
                    <div className="modal-content border-0" style={{ backgroundColor: '#ffffff', borderRadius: '16px', overflow: 'hidden', border: '1px solid #EEF2F6', boxShadow: '0 16px 36px -6px rgba(15, 23, 42, 0.16)' }}>
                        <div className="modal-header d-flex align-items-center justify-content-between" style={{ backgroundColor: '#1F7494', borderBottom: 'none', padding: '18px 24px' }}>
                            <div>
                                <h5 className="modal-title text-white mb-0" style={{ fontSize: '16px', fontWeight: 600 }}>
                                    Attendance Settlement
                                </h5>
                                <div style={{ fontSize: '11.5px', color: '#D9EDF5', fontWeight: 500, marginTop: '2px' }}>
                                    {approveData?.name ? `${approveData.name} · ${approveData.work_date}` : 'Approve Full Day or Half Day remaining hours'}
                                </div>
                            </div>
                            <button
                                type="button"
                                className="btn-close btn-close-white"
                                onClick={closeApproveModal}
                                aria-label="Close"
                            />
                        </div>

                        <div className="modal-body" style={{ padding: '20px 24px 22px', backgroundColor: '#ffffff' }}>
                            <form onSubmit={handleApproveSubmit}>
                                <div className="d-flex flex-column" style={{ gap: '14px' }}>
                                    {/* Row 1: Employee & Date / Worked Hours Summary */}
                                    <div className="row g-2">
                                        <div className="col-12 col-sm-6">
                                            <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                Employee
                                            </label>
                                            <div className="d-flex align-items-center text-truncate" style={{ height: '42px', padding: '0 12px', borderRadius: '9px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', color: '#0F172A', fontSize: '13px', fontWeight: 600, textTransform: 'capitalize' }}>
                                                {approveData?.name || '-'}
                                            </div>
                                        </div>
                                        <div className="col-6 col-sm-3">
                                            <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                Work Date
                                            </label>
                                            <div className="d-flex align-items-center" style={{ height: '42px', padding: '0 10px', borderRadius: '9px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', color: '#334155', fontSize: '12.5px', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                                {approveData?.work_date || '-'}
                                            </div>
                                        </div>
                                        <div className="col-6 col-sm-3">
                                            <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                                Worked
                                            </label>
                                            <div className="d-flex align-items-center justify-content-center" style={{ height: '42px', padding: '0 10px', borderRadius: '9px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', color: '#0F172A', fontSize: '12.5px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                                {approveData?.workHoursStr || '-'}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Settlement Calculation Box */}
                                    {(() => {
                                        const targetMinutes = approveData?.attendance_type === 'half' ? 300 : 500;
                                        const targetLabel = approveData?.attendance_type === 'half' ? '5h 00m (Half Day)' : '8h 20m (Full Day)';
                                        const currentMins = approveData?.workedMinutes || 0;
                                        const diffMins = targetMinutes - currentMins;
                                        const diffHours = Math.floor(Math.abs(diffMins) / 60);
                                        const diffRemMins = Math.abs(diffMins) % 60;
                                        const diffStr = diffHours > 0 ? `${diffHours}h ${diffRemMins}m` : `${diffRemMins}m`;

                                        return (
                                            <div style={{ padding: '12px 14px', borderRadius: '10px', backgroundColor: '#EAF4F8', border: '1px solid rgba(31, 116, 148, 0.28)' }}>
                                                <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                                                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#134E65' }}>
                                                        Settlement Calculation
                                                    </span>
                                                    <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: '#1F7494', color: '#FFFFFF', fontSize: '11px', fontWeight: 600 }}>
                                                        Target: {targetLabel}
                                                    </span>
                                                </div>
                                                {diffMins > 0 ? (
                                                    <div className="d-flex align-items-center justify-content-between pt-2" style={{ borderTop: '1px solid rgba(31, 116, 148, 0.16)' }}>
                                                        <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#334155' }}>Settlement Required</span>
                                                        <span style={{ fontSize: '13px', fontWeight: 600, color: '#DC2626' }}>
                                                            +{diffStr} ({diffMins} mins)
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div className="d-flex align-items-center justify-content-between pt-2" style={{ borderTop: '1px solid rgba(31, 116, 148, 0.16)' }}>
                                                        <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#334155' }}>Status</span>
                                                        <span style={{ fontSize: '13px', fontWeight: 600, color: '#059669' }}>
                                                            Target already fulfilled
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}

                                    {/* Settlement Type Selector */}
                                    <div>
                                        <label className="form-label" style={{ fontSize: '12px', fontWeight: 600, color: '#0F172A', marginBottom: '5px' }}>
                                            Settlement Type <span style={{ color: '#DC2626' }}>*</span>
                                        </label>
                                        <ThemeSelect
                                            value={approveData?.attendance_type}
                                            onChange={(e) => setApproveData({ ...approveData, attendance_type: e.target.value })}
                                            placeholder="Select settlement type"
                                            style={{ minHeight: '42px', height: '42px', borderRadius: '9px', fontSize: '13px' }}
                                        >
                                            <option value="full">Full Day (Target: 8 Hours 20 Mins)</option>
                                            <option value="half">Half Day (Target: 5 Hours)</option>
                                        </ThemeSelect>
                                        <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B', marginTop: '6px' }}>
                                            Select Full Day (8h 20m) or Half Day (5h) to settle the remaining attendance.
                                        </div>
                                    </div>
                                </div>

                                {(() => {
                                    const targetMinutes = approveData?.attendance_type === 'half' ? 300 : 500;
                                    const currentMins = approveData?.workedMinutes || 0;
                                    const isTargetFulfilled = currentMins >= targetMinutes;
                                    const isButtonDisabled = approveLoading || isTargetFulfilled;

                                    return (
                                        <div className="modal-footer justify-content-end border-0 px-0 pb-0 pt-3 mt-1" style={{ gap: '10px' }}>
                                            <button
                                                type="button"
                                                className="btn btn-light"
                                                style={{ height: '40px', minWidth: '90px', borderRadius: '9px', fontSize: '12.5px' }}
                                                onClick={closeApproveModal}
                                                disabled={approveLoading}
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                className="btn btn-primary"
                                                style={{
                                                    height: '40px',
                                                    minWidth: '160px',
                                                    borderRadius: '9px',
                                                    fontSize: '12.5px',
                                                    backgroundColor: isTargetFulfilled ? '#94A3B8' : undefined,
                                                    borderColor: isTargetFulfilled ? '#94A3B8' : undefined,
                                                    cursor: isButtonDisabled ? 'not-allowed' : 'pointer',
                                                    opacity: isTargetFulfilled ? 0.75 : 1,
                                                }}
                                                disabled={isButtonDisabled}
                                                title={isTargetFulfilled ? "Target hours already completed. Settlement not required." : ""}
                                            >
                                                {approveLoading ? 'Submitting...' : 'Approve Settlement'}
                                            </button>
                                        </div>
                                    );
                                })()}
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )

}


