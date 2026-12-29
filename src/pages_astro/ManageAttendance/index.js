import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../layout/Header';
import Slidebar from '../../layout/Slidebar';
import $, { data } from 'jquery';
import 'datatables.net-bs5';
import 'datatables.net-responsive-bs5';
import SubNavbar from '../../layout/SubNavbar';
import { updateLoanDetails, loanDetails, addDisbursementLoan, addLeaves, editAttendance, approveFullDay } from '../../utils/api.services';
import { ExportToCSV, ExportToExcel, ExportToPdf, SWIT_DELETE, SWIT_DELETE_SUCCESS, SWIT_FAILED, TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import profile_image from '../../assets/Images/default.jpg'
import ReactDatatable from '../../config/ReactDatatable';
import { Helmet } from 'react-helmet';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { getCustomerListThunk, setLoader, updateLoanList, getlistAttendanceThunk, updateAttendanceList } from '../../Store/slices/MasterSlice';
import Constatnt, { AwsFolder, Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, convertToUTC, formatDate, formatDateDyjs, formatDateIncommingDyjs, formatIndianPrice, getBreakMinutes, getFileNameFromUrl, getLoanStatusObject, getLocalStorageItem, getWorkingHours, getWorkingHoursDetails, momentDateFormat, momentTimeFormate, openModel, selectOption, selectOptionCustomer, textInputValidation, truncateWords } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import Pagination from '../../component/Pagination';
import { AstroInputTypesEnum, AttendanceStatus, DateFormat, EMPLOYEE_STATUS, getAttendanceStatusColor, getStatus, InputRegex, LEAVE_TYPE_LIST, PAYMENT_STATUS, STATUS_COLORS, TimeFormat } from '../../config/commonVariable';
import { RiAddCircleFill, RiRestartLine, RiUserReceivedLine } from 'react-icons/ri';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { DatePicker, ConfigProvider } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/en'; // or your locale
import { IoAddCircleOutline, IoClose } from 'react-icons/io5';
import { uploadImageOnAWS } from '../../utils/aws.service';
import { PATHS } from '../../Router/PATHS';
// import moment from 'moment';
import moment from 'moment-timezone';
import Spinner from '../../component/Spinner';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import cloneDeep from "lodash/cloneDeep";
import { FaDownload } from 'react-icons/fa';
import { GrPowerReset } from 'react-icons/gr';

dayjs.extend(utc);
dayjs.extend(timezone);

export default function ManageAttendance() {

    let navigat = useNavigate();
    const dispatch = useDispatch();

    const dateFormat = 'YYYY-MM-DD';

    const [totalRows, setTotalRows] = useState(0);

    const { attendanceList: { data: attendanceList } } = useSelector((state) => state.masterslice);
    const { customerList: { data: customerList }, } = useSelector((state) => state.masterslice);
    const { customModel } = useSelector((state) => state.masterslice);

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
    const [internStatus, setInternStatus] = useState(INTERN_FILTER_OPTIONS[0]);
    const [selectedOption, setSelectedOption] = useState({});
    const [sortField, setSortField] = useState(null);
    const [sortOrder, setSortOrder] = useState(-1);

    const localStartDate = JSON.parse(localStorage.getItem(Constatnt?.START_DATE)) || null;
    const localEndDate = JSON.parse(localStorage.getItem(Constatnt?.END_DATE)) || null;
    const localEMPID = JSON.parse(localStorage.getItem(Constatnt?.EMP_ID)) || null;
    const localEmpLeaveCompany = JSON.parse(localStorage.getItem(Constatnt?.EMP_LEAVE_COMPANY)) || "0";


    const [startDate, setStartDate] = useState(localStartDate ? dayjs(localStartDate) : dayjs().startOf("month")); // ✅ start of previous month
    const [endDate, setEndDate] = useState(localEndDate ? dayjs(localEndDate) : dayjs());
    const [perPage, setPerPage] = useState(10);
    const [page, setPage] = useState(1);
    const [showProofImage, setShowProofImage] = useState(null);
    const [proofFileName, setProofFileName] = useState('');
    const [is_loding, setIs_loading] = useState(false);
    const [updatedAttendanceList, setUpdateAttendanceList] = useState([]);
    const [attendanceEditModal, setAttendanceEditModel] = useState(false);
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
        const request = {
            emp_leave_company: localEmpLeaveCompany ? localEmpLeaveCompany : employeeStatus?.key,
        };
        // if (customerList?.length === 0) {
        dispatch(getCustomerListThunk(request));
        // }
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
        let request = {
            start_date: startDate ? formatDateDyjs(startDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
            end_date: endDate ? formatDateDyjs(endDate, DateFormat.DATE_LOCAL_DASH_TIME_FORMAT) : null,
            employee_id: localEMPID ? localEMPID : "",
            status: selectedOption?.key || "",
            emp_leave_company: localEmpLeaveCompany ? localEmpLeaveCompany : employeeStatus?.key,
            is_intern: internStatus?.key || "",
        };
        dispatch(getlistAttendanceThunk(request));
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

        dispatch(setLoader(true))

        let sendRequest = {
            employee_id: selectedEmployee?.id,
            date: formatDateIncommingDyjs(data?.dob1, DateFormat?.DATE_FORMAT, DateFormat?.DATE_DASH_TIME_FORMAT),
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

        console.log("data?.breaks", data?.breaks);

        // return
        editAttendance(sendRequest).then((response) => {
            if (response?.code == Codes.SUCCESS) {
                dispatch(setLoader(false))
                TOAST_SUCCESS(response?.message);

                let updatedList = cloneDeep(updatedAttendanceList); // shallow copy (optional, if immutability needed)
                let target = updatedList.find(item => item.emp_id == selectedEmployee?.id);

                console.log("target", target);

                if (target) {
                    target.checkInTimes = data?.checkIn ? [convertToUTC(sendRequest?.date, sendRequest?.check_in_time, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT)] : [];
                    target.checkOutTimes = data?.checkOut ? [convertToUTC(sendRequest?.date, sendRequest?.check_out_time, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT)] : [];
                    target.breaks = Array.isArray(data?.breaks) && data?.breaks?.length > 0 ? sendRequest?.breaks?.map(b => ({

                        start: b?.start ? convertToUTC(sendRequest?.date, b.start, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT) : null,
                        end: b?.end ? convertToUTC(sendRequest?.date, b.end, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT) : null

                        // start: b?.start ? convertToUTC(sendRequest?.date, dayjs(b.start, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT).format(TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT), TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT) : null,
                        // end: b?.end ? convertToUTC(sendRequest?.date, dayjs(b.end, TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT).format(TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT), TimeFormat?.TIME_WITH_SECONDS_24_HOUR_FORMAT) : null
                        // start: b?.start
                        //     ? dayjs(b.start, TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT).format("HH:mm:ss")
                        //     : null,
                        // end: b?.end
                        //     ? dayjs(b.end, TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT).format("HH:mm:ss")
                        //     : null
                    })) : [];
                }

                console.log("target updatedList", updatedList);
                setUpdateAttendanceList(updatedList);

                closeAttendanceModel();

            } else {
                TOAST_ERROR(response?.message)
            }

        })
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

    const openAttendanceModel = (attendanceData) => {

        setAttendanceEditModel(true)
        setSelectedAttendance(attendanceData)

        const formattedBreaks = attendanceData?.breaks?.map(b => ({
            start: b.start ? dayjs(momentTimeFormate(b.start, 'HH:mm:ss'), 'HH:mm:ss').format(TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null,
            end: b.end ? dayjs(momentTimeFormate(b.end, 'HH:mm:ss'), 'HH:mm:ss').format(TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null
        }));

        setValue('breaks', formattedBreaks);
        const selectedObj = customerList?.find((c) => String(c.id) === String(attendanceData?.emp_id));
        setSelectedEmployee(selectedObj || null);
        setValue(AstroInputTypesEnum?.EMPLOYEE, selectedObj.id)

        setValue('dob1', attendanceData?.date ? dayjs(attendanceData?.date).format('DD-MM-YYYY') : null);
        setValue('checkIn', attendanceData?.checkInTimes?.[0] ? dayjs(`${attendanceData.date} ${momentTimeFormate(attendanceData.checkInTimes[0], 'HH:mm:ss')}`, 'YYYY-MM-DD HH:mm:ss') : null);
        setValue('checkOut', attendanceData?.checkOutTimes?.[0] ? dayjs(`${attendanceData.date} ${momentTimeFormate(attendanceData.checkOutTimes[0], 'HH:mm:ss')}`, 'YYYY-MM-DD HH:mm:ss') : null);
    }

    const closeAttendanceModel = () => {
        setAttendanceEditModel(false)
        setSelectedAttendance({})
        reset()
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
            await setLocalDateFunction(data?.start_date, data.end_date, data?.employee_id, data?.emp_leave_company || employeeStatus?.key || "0")
            const request2 = {
                emp_leave_company: data?.emp_leave_company || employeeStatus?.key || "0",
            };
            dispatch(getCustomerListThunk(request2));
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
        setInternStatus(INTERN_FILTER_OPTIONS[0])
        onChangeApiCalling({ start_date: sDate, end_date: eDate, is_intern: "" });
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

    return (
        <>
            <Spinner isActive={is_loding} message={'Please Wait'} />
            <div className="container-fluid mw-100">

                <SubNavbar title={"Attendance List"} header={'Attendance List'} />

                <div className="widget-content searchable-container list">

                    {/* --------------------- start Contact ---------------- */}

                    <div className="card card-body mb-2 p-3">
                        <div className="row g-2 align-items-end">

                            {/* Search */}
                            <div className="col-12 col-md-6 col-lg-2">
                                <label className="d-block mb-1 fw-semibold">Search</label>
                                <div className="position-relative mt-2 mt-lg-0">
                                    <input
                                        type="text"
                                        className="form-control ps-5"
                                        id="input-search"
                                        placeholder="Search Attendance ..."
                                        value={globalFilterValue}
                                        onChange={onGlobalFilterChange}
                                    />
                                    <i className="ti ti-search position-absolute top-50 start-0 translate-middle-y fs-6 text-dark ms-3" />
                                </div>
                            </div>

                            {/* Start Date */}
                            <div className="col-6 col-md-6 col-lg-2">
                                <label className="d-block mb-1 fw-semibold">Start Date</label>
                                <DatePicker
                                    className="custom-datepicker w-100 p-2"
                                    format={DateFormat?.DATE_FORMAT}
                                    value={startDate}
                                    onChange={(date) => {
                                        setStartDate(date);
                                        setEndDate(null);
                                        // handleSelect({ id: "", name: "All Employees" });
                                    }}
                                />
                            </div>

                            {/* End Date */}
                            <div className="col-6 col-md-6 col-lg-2">
                                <label className="d-block mb-1 fw-semibold">End Date</label>
                                <DatePicker
                                    className="custom-datepicker w-100 p-2"
                                    format={DateFormat?.DATE_FORMAT}
                                    value={endDate}
                                    onChange={(end_date) => {
                                        setEndDate(end_date);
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

                            {/* Employee Filter */}
                            <div className="col-12 col-md-6 col-lg-2">
                                <label className="d-block mb-1 fw-semibold">Employees Filter</label>
                                <div className="dropdown w-100">
                                    <button
                                        className="btn btn-info dropdown-toggle w-100"
                                        type="button"
                                        data-bs-toggle="dropdown"
                                        aria-expanded="false"
                                        style={{ height: '40px' }}
                                    >
                                        {selectedOption?.name || 'Select Employee'}
                                    </button>
                                    <ul
                                        className="dropdown-menu w-100"
                                        style={{ maxHeight: '300px', overflowY: 'auto' }}
                                    >
                                        <li key="all">
                                            <button
                                                className="dropdown-item text-black-50 p-2"
                                                type="button"
                                                onClick={() => {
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
                                                        className="dropdown-item text-black-50 p-2"
                                                        type="button"
                                                        onClick={() => {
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
                            </div>

                            {/* Employee Type Filter */}
                            <div className="col-12 col-md-6 col-lg-2">
                                <label className="d-block mb-1 fw-semibold text-truncate" title="Employee Type">Employee Type</label>
                                <div className="dropdown w-100">
                                    <button
                                        type="button"
                                        className="btn btn-info dropdown-toggle w-100 text-truncate"
                                        data-bs-toggle="dropdown"
                                        aria-expanded="false"
                                        style={{ height: '40px' }}
                                    >
                                        {internStatus?.value || 'All Types'}
                                    </button>
                                    <ul className="dropdown-menu w-100">
                                        {INTERN_FILTER_OPTIONS?.map((option) => (
                                            <li key={option.key}>
                                                <button
                                                    type="button"
                                                    className="dropdown-item text-black-50"
                                                    onClick={() => {
                                                        setInternStatus(option);
                                                        onChangeApiCalling({
                                                            start_date: startDate,
                                                            end_date: endDate,
                                                            employee_id: "",
                                                            emp_leave_company: employeeStatus?.key || "0",
                                                            is_intern: option.key
                                                        });
                                                        handleSelect({ id: "", name: "All Employees" });
                                                    }}
                                                >
                                                    {option.value}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            {/* Status + Action Buttons */}
                            <div className="col-12 col-md-6 col-lg-2 d-flex align-items-end justify-content-between gap-1">
                                {/* Status Dropdown */}
                                <div className="dropdown flex-grow-1" style={{ minWidth: '70px' }}>
                                    <label className="d-none d-md-block mb-1 fw-semibold text-truncate">
                                        Status
                                    </label>

                                    <button
                                        type="button"
                                        className="btn btn-info dropdown-toggle w-100 text-truncate px-1"
                                        data-bs-toggle="dropdown"
                                        aria-expanded="false"
                                        style={{
                                            height: '40px'
                                        }}
                                    >
                                        {employeeStatus?.value || 'Status'}
                                    </button>

                                    <ul className="dropdown-menu w-50">
                                        {EMPLOYEE_STATUS?.map((option) => (
                                            <li key={option.key}>
                                                <button
                                                    type="button"
                                                    className="dropdown-item text-black-50 px-2"
                                                    onClick={() => {
                                                        onChangeApiCalling({
                                                            start_date: startDate,
                                                            end_date: endDate,
                                                            emp_leave_company: option?.key,
                                                            employee_id: ""
                                                        });
                                                        setEmployeeStatus(option);
                                                        handleSelect({ id: "", name: "All Employees" });
                                                    }}
                                                >
                                                    {option.value}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {/* Reset Button */}
                                <button
                                    type="button"
                                    className="btn btn-sm btn-info d-flex align-items-center justify-content-center"
                                    style={{ height: '40px', width: '32px', padding: 0 }}
                                    title="Reset Filters"
                                    onClick={() => { restFunction(dayjs().startOf("month"), dayjs()) }} >
                                    <GrPowerReset style={{ fontSize: '0.9rem' }} />
                                </button>

                                {/* Add Button */}
                                <button
                                    type="button"
                                    className="btn btn-sm btn-info d-flex align-items-center justify-content-center"
                                    style={{ height: '40px', width: '32px', padding: 0 }}
                                    onClick={() => navigat(PATHS.ADD_ATTENDANCE)}
                                    title="Add Attendance"
                                >
                                    <RiAddCircleFill style={{ fontSize: '0.95rem' }} />
                                </button>

                                {/* Download Button */}
                                <button
                                    type="button"
                                    className="btn btn-sm btn-info d-flex align-items-center justify-content-center"
                                    style={{ height: '40px', width: '32px', padding: 0 }}
                                    onClick={handleExportToExcelManage}
                                    title="Download"
                                >
                                    <FaDownload style={{ fontSize: '0.85rem' }} />
                                </button>
                            </div>

                        </div>
                    </div>

                    <div className="card card-body">
                        {/* <div className="row border-bottom pb-2"> */}
                        {/* <div className="col-12 col-md-6 col-lg-3">

                            </div> */}

                        {/* <div className="col-12 col-md-6 col-lg-9"> */}
                        {/* <div className="d-flex flex-column flex-md-row justify-content-end align-items-stretch gap-2 ">
                                    <div
                                        id="btn-add-contact"
                                        className="btn btn-info d-flex align-items-center justify-content-center mt-3 mt-md-0  w-md-auto "
                                        style={{ height: '40px' }}
                                        onClick={() => { navigat(PATHS.ADD_ATTENDANCE) }}
                                    >
                                        <span className="me-1">
                                            <IoAddCircleOutline style={{ fontSize: '1.2rem' }} />
                                        </span>
                                        <span className="fw-semibold">Add Attendance</span>
                                    </div>
                                </div> */}
                        {/* </div> */}
                        {/* <div className="col-md-8 col-xl-9 text-end d-flex justify-content-md-end justify-content-center mt-3 mt-md-0 gap-3">
                            </div> */}
                        {/* </div> */}

                        <div className="table-responsive">
                            <DataTable
                                value={updatedAttendanceList?.length > 0 ? updatedAttendanceList : []}
                                paginator
                                rows={50}
                                globalFilter={globalFilterValue}
                                sortField={sortField}
                                sortOrder={sortOrder}
                                onSort={handleSort}
                                rowsPerPageOptions={
                                    updatedAttendanceList?.length > 50
                                        ? [20, 30, 50, updatedAttendanceList?.length]
                                        : [20, 30, 40]
                                }
                                currentPageReportTemplate='Showing {first} to {last} of {totalRecords} entries'
                                paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
                                loading={loading}
                                // globalFilterFields={['name', 'annual_income']}
                                emptyMessage={<span style={{ textAlign: 'center', display: 'block' }}>Attendance Not Found.</span>}>

                                <Column field="id"
                                    header="Id"
                                    style={{ minWidth: '4rem' }}
                                    body={(rowData, options) => options?.rowIndex + 1}
                                    showFilterMenu={true}
                                // sortable
                                />

                                <Column field="name" header="Name" style={{ minWidth: '12rem', textTransform: 'capitalize' }} body={(rowData) => (
                                    <span className='me-2'>{truncateWords(rowData.name) || '-'} </span>
                                )} />

                                <Column field="date" header="Date" sortable style={{ minWidth: '10rem' }} body={(rowData) => (
                                    <span className='me-2'>{momentDateFormat(rowData?.date, DateFormat?.DATE_WEEK_MONTH_NAME_FORMAT) || '-'} </span>
                                )} />

                                {/* <Column field="day" header="Day" style={{ minWidth: '7rem' }} body={(rowData) => (
                                    <span className='text-center'>{rowData?.day || '-'} </span>
                                )} /> */}

                                <Column field="checkInTimes" header="Check In" style={{ minWidth: '10rem' }} body={(rowData) => (
                                    <span className='me-2'>
                                        {rowData?.checkInTimes[0]?.length > 0 ? momentTimeFormate(rowData?.checkInTimes[0], TimeFormat.TIME_12_HOUR_FORMAT) || '-' : "-"} </span>
                                )} />

                                <Column field="checkInTimes" header="Check Out" style={{ minWidth: '10rem' }} body={(rowData) => {
                                    const hasRemaining = Number(rowData?.remainingMinutes) > 0;
                                    const checkoutVal = (hasRemaining && rowData?.actual_checkout)
                                        ? rowData?.actual_checkout
                                        : (rowData?.checkOutTimes?.[0] || null);

                                    return (
                                        <span className='me-2'>
                                            {checkoutVal ? momentTimeFormate(checkoutVal, TimeFormat.TIME_12_HOUR_FORMAT) || '-' : "-"}
                                        </span>
                                    );
                                }} />

                                <Column
                                    field="checkInTimes"
                                    header="Work Hours"
                                    style={{ minWidth: "10rem" }}
                                    body={(rowData) => {
                                        const checkIns = rowData?.checkInTimes || [];
                                        const checkOuts = rowData?.checkOutTimes || [];
                                        const breaks = rowData?.breaks || [];

                                        const hasRemaining = Number(rowData?.remainingMinutes) > 0;
                                        const effectiveCheckout = (hasRemaining && rowData?.actual_checkout)
                                            ? rowData?.actual_checkout
                                            : (checkOuts[0] || null);

                                        const isToday = new Date(rowData?.date).toDateString() === new Date().toDateString();

                                        // Condition: If today and no checkout → show "-"
                                        if (!isToday && !effectiveCheckout) {
                                            return <span>-</span>;
                                        }

                                        // Final calculation using effectiveCheckout (actual_checkout when remainingMinutes > 0)
                                        const workHours = getWorkingHours(checkIns[0], effectiveCheckout, getBreakMinutes(breaks.length > 0 ? breaks : [])) || "-";
                                        return <span>{workHours}</span>;
                                    }}
                                />

                                <Column field="checkInTimes" header="Total Break" style={{ minWidth: '10rem' }} body={(rowData) => (
                                    <span className=''>{rowData.breaks?.length > 0 ? getBreakMinutes(rowData.breaks) + 'm' : '-'} </span>
                                )} />

                                <Column
                                    field="remainingMinutes"
                                    header="Sett-Time"
                                    style={{ minWidth: '7.5rem', whiteSpace: 'nowrap' }}
                                    headerStyle={{ whiteSpace: 'nowrap' }}
                                    body={(rowData) => {
                                        const remMins = Number(rowData?.remainingMinutes) || 0;
                                        if (remMins <= 0) return <span>-</span>;
                                        const remHours = Math.floor(remMins / 60);
                                        const remMinutes = remMins % 60;
                                        const formatted = remHours > 0 ? `${remHours}h ${remMinutes}m` : `${remMinutes}m`;
                                        return (
                                            <span className="badge bg-warning-subtle text-warning fw-bold px-2 py-1" style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                                                {formatted}
                                            </span>
                                        );
                                    }}
                                />

                                <Column field="type" sortable data-pc-section="root" header="Day Type" style={{ minWidth: '8rem' }} body={(rowData) => (
                                    <>
                                        <span
                                            className={`p-tag p-component badge p-1 text-light fw-semibold px-3 status_font rounded-4 py-2 ${getAttendanceStatusColor(rowData?.type) || "bg-secondary"}`}
                                            data-pc-name="tag"
                                            data-pc-section="root"
                                        >
                                            <span className="p-tag-value fs-2" data-pc-section="value">
                                                {getStatus(rowData?.type) || "-"}
                                            </span>
                                        </span>
                                    </>
                                )} />

                                <Column field="status" sortable data-pc-section="root" header="Status" style={{ minWidth: '8rem' }} body={(rowData) => (
                                    <>
                                        <span
                                            className={`p-tag p-component badge  text-light fw-semibold px-2 rounded-4 py-1 status_font ${getAttendanceStatusColor(rowData?.status) || "bg-secondary"}`}
                                            data-pc-name="tag"
                                            data-pc-section="root"
                                        >
                                            <span className="p-tag-value fs-2" data-pc-section="value">
                                                {getStatus(rowData?.status) || "-"}
                                            </span>
                                        </span>
                                    </>
                                )} />

                                <Column field="status" header="Action" style={{ minWidth: '7rem' }} body={(rowData) => {
                                    const isGreater = Number(rowData?.remainingMinutes) > 0;
                                    const rowDateStr = rowData?.date ? moment(rowData.date).format('YYYY-MM-DD') : null;
                                    const todayStr = moment().format('YYYY-MM-DD');
                                    const isToday = rowDateStr === todayStr;

                                    // Work hours calculation for action disabled condition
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

                                    // 8 hours 20 minutes = 500 minutes
                                    const isFullDayCompleted = workedMinutes >= 500;
                                    const isNoWorkHours = !hasWorkHours; // Work Hours "-" અથવા 0

                                    // Disabled conditions:
                                    // 1. Aajno running day hoy
                                    // 2. remainingMinutes > 0 hoy
                                    // 3. Work hours 8:20 (500 mins) pura thai gaya hoy
                                    // 4. Work hours "-" hoy (no work recorded)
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

                                    return (
                                        <div className="action-btn d-flex align-items-center">
                                            <a
                                                className={`edit me-2 ${!isDisabled ? "text-success cursor_pointer" : "text-muted disabled-status opacity-50"}`}
                                                style={!isDisabled ? {} : { cursor: 'not-allowed', pointerEvents: 'none' }}
                                                onClick={() => {
                                                    if (!isDisabled) {
                                                        openApproveModal(rowData);
                                                    }
                                                }}
                                                title={tooltipText}
                                            >
                                                <i className="ti ti-calendar-check fs-7"></i>
                                            </a>
                                            {
                                                getLocalStorageItem(Constatnt?.ROLE_KEY) == Constatnt?.ADMIN && <a className="text-custom-theam edit cursor_pointer me-2" onClick={() => { openAttendanceModel(rowData) }} title="Edit Attendance" >
                                                    <i className="ti ti-edit fs-7"></i>
                                                </a>
                                            }
                                            <Link onClick={() => {
                                                if (rowData?.breaks?.length > 0) {
                                                    openModelFunc(rowData);
                                                }
                                            }}
                                                state={rowData}
                                                title="View Details"
                                                className={`text-info edit me-2 ${rowData?.breaks?.length > 0 ? "cursor_pointer text-custom-theam" : "disabled-status"}`}
                                            >
                                                <i className="ti ti-eye fs-7" />
                                            </Link>
                                        </div>
                                    );
                                }} />

                            </DataTable>

                            <div className=''>
                                <Pagination per_page={50 || perPage} pageCount={attendanceList?.total_count} onPageChange={onPageChange} page={page} />
                            </div>

                        </div>
                    </div>
                </div>
            </div >

            <div className={`modal custom-modal  ${statusModal ? "fade show d-block " : "d-none"}`}
                id="addnotesmodal" tabIndex={-1} role="dialog" aria-labelledby="addnotesmodalTitle" aria-hidden="true">
                <div className="modal-dialog modal-lg modal-dialog-centered" role="document" >
                    <div className="modal-content border-0">
                        <div className="modal-header bg-primary" style={{ borderRadius: '10px 10px 0px 0px' }}>
                            <h6 className="modal-title fs-5">{'Attendance Details'} </h6>
                            <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeModelFunc() }} />
                        </div>

                        <div className="modal-body">
                            <div className="container py-3">
                                <div className="row">
                                    {[
                                        // { label: "Employee Id", value: selectedEmployee?.employee_id },
                                        { label: "Date", value: momentDateFormat(selectedAttendance?.date, DateFormat?.DATE_FORMAT) || '-' },
                                        { label: "Total Work Hours", value: getWorkingHoursDetails(selectedAttendance?.checkInTimes?.length > 0 ? selectedAttendance?.checkInTimes[0] : 0, selectedAttendance?.checkOutTimes?.length > 0 ? selectedAttendance?.checkOutTimes[0] : 0, getBreakMinutes(selectedAttendance?.breaks || '-'), selectedAttendance?.date) || '-' },
                                        {
                                            label: "Check In",
                                            value: selectedAttendance?.checkInTimes?.[0]
                                                ? dayjs(`${selectedAttendance?.date} ${momentTimeFormate(selectedAttendance?.checkInTimes[0], 'HH:mm:ss')}`, 'YYYY-MM-DD HH:mm:ss').format(TimeFormat?.TIME_12_HOUR_FORMAT)
                                                : '-'
                                        },
                                        {
                                            label: "Check Out",
                                            value: selectedAttendance?.checkOutTimes?.[0]
                                                ? dayjs(`${selectedAttendance?.date} ${momentTimeFormate(selectedAttendance?.checkOutTimes[0], 'HH:mm:ss')}`, 'YYYY-MM-DD HH:mm:ss').format(TimeFormat?.TIME_12_HOUR_FORMAT)
                                                : '-'
                                        },
                                        { label: "Break Timeline", value: "-" },
                                        { label: "Total Break", value: selectedAttendance?.breaks?.length > 0 ? getBreakMinutes(selectedAttendance?.breaks) + 'm' : "-" },
                                    ].map((item, index) => (<>
                                        <div className='col-12 col-sm-6 attendance_card'>
                                            <div key={index} className="card border-1 them-light shadow-sm mt-2 ">
                                                <div className="card-body text-center m-1 p-1">
                                                    <p className="fw-semibold fs-4 text-custom-theam ">{item.label}</p>
                                                    {
                                                        item.label == "Break Timeline" ? (<>
                                                            <div className="timeline position-relative ms-4">

                                                                <div className=" border-custom-theam border-2 position-absolute top-0 bottom-0 start-0" style={{ marginLeft: "7px" }} ></div>
                                                                {selectedAttendance?.breaks?.length > 0 && selectedAttendance?.breaks?.map((b, index) => (
                                                                    <div key={index}>
                                                                        <div className="mt-2 d-flex align-items-start">
                                                                            <i className="bi bi-circle-fill text-success fs-5 me-3"></i>
                                                                            <div>
                                                                                <span className="badge bg-light text-dark fs-4 fw-medium">
                                                                                    {momentTimeFormate(b.start, TimeFormat.DATE_TIME_12_HOUR_FORMAT)} - {momentTimeFormate(b.end, TimeFormat.DATE_TIME_12_HOUR_FORMAT)}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ))}

                                                            </div>
                                                        </>) : (<>
                                                            <h5 className="fw-medium text-dark mb-0 fs-5">
                                                                {item?.value || '0'}
                                                            </h5>
                                                        </>)
                                                    }
                                                </div>
                                            </div>
                                        </div>
                                    </>))}

                                    {/* <div className='col-12 col-sm-6 attendance_card'>
                                                        <div className="card border-1 them-light shadow-sm mt-2 ">
                                                            <div className="card-body text-center m-1 p-1">

                                                                <p className="fw-semibold fs-4 text-custom-theam ">Break Timeline</p>

                                                                <div className="timeline position-relative ms-4">

                                                                    <div className=" border-custom-theam border-2 position-absolute top-0 bottom-0 start-0" style={{ marginLeft: "7px" }} ></div>
                                                                    {selectedAttendance?.breaks?.length > 0 && selectedAttendance?.breaks?.map((b, index) => (
                                                                        <div key={index}>
                                                                            <div className="mt-2 d-flex align-items-start">
                                                                                <i className="bi bi-circle-fill text-success fs-5 me-3"></i>
                                                                                <div>
                                                                                    <span className="badge bg-light text-dark fs-4 fw-medium">
                                                                                        {momentTimeFormate(b.start, TimeFormat.DATE_TIME_12_HOUR_FORMAT)} - {momentTimeFormate(b.end, TimeFormat.DATE_TIME_12_HOUR_FORMAT)}
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    ))}

                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div> */}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div >
            {
                statusModal && (
                    <div className="modal-backdrop fade show"></div>
                )
            }

            <div className={`modal custom-modal  ${attendanceEditModal ? "fade show d-block " : "d-none"}`}
                id="addnotesmodal" tabIndex={-1} role="dialog" aria-labelledby="addnotesmodalTitle" aria-hidden="true">
                <div className="modal-dialog modal-md modal-dialog-centered" role="document" >
                    <div className="modal-content border-0">
                        <div className="modal-header bg-primary" style={{ borderRadius: '10px 10px 0px 0px' }}>
                            <h3 className="modal-title fs-5">{attendanceEditModal ? 'Edit Attendance Details' : 'Add Attendance Details'} </h3>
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
                                                    { label: "Work Hours", value: getWorkingHoursDetails(watch('checkIn') ? dayjs(watch('checkIn')).format("HH:mm:ss") : 0, dayjs(watch('checkOut') || dayjs()).format("HH:mm:ss"), getBreakMinutes(watch('breaks') || 0)) || 0 },
                                                    { label: "Total Break", value: watch('breaks')?.length > 0 ? getBreakMinutes(watch('breaks')) + 'm' : '-' },
                                                ].map((item, index) => (
                                                    <div className='col-12 col-sm-6 attendance_card'>
                                                        <div key={index} className="card border-1 zoom-in them-light shadow-sm m-1 ">
                                                            <div className="card-body text-center m-1 p-1">
                                                                <p className="fw-semibold fs-4 text-custom-theam ">{item.label}</p>
                                                                <h5 className="fw-medium text-dark mb-0 fs-5">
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
                                        <div className="input-group border rounded-1">
                                            <select
                                                id="gender1"
                                                className="form-control ps-2 p-2"
                                                autoComplete="nope"
                                                {...register(AstroInputTypesEnum.EMPLOYEE, {
                                                    required: "Select employee",
                                                })}
                                                onChange={(e) => {
                                                    const selectedId = e.target.value;
                                                    const selectedObj = customerList.find((c) => String(c.id) === String(selectedId));
                                                    console.log('selectedObjselectedObj', selectedObj);
                                                    setSelectedEmployee(selectedObj || null);
                                                    setValue(AstroInputTypesEnum?.EMPLOYEE_ID, selectedObj.id)
                                                }}
                                                disabled
                                            >
                                                <option value="">Select employee</option>
                                                {selectOptionCustomer(customerList)}
                                            </select>
                                        </div>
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
                                                    // rules={{ required: "Check Out time is required" }}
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
                                                                    // onChange={(time) =>
                                                                    //     field.onChange(time ? dayjs(time).format(TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null)
                                                                    // }
                                                                    onChange={(time) => {
                                                                        console.log("Selected Time:", time); // 🔥 raw time object
                                                                        console.log("Formatted Time:", time ? dayjs(time).format(TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT) : null);
                                                                        field.onChange(
                                                                            time
                                                                                ? dayjs(time).format(TimeFormat?.TIME_WITH_SECONDS_12_HOUR_FORMAT)
                                                                                : null
                                                                        );
                                                                    }}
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
                attendanceEditModal && (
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

            {/* Attendance Settlement Modal */}
            <div className={`modal custom-modal ${approveModal ? "fade show d-block" : "d-none"}`}
                id="approveFullDayModal" tabIndex={-1} role="dialog" aria-labelledby="approveFullDayModalTitle" aria-hidden="true"
                style={{ zIndex: 1055, backgroundColor: 'rgba(0,0,0,0.5)' }}>
                <div className="modal-dialog modal-md modal-dialog-centered" role="document">
                    <div className="modal-content border-0 shadow-lg" style={{ backgroundColor: '#ffffff', borderRadius: '10px', overflow: 'hidden' }}>
                        <div className="modal-header text-white d-flex align-items-center justify-content-between px-4 py-3" style={{ backgroundColor: '#1F7494', borderBottom: 'none' }}>
                            <div className="d-flex align-items-center">
                                <i className="ti ti-calendar-check fs-5 me-2 text-white"></i>
                                <div>
                                    <h5 className="modal-title fs-5 text-white mb-0 fw-bold">Attendance Settlement</h5>
                                    <small className="text-white" style={{ fontSize: '13px', opacity: 0.9 }}>
                                        {approveData?.name ? `${approveData?.name} • ${approveData?.work_date}` : ''}
                                    </small>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="d-flex align-items-center justify-content-center border-0 p-1 rounded-circle"
                                style={{
                                    cursor: 'pointer',
                                    backgroundColor: 'transparent',
                                    color: '#ffffff',
                                    lineHeight: 1,
                                    outline: 'none',
                                    transition: 'background-color 0.2s ease'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                onClick={closeApproveModal}
                                aria-label="Close"
                                title="Close"
                            >
                                <IoClose style={{ color: '#ffffff', fontSize: '24px' }} />
                            </button>
                        </div>

                        <div className="modal-body p-4" style={{ backgroundColor: '#ffffff' }}>
                            <form onSubmit={handleApproveSubmit}>
                                {/* Employee Info Header Card */}
                                <div className="p-3 mb-3 rounded-3 border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <span className="text-muted" style={{ fontSize: '13px' }}>Employee Name:</span>
                                        <span className="fw-bold text-dark fs-3 text-capitalize">{approveData?.name || '-'}</span>
                                    </div>
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <span className="text-muted" style={{ fontSize: '13px' }}>Work Date:</span>
                                        <span className="fw-semibold text-dark fs-3">{approveData?.work_date || '-'}</span>
                                    </div>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <span className="text-muted" style={{ fontSize: '13px' }}>Current Worked Hours:</span>
                                        <span className="badge fw-bold px-2 py-1" style={{ backgroundColor: '#e2e8f0', color: '#1e293b', fontSize: '12px' }}>
                                            {approveData?.workHoursStr || '-'}
                                        </span>
                                    </div>
                                </div>

                                {/* Settlement Calculation Info Box */}
                                {(() => {
                                    const targetMinutes = approveData?.attendance_type === 'half' ? 300 : 500; // 5h (300m) or 8h 20m (500m)
                                    const targetLabel = approveData?.attendance_type === 'half' ? '5h 00m (Half Day)' : '8h 20m (Full Day)';
                                    const currentMins = approveData?.workedMinutes || 0;
                                    const diffMins = targetMinutes - currentMins;

                                    const diffHours = Math.floor(Math.abs(diffMins) / 60);
                                    const diffRemMins = Math.abs(diffMins) % 60;
                                    const diffStr = diffHours > 0 ? `${diffHours}h ${diffRemMins}m` : `${diffRemMins}m`;

                                    return (
                                        <div className="p-3 mb-3 rounded-3 border" style={{ backgroundColor: '#f0f9ff', borderColor: '#bae6fd' }}>
                                            <div className="d-flex align-items-center justify-content-between mb-2">
                                                <span className="fw-bold" style={{ fontSize: '13px', color: '#1F7494' }}>
                                                    <i className="ti ti-calculator me-1"></i> Settlement Calculation
                                                </span>
                                                <span className="badge px-2 py-1 text-white fw-semibold" style={{ backgroundColor: '#1F7494', fontSize: '11px' }}>
                                                    Target: {targetLabel}
                                                </span>
                                            </div>

                                            {diffMins > 0 ? (
                                                <div className="d-flex align-items-center justify-content-between pt-2 border-top" style={{ borderColor: '#e0f2fe' }}>
                                                    <span className="text-secondary fw-medium" style={{ fontSize: '13px' }}>Settlement Required:</span>
                                                    <span className="fw-bold text-danger fs-3">
                                                        +{diffStr} ({diffMins} mins)
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="d-flex align-items-center justify-content-between pt-2 border-top" style={{ borderColor: '#e0f2fe' }}>
                                                    <span className="text-secondary fw-medium" style={{ fontSize: '13px' }}>Status:</span>
                                                    <span className="fw-bold text-success fs-3">
                                                        Target already fulfilled (Completed)
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}

                                <div className="mb-4">
                                    <label className="form-label fw-semibold text-dark">
                                        Settlement Type <span className="text-danger">*</span>
                                    </label>
                                    <select
                                        className="form-control"
                                        value={approveData?.attendance_type}
                                        onChange={(e) => setApproveData({ ...approveData, attendance_type: e.target.value })}
                                        style={{ height: '42px', borderColor: '#cbd5e1' }}
                                    >
                                        <option value="full">Full Day (Target: 8 Hours 20 Mins)</option>
                                        <option value="half">Half Day (Target: 5 Hours)</option>
                                    </select>
                                    <small className="text-muted mt-1 d-block" style={{ fontSize: '12px' }}>
                                        Select Full Day (8h 20m) or Half Day (5h) to settle the remaining attendance.
                                    </small>
                                </div>

                                {(() => {
                                    const targetMinutes = approveData?.attendance_type === 'half' ? 300 : 500;
                                    const currentMins = approveData?.workedMinutes || 0;
                                    const isTargetFulfilled = currentMins >= targetMinutes;
                                    const isButtonDisabled = approveLoading || isTargetFulfilled;

                                    return (
                                        <div className="modal-footer justify-content-center border-0 p-0 mt-3">
                                            <button
                                                type="button"
                                                className="btn bg-white fw-bold px-4"
                                                style={{ border: '1.5px solid #1F7494', color: '#1F7494', borderRadius: '5px', cursor: 'pointer' }}
                                                onClick={closeApproveModal}
                                                disabled={approveLoading}
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                className="btn fw-bold px-4 text-white"
                                                style={{
                                                    borderRadius: '5px',
                                                    backgroundColor: isTargetFulfilled ? '#94a3b8' : '#1F7494',
                                                    borderColor: isTargetFulfilled ? '#94a3b8' : '#1F7494',
                                                    cursor: isButtonDisabled ? 'not-allowed' : 'pointer',
                                                    opacity: isTargetFulfilled ? 0.7 : 1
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


