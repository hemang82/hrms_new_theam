import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../layout/Header';
import Slidebar from '../../layout/Slidebar';
import SubNavbar from '../../layout/SubNavbar';
import { addHolidays, deleteHolidays, updateHolidays } from '../../utils/api.services';
import { ExportToCSV, ExportToExcel, ExportToPdf, SWIT_DELETE, SWIT_DELETE_SUCCESS, TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import profile_image from '../../assets/Images/default.jpg'
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { getCustomerListThunk, getHolidayListThunk, getSalaryListThunk, setLoader, updateDailyTaskList, updateHolidayList, updateIntrestList } from '../../Store/slices/MasterSlice';
import Constatnt, { Codes, ModelName, PUBLIC_URL, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, formatDate, formatDateDyjs, openModel, textInputValidation } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import Pagination from '../../component/Pagination';
import { AstroInputTypesEnum, DateFormat, EMPLOYEE_STATUS, LOAN_TYPES } from '../../config/commonVariable';
import { IoAddCircleOutline } from 'react-icons/io5';
import { useForm } from 'react-hook-form';
import { DatePicker } from 'antd';
import dayjs from 'dayjs';
import { PATHS } from '../../Router/PATHS';
import { FaCalendarAlt, FaFlag, FaHeart } from 'react-icons/fa';
import { Container, Row, Col, Card, Button, Image, Badge } from 'react-bootstrap';
import { CiCalendarDate } from 'react-icons/ci';
import { GoDotFill } from "react-icons/go";
import { motion } from "framer-motion";
import { CardGridSkeleton } from '../../components/ui/PageSkeletons';

export default function ManageBirthday() {

    let navigat = useNavigate();
    const dispatch = useDispatch();
    const { register, handleSubmit, setValue, clearErrors, reset, watch, control, formState: { errors } } = useForm();

    const { customerList: { data: customerList }, loadingByKey } = useSelector((state) => state.masterslice);
    const isBirthdayLoading = (loadingByKey?.customerList || 0) > 0;
    const { customModel } = useSelector((state) => state.masterslice);

    const [selectedUser, setSelectedUser] = useState()

    const [loading, setLoading] = useState(false);
    const [globalFilterValue, setGlobalFilterValue] = useState('');
    const debounce = useDebounce(globalFilterValue, SEARCH_DELAY);
    const [filters, setFilters] = useState({ global: { value: '' } });
    const [sortField, setSortField] = useState('created_at');
    const [sortOrder, setSortOrder] = useState(-1);
    const [perPage, setPerPage] = useState(50);
    const [page, setPage] = useState(1);

    const [scheduleModel, setScheduleModel] = useState(false);
    const [holidayDate, setHolidayDate] = useState(null);
    const [is_edit, setIs_Edit] = useState(false);
    const [is_add, setIs_Add] = useState(false);
    const [editData, setEditData] = useState({});

    const fetchData = async () => {
        const request = {
            birthday: true,
            emp_leave_company: EMPLOYEE_STATUS[0]?.key
        };
        await dispatch(getCustomerListThunk(request));
    };

    useEffect(() => {
        // if (adminEmployeeList?.length === 0) {
        fetchData();
        // }
    }, []);

    const closeModelFunc = async () => {
        setScheduleModel(false);
        setIs_Edit(false);
        setIs_Add(false);
        setEditData({});
        setHolidayDate(dayjs());
        reset();
    }

    const handleDelete = (is_true) => {
        if (is_true) {
            dispatch(setLoader(true));
            let submitData = {
                holiday_id: selectedUser?.id,
                is_deleted: 0,
            };
            deleteHolidays(submitData).then((response) => {
                if (response.code == Codes?.SUCCESS) {
                    closeModel(dispatch);

                    const updatedList = customerList?.filter(
                        (item) => item.id !== selectedUser?.id
                    );

                    dispatch(updateHolidayList(updatedList));
                    setSelectedUser(null);
                    dispatch(setLoader(false));
                    TOAST_SUCCESS(response?.message);
                } else {
                    closeModel(dispatch);
                    TOAST_ERROR(response?.message);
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
        setGlobalFilterValue(value);
    };

    const onPageChange = (Data) => {
        setPage(Data)
    }

    const handleSort = (event) => {
        console.log("Sort event triggered:", event);
        setSortField(event.sortField); // ✅ correct key
        setSortOrder(event.sortOrder);
    };

    const onSubmitData = async (data) => {
        try {
            let request = {
                name: data[AstroInputTypesEnum.NAME],
                date: formatDateDyjs(holidayDate, DateFormat.DATE_DASH_TIME_FORMAT),
            }
            dispatch(setLoader(true))
            if (is_edit) {
                request.holiday_id = editData.id;
                updateHolidays(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message)
                        navigat(PATHS?.HOLIDAYS_LIST)
                        setIs_Edit(false)
                        setScheduleModel(false)
                        setHolidayDate(dayjs())
                        setEditData({})
                        closeModelFunc()
                        dispatch(setLoader(false))
                        reset()
                    } else {
                        setIs_Edit(false)
                        setScheduleModel(false)
                        TOAST_ERROR(response.message)
                        reset()
                        dispatch(setLoader(false))
                        closeModelFunc()
                    }
                })
            } else {
                addHolidays(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message)
                        navigat(PATHS?.HOLIDAYS_LIST)
                        setScheduleModel(false)
                        setHolidayDate(dayjs())
                        closeModelFunc();
                        setIs_Add(false)
                        dispatch(setLoader(false))

                    } else {
                        setIs_Edit(false)
                        setIs_Add(false)
                        setScheduleModel(false)
                        closeModelFunc();
                        TOAST_ERROR(response.message)
                        dispatch(setLoader(false))
                    }
                })
            }
        } catch (error) {
            dispatch(setLoader(false))
            TOAST_ERROR('Somthing went wrong')
        }
    }

    const editFunction = async (data) => {
        setValue(AstroInputTypesEnum.NAME, data?.name)
        setHolidayDate(data?.date ? dayjs(data?.date) : null)
        setIs_Edit(true)
        setScheduleModel(true)
        setEditData(data)
    }

    const BirthDayCard = ({ birthday }) => {
        const today = dayjs().startOf("day");
        const bdayRaw = birthday?.birth_date ? dayjs(birthday.birth_date) : null;
        const bdayThisYear =
            bdayRaw && bdayRaw.isValid()
                ? dayjs(`${today.year()}-${bdayRaw.format("MM-DD")}`)
                : null;
        const isBirthdayToday = Boolean(bdayThisYear && bdayThisYear.isSame(today, "day"));
        const isUpcoming = Boolean(bdayThisYear && bdayThisYear.isAfter(today, "day"));
        const borderColor = isBirthdayToday ? '#059669' : isUpcoming ? '#1F7494' : '#EF4444';
        const tintBg = isBirthdayToday ? '#ECFDF5' : isUpcoming ? '#EAF4F8' : '#FEF2F2';
        const tintColor = isBirthdayToday ? '#059669' : isUpcoming ? '#1F7494' : '#DC2626';
        const nameStr = birthday?.name || "Employee Name";
        const initials = nameStr
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0].toUpperCase())
            .join("");

        return (
            <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                <div
                    className="hrms-card w-100 d-flex flex-column align-items-center text-center"
                    style={{
                        padding: '20px 16px',
                        borderRadius: '14px',
                        backgroundColor: '#FFFFFF',
                        border: `1.5px solid ${borderColor}`,
                    }}
                >
                    <div
                        className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
                        style={{
                            width: '56px',
                            height: '56px',
                            backgroundColor: tintBg,
                            color: tintColor,
                            fontSize: '18px',
                            fontWeight: 600,
                            flexShrink: 0,
                        }}
                    >
                        {initials || '?'}
                    </div>

                    <div
                        className="text-truncate w-100"
                        style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize', marginBottom: '2px' }}
                    >
                        {nameStr}
                    </div>

                    <div
                        className="text-truncate w-100 mb-3"
                        style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B' }}
                    >
                        {birthday?.employee_id || '—'}
                    </div>

                    <div
                        className="d-inline-flex align-items-center mt-auto"
                        style={{
                            color: tintColor,
                            backgroundColor: tintBg,
                            borderRadius: '999px',
                            padding: '5px 12px',
                            fontSize: '12px',
                            fontWeight: 600,
                            gap: '6px',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        <CiCalendarDate size={16} style={{ flexShrink: 0 }} />
                        <span>{bdayRaw && bdayRaw.isValid() ? bdayRaw.format(DateFormat?.DATE_FORMAT || "DD/MM/YYYY") : '—'}</span>
                    </div>
                </div>
            </Col>
        );
    }

    const visibleBirthdays = (customerList || []).filter((b) => {
        const q = globalFilterValue.trim().toLowerCase();
        if (!q) return true;
        return `${b?.name || ''} ${b?.employee_id || ''}`.toLowerCase().includes(q);
    });

    return (
        <>
            <div className="container-fluid mw-100">
                <SubNavbar title={"Employees' Birthdays"} header={"Employees' Birthdays"} />

                {/* Clean Single-Row Birthday Toolbar */}
                <div className="hrms-card mb-3" style={{ padding: '12px 16px', borderRadius: '14px' }}>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div className="position-relative" style={{ flex: '1 1 200px', maxWidth: '280px', minWidth: '160px' }}>
                            <input
                                type="text"
                                className="form-control ps-5"
                                id="input-search-bday"
                                placeholder="Search employee..."
                                value={globalFilterValue}
                                onChange={(e) => setGlobalFilterValue(e.target.value)}
                                style={{
                                    height: '40px',
                                    minHeight: '40px',
                                    backgroundColor: '#FFFFFF',
                                    borderColor: '#E2E8F0',
                                    borderRadius: '10px',
                                    fontSize: '13px',
                                    paddingRight: globalFilterValue ? '34px' : '12px',
                                }}
                            />
                            <i className="ti ti-search position-absolute top-50 start-0 translate-middle-y fs-5 ms-3" style={{ color: '#64748B', pointerEvents: 'none' }} />
                            {globalFilterValue && (
                                <button
                                    type="button"
                                    aria-label="Clear search"
                                    onClick={() => setGlobalFilterValue('')}
                                    className="border-0 bg-transparent position-absolute top-50 end-0 translate-middle-y me-2 d-inline-flex align-items-center justify-content-center"
                                    style={{ color: '#94A3B8', padding: '4px', cursor: 'pointer' }}
                                >
                                    <i className="ti ti-x" style={{ fontSize: '14px' }} />
                                </button>
                            )}
                        </div>
                        <span className="badge status_font status-blue">
                            {visibleBirthdays.length} employees
                        </span>
                    </div>
                </div>

                {isBirthdayLoading && visibleBirthdays.length === 0 ? (
                    <CardGridSkeleton variant="birthday" count={8} />
                ) : visibleBirthdays.length > 0 ? (
                    <Row className="g-3">
                        {visibleBirthdays.map((birthday) => (
                            <BirthDayCard key={birthday?.id} birthday={birthday} />
                        ))}
                    </Row>
                ) : (
                    <div className="hrms-card text-center" style={{ padding: '40px', color: '#64748B', fontSize: '13.5px' }}>
                        No birthdays found.
                    </div>
                )}
            </div>

            <div className={`modal custom-modal  ${scheduleModel ? "fade show d-block " : "d-none"}`}
                id="addnotesmodal" tabIndex={-1} role="dialog" aria-labelledby="addnotesmodalTitle" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-sm modal-md modal-lg" role="document">
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h6 className="modal-title mb-1" style={{ color: '#FFFFFF', fontSize: '16px', fontWeight: 600 }}>{is_edit ? 'Edit Holiday' : 'Add Holiday'}</h6>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    {is_edit ? 'Update holiday title and date' : 'Create a new company holiday entry'}
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeModelFunc() }} />
                        </div>
                        <div className="modal-body">
                            <form onSubmit={handleSubmit(onSubmitData)}>
                                <div className="col-lg-12">
                                    <div className="card-body p-4">
                                        <div className='row d-flex gap-3'>
                                            <div className='col'>
                                                <div className="mb-2">
                                                    <label htmlFor="lastname" className="form-label fw-semibold">
                                                        Name <span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <div className="input-group border rounded-1">
                                                        <input
                                                            type="text"
                                                            className="form-control ps-2"
                                                            placeholder="Enter name"
                                                            autoComplete='nope'
                                                            {...register(AstroInputTypesEnum.NAME, textInputValidation(AstroInputTypesEnum.NAME, 'Enter name'))}
                                                        />
                                                    </div>
                                                    <label className="errorc ps-1 pt-1">
                                                        {errors[AstroInputTypesEnum.NAME]?.message}
                                                    </label>
                                                </div>
                                            </div>

                                            <div className="mb-4">
                                                <label htmlFor="payment_date" className="form-label fw-semibold">
                                                    Date<span className="text-danger ms-1">*</span>
                                                </label>
                                                <div className="input-group">
                                                    <DatePicker
                                                        id={AstroInputTypesEnum.DATE}
                                                        className="paymnet-custom-datepicker w-100"
                                                        format={'YYYY-MM-DD'}
                                                        value={holidayDate}
                                                        onChange={(date) => {
                                                            setHolidayDate(date); // Store date in state
                                                        }}
                                                    />
                                                </div>
                                                <label className="errorc ps-1 pt-1">
                                                    {errors[AstroInputTypesEnum.DATE]?.message}
                                                </label>
                                            </div>
                                        </div>
                                        <div className="modal-footer justify-content-center">
                                            <button type="button" className="btn btn-danger" onClick={() => { closeModelFunc() }}>Cancel</button>
                                            <button type="submit" className="btn btn-primary">Submit</button>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div >
            {
                scheduleModel && (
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


