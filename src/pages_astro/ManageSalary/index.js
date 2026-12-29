import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../layout/Header';
import Slidebar from '../../layout/Slidebar';
import $ from 'jquery';
import 'datatables.net-bs5';
import 'datatables.net-responsive-bs5';
import SubNavbar from '../../layout/SubNavbar';
import { EditUser, CustomerList, downloadSalarySlipApi, updateMonthlyTax } from '../../utils/api.services';
import { ExportToCSV, ExportToExcel, ExportToPdf, SWIT_DELETE, SWIT_DELETE_SUCCESS, TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import profile_image from '../../assets/Images/default.jpg'
import ReactDatatable from '../../config/ReactDatatable';
import { Helmet } from 'react-helmet';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { getCustomerListThunk, getSalaryListThunk, setLoader, updateCustomerList } from '../../Store/slices/MasterSlice';
import Constatnt, { Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, formatDate, formatDateDyjs, getAllStatusObject, getLoanStatusObject, openModel } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import Pagination from '../../component/Pagination';
import { DateFormat, EMPLOYEE_STATUS, STATUS_COLORS } from '../../config/commonVariable';
import { IoAddCircleOutline, IoClose } from 'react-icons/io5';
import { DatePicker } from 'antd';
import dayjs from 'dayjs';
import { jsPDF } from "jspdf";
import { FaDownload } from 'react-icons/fa';

export default function ManageSalary() {

    let navigat = useNavigate();
    const dispatch = useDispatch();
    const dateFormat = "MMM-YYYY";
    const [startDate, setStartDate] = useState(dayjs().subtract(1, 'month'));

    const [totalRows, setTotalRows] = useState(0);
    const [checked, setChecked] = useState('');
    const [is_load, setis_load] = useState(false);

    const { salaryList: { data: salaryList }, } = useSelector((state) => state.masterslice);
    const { customModel } = useSelector((state) => state.masterslice);

    const [selectedUser, setSelectedUser] = useState()

    // Download Salary Slip Modal States
    const [downloadSlipModal, setDownloadSlipModal] = useState(false);
    const [slipData, setSlipData] = useState({
        employee_id: '',
        employee_code: '',
        name: '',
        month: '',
        year: '',
        monthName: '',
        last_months: '',
        paid_days: '',
        calculation_type: 'auto', // 'auto' | 'manual'
        selectedDate: dayjs(),
        applyTax: false,
        taxAmount: '0',
        defaultTax: '0',
        applyTds: false,
        tdsAmount: '0',
        defaultTds: '0'
    });
    const [downloadLoading, setDownloadLoading] = useState(false);
    const [taxUpdateLoading, setTaxUpdateLoading] = useState(false);
    const [pdfPreviewUrl, setPdfPreviewUrl] = useState(null);

    const [loading, setLoading] = useState(false);
    const [globalFilterValue, setGlobalFilterValue] = useState('');
    const debounce = useDebounce(globalFilterValue, SEARCH_DELAY);
    const [filters, setFilters] = useState({ global: { value: '' } });
    const [sortField, setSortField] = useState('created_at');
    const [sortOrder, setSortOrder] = useState(-1);
    const [perPage, setPerPage] = useState(10);
    const [page, setPage] = useState(1);
    const [employeeStatus, setEmployeeStatus] = useState(EMPLOYEE_STATUS[0]);

    const INTERN_FILTER_OPTIONS = [
        { key: "", value: "All Types" },
        { key: "0", value: "Permanent" },
        { key: "1", value: "Intern" }
    ];
    const [internStatus, setInternStatus] = useState(INTERN_FILTER_OPTIONS[0]);

    const hasInitialLoaded = useRef(false);

    const fetchData = async (selectedDate = startDate, is_intern = internStatus.key) => {
        const request = {
            "month": selectedDate ? formatDateDyjs(selectedDate, 'MM') : null,
            "year": selectedDate ? formatDateDyjs(selectedDate, 'YYYY') : null,
            emp_leave_company: "0",
        }
        if (is_intern !== "" && is_intern !== null && is_intern !== undefined) {
            request.is_intern = is_intern;
        }
        await dispatch(getSalaryListThunk(request));
    };

    useEffect(() => {
        if (salaryList?.length === 0) {
            fetchData();
        }
    }, []);

    const handleStatus = async (id, changeChecked) => {
        setis_load(true)

        let submitData = {
            user_id: id,
            is_active: changeChecked == '1' ? true : false,
        }
        EditUser(submitData).then((response) => {
            if (response.status_code === Codes.SUCCESS) {
                TOAST_SUCCESS(response?.message)
                setis_load(false)
                fetchData()
                // let updatedList = customerList?.user?.map((item) => {
                //     console.log('customerListuser',item);

                //     if (id == item.id) {
                //         return {
                //             ...item,
                //             is_active: changeChecked == '1' ? true : false, // set current user
                //         };
                //     }
                //     return item;
                // });
                // dispatch(updateCustomerList({
                //     ...customerList,
                //     user: updatedList
                // }))
            } else {
                setis_load(false)
                TOAST_ERROR(response.message)
            }
        })
    }

    const handleDelete = (is_true) => {
        if (is_true) {
            dispatch(setLoader(true));
            let submitData = {
                user_id: selectedUser?.id,
                is_deleted: true
            }
            EditUser(submitData).then((response) => {
                if (response.status_code === Codes?.SUCCESS) {
                    const updatedList = salaryList?.user?.filter((item) => item.id !== selectedUser?.id);
                    dispatch(updateCustomerList({
                        ...salaryList,
                        user: updatedList
                    }))
                    closeModel(dispatch)
                    dispatch(setLoader(false))
                    TOAST_SUCCESS(response?.message);
                } else {
                    closeModel(dispatch)
                    TOAST_ERROR(response?.message)
                    dispatch(setLoader(false))
                }
            });
        }
    };

    const downloadSalarySlip = (salary) => {
        const doc = new jsPDF();
        const monthYear = startDate ? formatDateDyjs(startDate, 'MMMM YYYY') : dayjs().format('MMMM YYYY');

        // Font settings
        doc.setFont("helvetica", "normal");

        // 1. Header Border and Title
        doc.setDrawColor(180, 180, 180);
        doc.setLineWidth(0.5);
        doc.rect(10, 10, 190, 277); // Outer page border

        // Company Name
        doc.setFont("helvetica", "bold");
        doc.setFontSize(22);
        doc.setTextColor(30, 41, 59); // Sleek slate color
        doc.text("TRACEWAVE TRANSPARENCY", 105, 25, { align: "center" });

        // Subtitle
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139);
        doc.text("Employee Salary Slip", 105, 31, { align: "center" });

        // Divider Line
        doc.setDrawColor(226, 232, 240);
        doc.line(15, 36, 195, 36);

        // Salary Slip Month Title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text(`Salary Slip for the Month of: ${monthYear}`, 15, 45);

        // 2. Employee Details Block (Table format or Box)
        doc.setDrawColor(203, 213, 225);
        doc.rect(15, 52, 180, 28); // Employee Details Box

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(71, 85, 105);
        doc.text("Employee ID:", 20, 60);
        doc.text("Employee Name:", 20, 70);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(15, 23, 42);
        doc.text(salary?.employee_id || "-", 55, 60);
        doc.text(salary?.name || "-", 55, 70);

        // Right side of Employee details
        doc.setFont("helvetica", "bold");
        doc.setTextColor(71, 85, 105);
        doc.text("Payable Days:", 115, 60);
        doc.text("Status:", 115, 70);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(15, 23, 42);
        doc.text(String(salary?.payableDays || "-"), 150, 60);
        doc.text(salary?.is_active ? "Active" : "Active", 150, 70);

        // 3. Attendance Details Section
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(30, 41, 59);
        doc.text("Attendance & Leave Details", 15, 95);

        // Attendance Table Grid
        // Headers
        doc.setFillColor(241, 245, 249);
        doc.rect(15, 100, 180, 8, "F");
        doc.setDrawColor(203, 213, 225);
        doc.rect(15, 100, 180, 24); // Table box

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        doc.text("Full Days (FD)", 18, 105);
        doc.text("Half Days (HD)", 45, 105);
        doc.text("Absences (AB)", 72, 105);
        doc.text("Off Days (OD)", 99, 105);
        doc.text("Sundays (SUN)", 126, 105);
        doc.text("Leaves (BD/CL/CO)", 153, 105);

        // Divider in table
        doc.line(15, 108, 195, 108);

        // Values
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text(String(salary?.fullDays ?? 0), 18, 116);
        doc.text(String(salary?.halfDays ?? 0), 45, 116);
        doc.text(String(salary?.absences ?? 0), 72, 116);
        doc.text(String(salary?.offDayCount ?? 0), 99, 116);
        doc.text(String(salary?.sundays ?? 0), 126, 116);

        const leavesCount = (Number(salary?.birthdayLeave || salary?.BirthdayLeave || 0) + Number(salary?.casualLeave || 0) + Number(salary?.compOffLeave || 0));
        doc.text(String(leavesCount), 153, 116);

        // Vertical Grid lines
        doc.line(42, 100, 42, 124);
        doc.line(69, 100, 69, 124);
        doc.line(96, 100, 96, 124);
        doc.line(123, 100, 123, 124);
        doc.line(150, 100, 150, 124);

        // 4. Salary & Earnings Details Section
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(30, 41, 59);
        doc.text("Salary & Payment Summary", 15, 140);

        // Box
        doc.rect(15, 145, 180, 40);

        // Grid lines
        doc.line(110, 145, 110, 185); // Middle vertical line
        doc.line(15, 153, 195, 153); // Horizontal header line

        // Box Headers
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(71, 85, 105);
        doc.text("Earnings Description", 20, 150);
        doc.text("Amount (INR)", 115, 150);

        // Content
        doc.setFont("helvetica", "normal");
        doc.setTextColor(15, 23, 42);
        doc.text("Basic Monthly Salary", 20, 161);
        doc.text(`Rs. ${salary?.monthlySalary || "0.00"}`, 115, 161);

        doc.text("Leave Without Pay (LWP) Deductions", 20, 171);
        const lwpCount = Number(salary?.LWPLeave || salary?.LWP || 0);
        const dailyRate = Number(salary?.monthlySalary || 0) / 30;
        const deduction = (lwpCount * dailyRate).toFixed(2);
        doc.text(`Rs. ${lwpCount > 0 ? deduction : "0.00"} (LWP: ${lwpCount})`, 115, 171);

        // Net Payable Box
        doc.setFillColor(241, 245, 249);
        doc.rect(15, 185, 180, 10, "F");
        doc.rect(15, 185, 180, 10); // Border

        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 41, 59);
        doc.text("Net Payable Salary:", 20, 191);
        doc.text(`Rs. ${salary?.totalSalary || "0.00"}`, 115, 191);

        // 5. Signature Section
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(71, 85, 105);
        doc.text("Date of Issue: " + dayjs().format("DD-MM-YYYY"), 15, 230);

        doc.text("Signature of the Employee", 35, 260);
        doc.line(20, 255, 80, 255);

        doc.text("Authorized Signatory", 145, 260);
        doc.line(130, 255, 190, 255);

        // Save
        const fileName = `Salary_Slip_${salary?.name?.replace(/\s+/g, "_")}_${monthYear.replace(/\s+/g, "_")}.pdf`;
        doc.save(fileName);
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

    // ---------------------------------- Export Data ----------------------------------

    const handleExportApiCall = async () => {
        dispatch(setLoader(true));
        let submitData = {
            search: globalFilterValue
        }
        const salaryData = salaryList?.map((salary, index) => ({
            id: index + 1,
            employeeID: `${salary?.emp_id || '-'}`,
            EmployeeName: `${salary?.name || '-'}`,
            FullDays: salary?.fullDays || '-',
            HalfDays: `${salary?.halfDays || '-'}`,
            Absent: salary?.absences,
            OffDayCount: salary?.offDayCount || '-',
            Sundays: salary?.sundays || '-',
            BirthdayLeave: salary?.birthdayLeave || '-',
            CasualLeave: salary?.casualLeave || '-',
            CompOffLeave: salary?.compOffLeave || '-',
            LWP: salary?.LWP || '-',
            MonthlySalary: salary?.monthlySalary || '-',
            payable_days: salary?.payableDays || '-',
            totalSalary: salary?.totalSalary || '-',
            // CreateUser: formatDate(salary?.created_at, DateFormat?.DATE_FORMAT) || '-'
        }));
        return { code: 1, data: salaryData }
    };

    const handleExportToPdfManage = async () => {
        const { code, data } = await handleExportApiCall();
        if (code == Codes.SUCCESS) {
            ExportToPdf(data, 'Customer List', 'Customer List');
        }
        dispatch(setLoader(false));
    };

    const handleExportToCSVManage = async () => {
        const { code, data } = await handleExportApiCall();
        if (code == Codes.SUCCESS) {
            ExportToCSV(data, 'Salary List');
        }
        dispatch(setLoader(false));
    };

    const handleExportToExcelManage = async () => {
        const { code, data } = await handleExportApiCall();
        if (code == Codes.SUCCESS) {
            ExportToExcel(data, 'Salary List');
        }
        dispatch(setLoader(false));
    };

    const openDownloadSlipModal = (salaryRow) => {
        console.log("openDownloadSlipModal salaryRow:", salaryRow);
        const initialDate = startDate ? dayjs(startDate) : dayjs();
        const monthNum = Number(initialDate.format('M'));
        const yearNum = Number(initialDate.format('YYYY'));
        const monthYearStr = initialDate.format('MMMM YYYY');

        const resolvedEmpId = salaryRow?.empId ?? salaryRow?.emp_id ?? salaryRow?.employee_id ?? salaryRow?.id ?? '';
        const displayCode = salaryRow?.employee_id ?? salaryRow?.empId ?? salaryRow?.emp_id ?? salaryRow?.id ?? '-';

        const rowTax = Number(salaryRow?.tax || 0);
        const rowTds = Number(salaryRow?.tds || 0);
        const initialApplyTax = rowTax > 0;
        const initialApplyTds = rowTds > 0;

        setSlipData({
            employee_id: resolvedEmpId,
            employee_code: displayCode,
            name: salaryRow?.name || '',
            month: monthNum,
            year: yearNum,
            monthName: monthYearStr,
            last_months: '',
            paid_days: salaryRow?.payableDays !== undefined ? String(salaryRow?.payableDays) : '',
            calculation_type: 'auto',
            selectedDate: initialDate,
            applyTax: initialApplyTax,
            taxAmount: rowTax > 0 ? String(rowTax) : '0',
            defaultTax: rowTax > 0 ? String(rowTax) : '',
            applyTds: initialApplyTds,
            tdsAmount: rowTds > 0 ? String(rowTds) : '0',
            defaultTds: rowTds > 0 ? String(rowTds) : ''
        });
        setDownloadSlipModal(true);
    };

    const closeDownloadSlipModal = () => {
        setDownloadSlipModal(false);
        setSlipData({
            employee_id: '',
            employee_code: '',
            name: '',
            month: '',
            year: '',
            monthName: '',
            last_months: '',
            paid_days: '',
            calculation_type: 'auto',
            selectedDate: dayjs(),
            applyTax: false,
            taxAmount: '0',
            defaultTax: '0',
            applyTds: false,
            tdsAmount: '0',
            defaultTds: '0'
        });
    };

    const handleUpdateTaxOnly = async () => {
        try {
            setTaxUpdateLoading(true);
            const empIdNum = Number(slipData?.employee_id);
            const taxPayload = {
                employee_id: !isNaN(empIdNum) && empIdNum > 0 ? empIdNum : slipData?.employee_id,
                month: Number(slipData?.month),
                year: Number(slipData?.year),
                tax: !slipData?.applyTax
                    ? 0
                    : (slipData?.taxAmount === '' || slipData?.taxAmount === null || slipData?.taxAmount === undefined
                        ? null
                        : Number(slipData.taxAmount)),
                tds: !slipData?.applyTds
                    ? 0
                    : (slipData?.tdsAmount === '' || slipData?.tdsAmount === null || slipData?.tdsAmount === undefined
                        ? null
                        : Number(slipData.tdsAmount)),
            };
            const taxResponse = await updateMonthlyTax(taxPayload);
            if (String(taxResponse?.code) === "1" || taxResponse?.status === true || taxResponse?.code === Codes.SUCCESS || taxResponse?.status_code === Codes.SUCCESS) {
                TOAST_SUCCESS(taxResponse?.message || 'Tax & TDS updated successfully');
                dispatch(getSalaryListThunk({
                    month: startDate ? formatDateDyjs(startDate, 'MM') : null,
                    year: startDate ? formatDateDyjs(startDate, 'YYYY') : null,
                    emp_leave_company: employeeStatus?.key ? employeeStatus?.key : "0"
                }));
                closeDownloadSlipModal();
            } else {
                TOAST_ERROR(taxResponse?.message || 'Failed to update monthly tax/TDS');
            }
        } catch (error) {
            TOAST_ERROR(error?.response?.data?.message || 'Failed to update monthly tax/TDS');
        } finally {
            setTaxUpdateLoading(false);
        }
    };

    const handleDownloadSlipSubmit = async (e) => {
        if (e) e.preventDefault();
        try {
            setDownloadLoading(true);
            const empIdNum = Number(slipData?.employee_id);
            const request = {
                employee_id: !isNaN(empIdNum) && empIdNum > 0 ? empIdNum : slipData?.employee_id,
                month: Number(slipData?.month),
                year: Number(slipData?.year)
            };

            if (slipData?.last_months) {
                request.last_months = Number(slipData.last_months);
            }
            // Only send paid_days when manual mode is selected and paid_days is entered
            if (slipData?.calculation_type === 'manual' && slipData?.paid_days !== '' && slipData?.paid_days !== null && slipData?.paid_days !== undefined) {
                request.paid_days = Number(slipData.paid_days);
            }

            console.log("downloadSalarySlipApi request payload:", request);

            // Step 1: Update monthly tax / tds first
            const taxPayload = {
                employee_id: request.employee_id,
                month: request.month,
                year: request.year,
                tax: !slipData?.applyTax
                    ? 0
                    : (slipData?.taxAmount === '' || slipData?.taxAmount === null || slipData?.taxAmount === undefined
                        ? null
                        : Number(slipData.taxAmount)),
                tds: !slipData?.applyTds
                    ? 0
                    : (slipData?.tdsAmount === '' || slipData?.tdsAmount === null || slipData?.tdsAmount === undefined
                        ? null
                        : Number(slipData.tdsAmount)),
            };
            const taxResponse = await updateMonthlyTax(taxPayload);
            if (!(String(taxResponse?.code) === "1" || taxResponse?.status === true || taxResponse?.code === Codes.SUCCESS || taxResponse?.status_code === Codes.SUCCESS)) {
                TOAST_ERROR(taxResponse?.message || 'Failed to update monthly tax/TDS');
                return;
            }

            // Step 2: Download salary slip PDF
            const response = await downloadSalarySlipApi(request);

            let blobUrl = null;
            if (response instanceof Blob || response?.data instanceof Blob || (typeof response === 'string' && response.startsWith('%PDF'))) {
                const blobData = response instanceof Blob ? response : (response?.data instanceof Blob ? response.data : new Blob([response], { type: 'application/pdf' }));
                blobUrl = window.URL.createObjectURL(blobData);
            } else if (response?.data?.url || response?.data?.file_url || response?.data?.pdf_url || response?.url) {
                blobUrl = response?.data?.url || response?.data?.file_url || response?.data?.pdf_url || response?.url;
            }

            if (blobUrl) {
                // Open In-App PDF Preview Modal with download option
                setPdfPreviewUrl(blobUrl);
                closeDownloadSlipModal();
                TOAST_SUCCESS('Salary slip generated! Preview opened.');
            } else if (
                String(response?.code) === "1" ||
                response?.status === true ||
                response?.code === Codes.SUCCESS ||
                response?.status_code === Codes.SUCCESS
            ) {
                TOAST_SUCCESS(response?.message || 'Salary slip generated successfully');
                closeDownloadSlipModal();
            } else {
                TOAST_ERROR(response?.message || 'Failed to download salary slip');
            }
        } catch (error) {
            TOAST_ERROR(error?.response?.data?.message || 'Failed to download salary slip');
        } finally {
            setDownloadLoading(false);
        }
    };

    const handleDirectDownloadFromPreview = () => {
        if (!pdfPreviewUrl) return;
        const link = document.createElement('a');
        link.href = pdfPreviewUrl;
        const safeName = (slipData?.name || 'Employee').replace(/\s+/g, '_');
        link.download = `Salary_Slip_${safeName}_${slipData?.month || ''}_${slipData?.year || ''}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        TOAST_SUCCESS('Salary slip downloaded successfully');
    };

    const closePdfPreviewModal = () => {
        if (pdfPreviewUrl && pdfPreviewUrl.startsWith('blob:')) {
            window.URL.revokeObjectURL(pdfPreviewUrl);
        }
        setPdfPreviewUrl(null);
    };

    const onChangeApiCalling = (data) => {
        const resolvedIsIntern = data?.hasOwnProperty('is_intern') ? data.is_intern : (internStatus?.key || "");
        const request = {
            month: data?.hasOwnProperty('date') ? (data.date ? formatDateDyjs(data.date, 'MM') : null) : (startDate ? formatDateDyjs(startDate, 'MM') : null),
            year: data?.hasOwnProperty('date') ? (data.date ? formatDateDyjs(data.date, 'YYYY') : null) : (startDate ? formatDateDyjs(startDate, 'YYYY') : null),
            emp_leave_company: data?.hasOwnProperty('emp_leave_company') ? data.emp_leave_company : (employeeStatus?.key || "0"),
        };
        if (resolvedIsIntern !== "" && resolvedIsIntern !== null && resolvedIsIntern !== undefined) {
            request.is_intern = resolvedIsIntern;
        }
        dispatch(getSalaryListThunk(request));
    };

    return (
        <>
            <div className="container-fluid mw-100">
                <SubNavbar title={"Salary List"} header={'Salary List'} />
                <div className="widget-content searchable-container list">
                    <div className="card card-body mb-3 p-3 shadow-sm border-0">
                        <div className="row g-2 align-items-center">
                            <div className="col-12 col-md-4 col-xl-2">
                                <div className="position-relative w-100">
                                    <input
                                        type="text"
                                        className="form-control ps-5"
                                        id="input-search"
                                        placeholder="Search Salary ..."
                                        value={globalFilterValue}
                                        onChange={onGlobalFilterChange}
                                        style={{ height: '40px' }}
                                    />
                                    <i className="ti ti-search position-absolute top-50 start-0 translate-middle-y fs-6 text-dark ms-3" />
                                </div>
                            </div>

                            {/* Intern Filter Dropdown */}
                            <div className="col-12 col-md-4 col-xl-2">
                                <div className="btn-group w-100">
                                    <button
                                        type="button"
                                        className="btn btn-info dropdown-toggle w-100"
                                        data-bs-toggle="dropdown"
                                        aria-haspopup="true"
                                        aria-expanded="false"
                                        style={{ height: '40px' }}
                                    >
                                        {internStatus?.value || 'All Types'}
                                    </button>
                                    <ul className="dropdown-menu w-100 border">
                                        {INTERN_FILTER_OPTIONS?.map((option) => (
                                            <li key={option.key}>
                                                <a
                                                    className="dropdown-item cursor_pointer text-black-50"
                                                    onClick={() => {
                                                        setInternStatus(option);
                                                        onChangeApiCalling({
                                                            is_intern: option.key
                                                        });
                                                    }}
                                                >
                                                    {option.value}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            <div className="col-12 col-md-4 col-xl-2">
                                {/* <label className="form-label fw-semibold mb-1">Date Filter</label> */}
                                <DatePicker
                                    className="custom-datepicker w-100 p-2"
                                    picker="month"
                                    format={dateFormat}
                                    value={startDate}
                                    onChange={(date) => {
                                        setStartDate(date);
                                        onChangeApiCalling({
                                            date: date,
                                        });
                                    }}
                                />
                            </div>

                            <div className="col-12 col-md-4 col-xl-2">
                                {/* <label className="form-label fw-semibold mb-1">Status</label> */}
                                <div className="btn-group w-100">
                                    <button
                                        type="button"
                                        className="btn btn-info dropdown-toggle w-100"
                                        data-bs-toggle="dropdown"
                                        aria-haspopup="true"
                                        aria-expanded="false"
                                        style={{ height: '40px' }}
                                    >
                                        {employeeStatus?.value || 'Select Status'}
                                    </button>
                                    <ul className="dropdown-menu w-100 border">
                                        {EMPLOYEE_STATUS?.map((option) => (
                                            <li key={option.key}>
                                                <a
                                                    className="dropdown-item cursor_pointer text-black-50"
                                                    onClick={() => {
                                                        onChangeApiCalling({
                                                            emp_leave_company: option?.key
                                                        });
                                                        setEmployeeStatus(option)
                                                    }}
                                                >
                                                    {option?.value}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            <div className="col-6 col-md-4 col-xl-2">
                                <div className="btn-group w-100">
                                    <button
                                        className="btn btn-info dropdown-toggle w-100 d-flex align-items-center justify-content-center gap-1 px-2"
                                        type="button"
                                        data-bs-toggle="dropdown"
                                        aria-expanded="false"
                                        style={{ height: '40px' }}
                                    >
                                        <i className="ti ti-download fs-5" />
                                        <span>Export</span>
                                    </button>
                                    <ul className="dropdown-menu w-100 shadow border-0 py-2 mt-1">
                                        <li>
                                            <a
                                                className="dropdown-item d-flex align-items-center gap-2 py-2 px-3 text-dark cursor_pointer"
                                                onClick={handleExportToCSVManage}
                                            >
                                                <i className="ti ti-file-text fs-5 text-primary" />
                                                <span>Export CSV</span>
                                            </a>
                                        </li>
                                        <li>
                                            <a
                                                className="dropdown-item d-flex align-items-center gap-2 py-2 px-3 text-dark cursor_pointer"
                                                onClick={handleExportToExcelManage}
                                            >
                                                <i className="ti ti-file-spreadsheet fs-5 text-success" />
                                                <span>Export Excel</span>
                                            </a>
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            <div className="col-6 col-md-4 col-xl-2">
                                <button
                                    type="button"
                                    className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-1 text-nowrap px-2"
                                    style={{ height: '40px' }}
                                    onClick={() => window.open('https://hrmsserver.ipotrending.com/salary_slip_generator.html', '_blank', 'noopener,noreferrer')}
                                >
                                    <i className="ti ti-file-invoice fs-5" />
                                    <span>Manual Slip</span>
                                </button>
                            </div>

                        </div>
                    </div>

                    <div className="card card-body">
                        <div className="flex flex-wrap items-center p-4 bg-white border border-gray-200 rounded-md shadow-sm text-sm mb-2">
                            <span className="text-gray-700"><strong>FD</strong>: Full Day</span>
                            <span className="px-3 text-gray-400">|</span>
                            <span className="text-gray-700"><strong>HD</strong>: Half Day</span>
                            <span className="px-3 text-gray-400">|</span>
                            <span className="text-gray-700"><strong>AB</strong>: Absent</span>
                            <span className="px-3 text-gray-400">|</span>
                            <span className="text-gray-700"><strong>OD</strong>: Off Day</span>
                            <span className="px-3 text-gray-400">|</span>
                            <span className="text-gray-700"><strong>SUN</strong>: Sunday</span>
                            <span className="px-3 text-gray-400">|</span>
                            <span className="text-gray-700"><strong>BD</strong>: Birthday Leave</span>
                            <span className="px-3 text-gray-400">|</span>
                            <span className="text-gray-700"><strong>CL</strong>: Casual Leave</span>
                            <span className="px-3 text-gray-400">|</span>
                            <span className="text-gray-700"><strong>CO</strong>: Comp Off</span>
                            <span className="px-3 text-gray-400">|</span>
                            <span className="text-gray-700"><strong>LWP</strong>: Leave Without Pay</span>
                        </div>


                        <div className="table-responsive">
                            <DataTable
                                value={salaryList}
                                paginator
                                rows={50}
                                globalFilter={globalFilterValue}
                                rowsPerPageOptions={
                                    salaryList?.length > 50
                                        ? [20, 30, 50, salaryList?.length]
                                        : [20, 30, 40]
                                }
                                currentPageReportTemplate='Showing {first} to {last} of {totalRecords} entries'
                                paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
                                loading={loading}
                                sortField={sortField}
                                sortOrder={sortOrder}
                                // onSort={handleSort}
                                emptyMessage={<span style={{ textAlign: 'center', display: 'block' }}>No Salary found.</span>}
                            >
                                <Column
                                    field="id"
                                    header="Id"
                                    style={{ minWidth: '4rem' }}
                                    body={(rowData, options) => options.rowIndex + 1}
                                    sortable
                                    showFilterMenu={true}
                                />

                                <Column
                                    field="employee_id"
                                    header="Employee ID"
                                    style={{ minWidth: '10rem', whiteSpace: 'nowrap', textTransform: 'capitalize' }}
                                    body={(rowData) => <span>{rowData?.employee_id || '-'}</span>}
                                />

                                <Column
                                    field="name"
                                    header="Employee Name"
                                    style={{ minWidth: '10rem', whiteSpace: 'nowrap', textTransform: 'capitalize' }}
                                    body={(rowData) => <span>{rowData?.name}</span>}
                                />

                                <Column field="fullDays" header="FD" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.fullDays}</span>
                                )} />

                                <Column field="halfDays" header="HD" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.halfDays}</span>
                                )} />

                                <Column field="absences" header="AB" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.absences}</span>
                                )} />

                                {/* <Column field="email" header="Holidays" style={{ minWidth: '8rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.email }</span>
                                )} /> */}

                                <Column field="offDayCount" header="OD" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.offDayCount}</span>
                                )} />

                                <Column field="sundays" header="SUN" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.sundays}</span>
                                )} />

                                <Column field="BirthdayLeave" header="BD" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.BirthdayLeave}</span>
                                )} />

                                <Column field="casualLeave" header="CL" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.casualLeave}</span>
                                )} />

                                <Column field="compOffLeave" header="CO" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.compOffLeave}</span>
                                )} />

                                <Column field="LWPLeave" header="LWP" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.LWPLeave}</span>
                                )} />

                                <Column field="monthlySalary" header="Salary" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.monthlySalary}</span>
                                )} />

                                <Column field="payableDays" header="Day" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.payableDays}</span>
                                )} />

                                <Column field="gross_salary" header="Gross Salary" style={{ minWidth: '8rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.gross_salary ?? '-'}</span>
                                )} />

                                <Column field="tax" header="Tax" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.tax ?? 0}</span>
                                )} />

                                <Column field="tds" header="TDS" style={{ minWidth: '6rem' }} body={(rowData) => (
                                    <span className='me-2'>{rowData?.tds ?? 0}</span>
                                )} />

                                <Column field="totalSalary" header="Payable Salary" style={{ minWidth: '8rem' }} body={(rowData) => (
                                    <span className='me-2 fw-semibold'>{rowData?.payable_salary ?? rowData?.totalSalary}</span>
                                )} />

                                <Column
                                    header="Action"
                                    style={{ minWidth: '6rem' }}
                                    headerStyle={{ textAlign: 'center', justifyContent: 'center' }}
                                    body={(rowData) => (
                                        <div className="action-btn d-flex align-items-center justify-content-center">
                                            <button
                                                type="button"
                                                className="btn btn-sm d-inline-flex align-items-center justify-content-center border-0 p-2 rounded-circle"
                                                onClick={() => openDownloadSlipModal(rowData)}
                                                title="Download Salary Slip"
                                                style={{
                                                    cursor: 'pointer',
                                                    backgroundColor: '#e6f3f7',
                                                    color: '#1F7494',
                                                    width: '32px',
                                                    height: '32px',
                                                    transition: 'all 0.2s ease-in-out'
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.backgroundColor = '#1F7494';
                                                    e.currentTarget.style.color = '#ffffff';
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.backgroundColor = '#e6f3f7';
                                                    e.currentTarget.style.color = '#1F7494';
                                                }}
                                            >
                                                <i className="ti ti-download fs-5" style={{ lineHeight: 1 }}></i>
                                            </button>
                                        </div>
                                    )}
                                />

                            </DataTable>

                            {/* <div className=''>
                                <Pagination per_page={perPage} pageCount={customerList?.total_count} onPageChange={onPageChange} page={page} />
                            </div> */}

                        </div>
                    </div>
                </div>
            </div>

            {/* Download Salary Slip Modal */}
            <div className={`modal custom-modal ${downloadSlipModal ? "fade show d-block" : "d-none"}`}
                id="downloadSlipModal" tabIndex={-1} role="dialog" aria-labelledby="downloadSlipModalTitle" aria-hidden="true"
                style={{ zIndex: 1055, backgroundColor: 'rgba(0,0,0,0.5)' }}>
                <div className="modal-dialog modal-md modal-dialog-centered" role="document">
                    <div className="modal-content border-0 shadow-lg" style={{ backgroundColor: '#ffffff', borderRadius: '10px', overflow: 'hidden' }}>
                        <div className="modal-header text-white d-flex align-items-center justify-content-between px-4 py-3" style={{ backgroundColor: '#1F7494', borderBottom: 'none' }}>
                            <div className="d-flex align-items-center">
                                <FaDownload className="fs-5 me-2 text-white" />
                                <div>
                                    <h5 className="modal-title fs-5 text-white mb-0 fw-bold">Download Salary Slip</h5>
                                    <small className="text-white" style={{ fontSize: '11px', opacity: 0.9 }}>
                                        {slipData?.name ? `${slipData?.name} • ${slipData?.monthName}` : ''}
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
                                onClick={closeDownloadSlipModal}
                                aria-label="Close"
                                title="Close"
                            >
                                <IoClose style={{ color: '#ffffff', fontSize: '24px' }} />
                            </button>
                        </div>

                        <div className="modal-body p-4" style={{ backgroundColor: '#ffffff' }}>
                            <form onSubmit={handleDownloadSlipSubmit}>
                                {/* Salary Month DatePicker */}
                                <div className="mb-3">
                                    <label className="form-label fw-semibold text-dark mb-1 d-block" style={{ fontSize: '13px' }}>
                                        Salary Month <span className="text-danger">*</span>
                                    </label>
                                    <DatePicker
                                        className="custom-datepicker p-2"
                                        picker="month"
                                        format="MMM-YYYY"
                                        value={slipData?.selectedDate ? dayjs(slipData.selectedDate) : dayjs()}
                                        onChange={(date) => {
                                            if (date) {
                                                const mNum = Number(date.format('M'));
                                                const yNum = Number(date.format('YYYY'));
                                                const mStr = date.format('MMMM YYYY');
                                                setSlipData({
                                                    ...slipData,
                                                    selectedDate: date,
                                                    month: mNum,
                                                    year: yNum,
                                                    monthName: mStr
                                                });
                                            }
                                        }}
                                        allowClear={false}
                                        style={{ width: '280px', height: '42px', borderRadius: '6px' }}
                                    />
                                    <small className="text-muted mt-1 d-block" style={{ fontSize: '11px' }}>
                                        Select the month and year for which you want to generate the salary slip.
                                    </small>
                                </div>

                                {/* Generation Mode: Auto vs Manual */}
                                <div className="mb-3">
                                    <label className="form-label fw-semibold text-dark mb-1" style={{ fontSize: '13px' }}>
                                        Calculation Mode
                                    </label>
                                    <div className="d-flex gap-3 align-items-center mt-2">
                                        <div
                                            className="d-flex align-items-center px-3 py-2 rounded-3 border flex-fill"
                                            style={{
                                                cursor: 'pointer',
                                                backgroundColor: slipData?.calculation_type !== 'manual' ? '#e6f3f7' : '#ffffff',
                                                borderColor: slipData?.calculation_type !== 'manual' ? '#1F7494' : '#e2e8f0',
                                                borderWidth: slipData?.calculation_type !== 'manual' ? '1.5px' : '1px',
                                                transition: 'all 0.2s ease'
                                            }}
                                            onClick={() => setSlipData({ ...slipData, calculation_type: 'auto' })}
                                        >
                                            <input
                                                className="theme-radio-input me-3"
                                                type="radio"
                                                name="calculation_type"
                                                id="calc_auto"
                                                value="auto"
                                                checked={slipData?.calculation_type !== 'manual'}
                                                onChange={() => setSlipData({ ...slipData, calculation_type: 'auto' })}
                                            />
                                            <label className="ms-2 form-check-label fw-semibold mb-0" htmlFor="calc_auto" style={{ cursor: 'pointer', fontSize: '13px', color: slipData?.calculation_type !== 'manual' ? '#1F7494' : '#334155' }}>
                                                Auto Generate
                                            </label>
                                        </div>

                                        <div
                                            className="d-flex align-items-center px-3 py-2 rounded-3 border flex-fill"
                                            style={{
                                                cursor: 'pointer',
                                                backgroundColor: slipData?.calculation_type === 'manual' ? '#e6f3f7' : '#ffffff',
                                                borderColor: slipData?.calculation_type === 'manual' ? '#1F7494' : '#e2e8f0',
                                                borderWidth: slipData?.calculation_type === 'manual' ? '1.5px' : '1px',
                                                transition: 'all 0.2s ease'
                                            }}
                                            onClick={() => setSlipData({ ...slipData, calculation_type: 'manual' })}
                                        >
                                            <input
                                                className="theme-radio-input me-3"
                                                type="radio"
                                                name="calculation_type"
                                                id="calc_manual"
                                                value="manual"
                                                checked={slipData?.calculation_type === 'manual'}
                                                onChange={() => setSlipData({ ...slipData, calculation_type: 'manual' })}
                                            />
                                            <label className="ms-2 form-check-label fw-semibold mb-0" htmlFor="calc_manual" style={{ cursor: 'pointer', fontSize: '13px', color: slipData?.calculation_type === 'manual' ? '#1F7494' : '#334155' }}>
                                                Manual Entry
                                            </label>
                                        </div>
                                    </div>
                                    <small className="text-muted mt-1 d-block" style={{ fontSize: '11px' }}>
                                        {slipData?.calculation_type === 'manual'
                                            ? 'Manual mode: Enter custom paid days below to calculate salary slip.'
                                            : 'Auto mode: Paid days will be automatically calculated from attendance system.'}
                                    </small>
                                </div>

                                {/* Paid Days Input - Visible ONLY in Manual mode */}
                                {slipData?.calculation_type === 'manual' && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold text-dark mb-1" style={{ fontSize: '13px' }}>
                                            Paid Days (Manual Entry) <span className="text-danger">*</span>
                                        </label>
                                        <input
                                            type="number"
                                            step="0.5"
                                            min="0"
                                            max="31"
                                            className="form-control"
                                            placeholder="e.g. 28, 30, 31"
                                            value={slipData?.paid_days}
                                            onChange={(e) => setSlipData({ ...slipData, paid_days: e.target.value })}
                                            style={{ height: '42px', borderColor: '#cbd5e1' }}
                                            required
                                        />
                                        <small className="text-muted mt-1 d-block" style={{ fontSize: '11px' }}>
                                            Manually specify total paid days for this salary slip calculation.
                                        </small>
                                    </div>
                                )}

                                {/* Last Months Dropdown */}
                                <div className="mb-3">
                                    <label className="form-label fw-semibold text-dark mb-1" style={{ fontSize: '13px' }}>
                                        Multi-Month Slip (Optional)
                                    </label>
                                    <select
                                        className="form-control"
                                        value={slipData?.last_months}
                                        onChange={(e) => setSlipData({ ...slipData, last_months: e.target.value })}
                                        style={{ height: '42px', borderColor: '#cbd5e1' }}
                                    >
                                        <option value="">Current Month Only</option>
                                        <option value="3">Last 3 Months (Combined Slip)</option>
                                        <option value="6">Last 6 Months (Combined Slip)</option>
                                    </select>
                                    <small className="text-muted mt-1 d-block" style={{ fontSize: '11px' }}>
                                        Select 3 or 6 months if needed for loan or verification purposes.
                                    </small>
                                </div>

                                {/* Tax and TDS Mutually Exclusive Options */}
                                <div className="mb-3 p-3 rounded-3 border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                                    <label className="form-label fw-semibold text-dark mb-2" style={{ fontSize: '13px' }}>
                                        Tax / TDS Deduction
                                    </label>

                                    {/* Apply Tax (PT) */}
                                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                                        <div className="form-check m-0">
                                            <input
                                                className="form-check-input"
                                                type="checkbox"
                                                id="applyTaxCheck"
                                                checked={slipData?.applyTax}
                                                style={{
                                                    accentColor: '#1F7494',
                                                    backgroundColor: slipData?.applyTax ? '#1F7494' : '#ffffff',
                                                    borderColor: '#1F7494',
                                                    cursor: 'pointer'
                                                }}
                                                onChange={(e) => {
                                                    const checked = e.target.checked;
                                                    setSlipData((prev) => ({
                                                        ...prev,
                                                        applyTax: checked,
                                                        taxAmount: checked
                                                            ? (Number(prev.taxAmount) > 0 ? prev.taxAmount : prev.defaultTax)
                                                            : prev.taxAmount
                                                    }));
                                                }}
                                            />
                                            <label className="form-check-label fw-medium text-dark" htmlFor="applyTaxCheck" style={{ fontSize: '13px', cursor: 'pointer' }}>
                                                Apply Tax
                                            </label>
                                        </div>
                                        {slipData?.applyTax && (
                                            <input
                                                type="number"
                                                min="0"
                                                className="form-control form-control-sm"
                                                placeholder="Tax Amount"
                                                value={slipData?.taxAmount}
                                                onChange={(e) => setSlipData({ ...slipData, taxAmount: e.target.value })}
                                                style={{ width: '140px', height: '36px', borderColor: '#cbd5e1' }}
                                            />
                                        )}
                                    </div>

                                    {/* Apply TDS */}
                                    <div className="d-flex align-items-center justify-content-between gap-2">
                                        <div className="form-check m-0">
                                            <input
                                                className="form-check-input"
                                                type="checkbox"
                                                id="applyTdsCheck"
                                                checked={slipData?.applyTds}
                                                style={{
                                                    accentColor: '#1F7494',
                                                    backgroundColor: slipData?.applyTds ? '#1F7494' : '#ffffff',
                                                    borderColor: '#1F7494',
                                                    cursor: 'pointer'
                                                }}
                                                onChange={(e) => {
                                                    const checked = e.target.checked;
                                                    setSlipData((prev) => ({
                                                        ...prev,
                                                        applyTds: checked,
                                                        tdsAmount: checked
                                                            ? (Number(prev.tdsAmount) > 0 ? prev.tdsAmount : prev.defaultTds)
                                                            : prev.tdsAmount
                                                    }));
                                                }}
                                            />
                                            <label className="form-check-label fw-medium text-dark" htmlFor="applyTdsCheck" style={{ fontSize: '13px', cursor: 'pointer' }}>
                                                Apply TDS
                                            </label>
                                        </div>
                                        {slipData?.applyTds && (
                                            <input
                                                type="number"
                                                min="0"
                                                className="form-control form-control-sm"
                                                placeholder="TDS Amount"
                                                value={slipData?.tdsAmount}
                                                onChange={(e) => setSlipData({ ...slipData, tdsAmount: e.target.value })}
                                                style={{ width: '140px', height: '36px', borderColor: '#cbd5e1' }}
                                            />
                                        )}
                                    </div>
                                </div>

                                {/* Employee & Selected Month Summary Card - placed just above buttons */}
                                <div className="p-3 mb-4 rounded-3 border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <span className="text-muted" style={{ fontSize: '13px' }}>Employee Name:</span>
                                        <span className="fw-bold text-dark fs-3 text-capitalize">{slipData?.name || '-'}</span>
                                    </div>
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <span className="text-muted" style={{ fontSize: '13px' }}>Employee ID:</span>
                                        <span className="fw-semibold text-dark fs-3">{slipData?.employee_code || '-'}</span>
                                    </div>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <span className="text-muted" style={{ fontSize: '13px' }}>Selected Month:</span>
                                        <span className="badge px-2 py-1 fw-bold text-white" style={{ backgroundColor: '#1F7494', fontSize: '12px' }}>
                                            {slipData?.monthName || '-'}
                                        </span>
                                    </div>
                                </div>

                                <div className="modal-footer justify-content-center border-0 p-0 mt-3">
                                    <button
                                        type="button"
                                        className="btn bg-white fw-bold px-4"
                                        style={{ border: '1.5px solid #1F7494', color: '#1F7494', borderRadius: '5px', cursor: 'pointer' }}
                                        onClick={closeDownloadSlipModal}
                                        disabled={downloadLoading}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        className="btn bg-white fw-bold px-4"
                                        style={{ border: '1.5px solid #1F7494', color: '#1F7494', borderRadius: '5px', cursor: 'pointer' }}
                                        onClick={handleUpdateTaxOnly}
                                        disabled={taxUpdateLoading || downloadLoading}
                                    >
                                        {taxUpdateLoading ? 'Updating...' : 'Update Tax'}
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn fw-bold px-4 text-white d-inline-flex align-items-center"
                                        style={{ borderRadius: '5px', backgroundColor: '#1F7494', borderColor: '#1F7494', cursor: 'pointer' }}
                                        disabled={downloadLoading}
                                    >
                                        <FaDownload className="me-2" style={{ fontSize: '0.85rem' }} />
                                        {downloadLoading ? 'Downloading...' : 'Download Slip'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            {/* In-App PDF Preview Modal */}
            <div className={`modal custom-modal ${pdfPreviewUrl ? "fade show d-block" : "d-none"}`}
                id="pdfPreviewModal" tabIndex={-1} role="dialog" aria-labelledby="pdfPreviewModalTitle" aria-hidden="true"
                style={{ zIndex: 1060, backgroundColor: 'rgba(0,0,0,0.6)' }}>
                <div className="modal-dialog modal-xl modal-dialog-centered" role="document" style={{ maxWidth: '900px' }}>
                    <div className="modal-content border-0 shadow-lg" style={{ backgroundColor: '#ffffff', borderRadius: '10px', overflow: 'hidden', height: '90vh' }}>
                        <div className="modal-header text-white d-flex align-items-center justify-content-between px-4 py-3" style={{ backgroundColor: '#1F7494', borderBottom: 'none' }}>
                            <div className="d-flex align-items-center">
                                <i className="ti ti-file-text fs-5 me-2 text-white"></i>
                                <div>
                                    <h5 className="modal-title fs-5 text-white mb-0 fw-bold">Salary Slip Preview</h5>
                                    <small className="text-white" style={{ fontSize: '11px', opacity: 0.9 }}>
                                        {slipData?.name ? `${slipData?.name} • ${slipData?.monthName}` : 'Preview'}
                                    </small>
                                </div>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                <button
                                    type="button"
                                    className="btn btn-sm btn-light fw-bold text-dark d-inline-flex align-items-center px-3"
                                    style={{ borderRadius: '5px', cursor: 'pointer' }}
                                    onClick={handleDirectDownloadFromPreview}
                                    title="Download this Salary Slip"
                                >
                                    <FaDownload className="me-1 text-primary" style={{ fontSize: '0.85rem' }} />
                                    Download PDF
                                </button>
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
                                    onClick={closePdfPreviewModal}
                                    aria-label="Close"
                                    title="Close"
                                >
                                    <IoClose style={{ color: '#ffffff', fontSize: '24px' }} />
                                </button>
                            </div>
                        </div>

                        <div className="modal-body p-0" style={{ backgroundColor: '#525659', height: 'calc(90vh - 65px)' }}>
                            {pdfPreviewUrl && (
                                <iframe
                                    src={pdfPreviewUrl}
                                    title="Salary Slip PDF Preview"
                                    width="100%"
                                    height="100%"
                                    style={{ border: 'none' }}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>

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


