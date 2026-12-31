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
import { STALE_MS, getHolidayListThunk, getSalaryListThunk, setLoader, updateCustomerList, updateHolidayList, updateIntrestList } from '../../Store/slices/MasterSlice';
import Constatnt, { Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, disableFutureDates, formatDate, formatDateDyjs, openModel, textInputValidation } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import Pagination from '../../component/Pagination';
import { AstroInputTypesEnum, DateFormat, LOAN_TYPES } from '../../config/commonVariable';
import { IoAddCircleOutline } from 'react-icons/io5';
import { useForm } from 'react-hook-form';
import { DatePicker } from 'antd';
import dayjs from 'dayjs';
import { PATHS } from '../../Router/PATHS';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { CiCalendarDate } from 'react-icons/ci';
import { GoDotFill } from "react-icons/go";
import { FaEdit, FaTrashAlt } from 'react-icons/fa';
import { NoDataFound } from '../CommonPages/NoDataFound';
import TableSkeleton from '../../components/ui/TableSkeleton';

export default function ManageEMISchedule() {

    let navigat = useNavigate();
    const dispatch = useDispatch();
    const { register, handleSubmit, setValue, clearErrors, reset, watch, control, formState: { errors } } = useForm();
    const { holidayList: { data: listHoliday }, loadingByKey, lastFetched } = useSelector((state) => state.masterslice);
    const { customModel } = useSelector((state) => state.masterslice);
    const isHolidayLoading = (loadingByKey?.holidayList || 0) > 0;

    const [selectedUser, setSelectedUser] = useState()
    const [startDate, setStartDate] = useState(dayjs());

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
            year: startDate ? formatDateDyjs(startDate, DateFormat?.DATE_WEEK_NAME_FORMAT_YEAR) : null,
        }
        try {
            await dispatch(getHolidayListThunk(request));
        } finally {
        }
    };

    useEffect(() => {
        const last = lastFetched?.holidayList || 0;
        if (!listHoliday || listHoliday.length === 0 || Date.now() - last > STALE_MS) {
            fetchData();
        }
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
                    const updatedList = listHoliday?.filter(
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
                        navigat(PATHS?.HOLIDAYS_LIST); fetchData();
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
                        navigat(PATHS?.HOLIDAYS_LIST); fetchData();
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

    const FestivalCard = ({ festival }) => {
        const today = dayjs().startOf("day");
        const hDate = festival?.date ? dayjs(festival.date).startOf("day") : null;
        const isToday = Boolean(hDate && hDate.isValid() && hDate.isSame(today, "day"));
        const isUpcoming = Boolean(hDate && hDate.isValid() && hDate.isAfter(today, "day"));
        const borderColor = isToday ? '#059669' : isUpcoming ? '#1F7494' : '#EF4444';
        const iconColor = isToday ? '#059669' : isUpcoming ? '#1F7494' : '#DC2626';
        return (
            <Col xs={12} md={6} lg={4}>
                <div
                    className="hrms-card h-100 position-relative"
                    style={{
                        padding: '18px 20px',
                        borderRadius: '14px',
                        backgroundColor: '#FFFFFF',
                        border: `1.5px solid ${borderColor}`,
                    }}
                >
                    <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                        <div style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A', lineHeight: 1.35, minWidth: 0 }}>
                            {festival?.name}
                        </div>
                        <div className="action-btn" style={{ flexShrink: 0 }}>
                            <a className="cursor_pointer" onClick={() => editFunction(festival)} title="Edit Holiday">
                                <i className="ti ti-edit" />
                            </a>
                            <a className="delete cursor_pointer" onClick={() => { openModel(dispatch, ModelName.DELETE_MODEL); setSelectedUser(festival) }} title="Delete Holiday">
                                <i className="ti ti-trash" />
                            </a>
                        </div>
                    </div>

                    <div className="d-flex align-items-center" style={{ fontSize: '12.5px', fontWeight: 500, color: '#475569', gap: '6px' }}>
                        <CiCalendarDate size={16} style={{ color: iconColor, flexShrink: 0 }} />
                        <span>{hDate && hDate.isValid() ? hDate.format(DateFormat?.DATE_WEEK_MONTH_NAME_FORMAT_WEEK) : '—'}</span>
                    </div>
                </div>
            </Col>
        );
    };

    const onChangeApiCalling = (data) => {
        const request = {
            year: data?.date ? formatDateDyjs(data?.date, DateFormat?.DATE_WEEK_NAME_FORMAT_YEAR) : null,
        };
        dispatch(getHolidayListThunk(request));
    };

    return (
        <>
            <div className="container-fluid mw-100">
                <SubNavbar title={"Holidays List"} header={'Holidays List'} />
                <div className="widget-content searchable-container list">
                    {/* Clean Single-Row Holiday Toolbar */}
                    <div className="hrms-card mb-3" style={{ padding: '12px 16px', borderRadius: '14px' }}>
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                            <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                                <span style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                                    Holidays – {formatDateDyjs(startDate, DateFormat?.DATE_WEEK_NAME_FORMAT_YEAR)}
                                </span>
                                <span className="badge status_font status-blue">
                                    {listHoliday?.length || 0} holidays
                                </span>
                            </div>

                            <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                                <DatePicker
                                    className="custom-datepicker"
                                    picker="year"
                                    allowClear={false}
                                    format={DateFormat?.DATE_WEEK_NAME_FORMAT_YEAR}
                                    value={startDate}
                                    style={{ height: '40px', minHeight: '40px', width: '116px', borderRadius: '10px', backgroundColor: '#FFFFFF' }}
                                    onChange={(date) => {
                                        setStartDate(date);
                                        onChangeApiCalling({
                                            date: date,
                                        });
                                    }}
                                    disabledDate={(current) => current && current.year() > dayjs().year() + 1}
                                />
                                <button
                                    type="button"
                                    id="btn-add-contact"
                                    className="btn btn-primary d-inline-flex align-items-center justify-content-center"
                                    style={{ height: '40px', padding: '0 16px', borderRadius: '10px', fontSize: '12.5px', gap: '6px', whiteSpace: 'nowrap' }}
                                    onClick={() => { setScheduleModel(true); }}
                                >
                                    <IoAddCircleOutline size={17} />
                                    <span>Add Holiday</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {isHolidayLoading && (!listHoliday || listHoliday.length === 0) ? (
                        <TableSkeleton variant="cards" rows={6} withAvatar={false} />
                    ) : (
                        <Row className="g-3">
                            {listHoliday?.length > 0 ? listHoliday?.map((festival) => (
                                <FestivalCard key={festival.id} festival={festival} />
                            )) : (
                                <Col xs={12}>
                                    <div className="hrms-card p-4">
                                        <NoDataFound />
                                    </div>
                                </Col>
                            )}
                        </Row>
                    )}
                </div>
            </div>

            <div className={`modal custom-modal ${scheduleModel ? "fade show d-block" : "d-none"}`}
                id="holidayModal" tabIndex={-1} role="dialog" aria-labelledby="holidayModalTitle" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: '460px' }}>
                    <div className="modal-content border-0" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                        <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                            <div>
                                <h6 className="modal-title mb-1" id="holidayModalTitle" style={{ color: '#FFFFFF', fontSize: '16px', fontWeight: 600 }}>
                                    {is_edit ? 'Edit Holiday' : 'Add Holiday'}
                                </h6>
                                <p className="mb-0" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                    {is_edit ? 'Update holiday title and calendar date' : 'Create a new company holiday entry'}
                                </p>
                            </div>
                            <button type="button" className="btn-close btn-close-white mt-1" data-bs-dismiss="modal" aria-label="Close" onClick={() => { closeModelFunc() }} />
                        </div>
                        <div className="modal-body" style={{ padding: '20px 22px' }}>
                            <form onSubmit={handleSubmit(onSubmitData)}>
                                <div className="mb-3">
                                    <label htmlFor="holiday_name" className="form-label" style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                                        Holiday Name<span className="text-danger ms-1">*</span>
                                    </label>
                                    <input
                                        id="holiday_name"
                                        type="text"
                                        className="form-control"
                                        placeholder="e.g. Holi Festival"
                                        autoComplete="off"
                                        style={{ height: '42px', borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '13px' }}
                                        {...register(AstroInputTypesEnum.NAME, textInputValidation(AstroInputTypesEnum.NAME, 'Enter holiday name'))}
                                    />
                                    {errors[AstroInputTypesEnum.NAME]?.message && (
                                        <div className="errorc ps-1 pt-1">{errors[AstroInputTypesEnum.NAME]?.message}</div>
                                    )}
                                </div>

                                <div className="mb-3">
                                    <label htmlFor={AstroInputTypesEnum.DATE} className="form-label" style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                                        Holiday Date<span className="text-danger ms-1">*</span>
                                    </label>
                                    <DatePicker
                                        id={AstroInputTypesEnum.DATE}
                                        className="custom-datepicker w-100"
                                        format={'YYYY-MM-DD'}
                                        placeholder="YYYY-MM-DD"
                                        value={holidayDate}
                                        style={{ height: '42px', borderRadius: '10px', borderColor: '#E2E8F0', backgroundColor: '#FFFFFF' }}
                                        onChange={(date) => {
                                            setHolidayDate(date);
                                        }}
                                    />
                                    {errors[AstroInputTypesEnum.DATE]?.message && (
                                        <div className="errorc ps-1 pt-1">{errors[AstroInputTypesEnum.DATE]?.message}</div>
                                    )}
                                </div>

                                <div className="d-flex justify-content-end align-items-center pt-3 mt-2" style={{ borderTop: '1px solid #EEF2F6', gap: '10px' }}>
                                    <button type="button" className="btn btn-light" style={{ height: '40px', minWidth: '92px', borderRadius: '10px', fontSize: '13px', fontWeight: 600 }} onClick={() => { closeModelFunc() }}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" style={{ height: '40px', minWidth: '128px', borderRadius: '10px', fontSize: '13px', fontWeight: 600 }}>Save Holiday</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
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


