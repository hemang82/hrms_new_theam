import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../layout/Header';
import Slidebar from '../../layout/Slidebar';
import SubNavbar from '../../layout/SubNavbar';
import { EditUser, CustomerList, editSaturday } from '../../utils/api.services';
import { ExportToCSV, ExportToExcel, ExportToPdf, SWIT_DELETE, SWIT_DELETE_SUCCESS, TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import profile_image from '../../assets/Images/default.jpg'
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import "primereact/resources/themes/lara-light-cyan/theme.css";
import { getCustomerListThunk, getSalaryListThunk, getSaturdayListThunk, setLoader, updateCustomerList, updateSaterdayList } from '../../Store/slices/MasterSlice';
import Constatnt, { Codes, ModelName, SEARCH_DELAY } from '../../config/constant';
import useDebounce from '../hooks/useDebounce';
import { closeModel, formatDate, formatDateDyjs, getAllStatusObject, getLoanStatusObject, getSaturdayOrdinal, openModel } from '../../config/commonFunction';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';
import Pagination from '../../component/Pagination';
import { DateFormat, getAttendanceStatusColor, getStatus, STATUS_COLORS } from '../../config/commonVariable';
import { IoAddCircleOutline } from 'react-icons/io5';
import { DatePicker } from 'antd';
import dayjs from 'dayjs';
import { InputSwitch } from 'primereact/inputswitch';
import { Container, Row, Col, Card, Button, Image, Badge, Spinner } from 'react-bootstrap';
import { CiCalendarDate } from 'react-icons/ci';
import { motion } from "framer-motion";
import { NoDataFound } from '../CommonPages/NoDataFound';
import { CardGridSkeleton } from '../../components/ui/PageSkeletons';

export default function ManageSaturday() {

    let navigat = useNavigate();
    const dispatch = useDispatch();
    const dateFormat = "YYYY";
    const [startDate, setStartDate] = useState(dayjs()); // ✅ start of previous month

    const [totalRows, setTotalRows] = useState(0);
    const [checked, setChecked] = useState('');
    const [is_load, setis_load] = useState(false);

    const { saturdayList: { data: saturdayList }, loadingByKey } = useSelector((state) => state.masterslice);
    const isSaturdayLoading = (loadingByKey?.saturdayList || 0) > 0;
    const { customModel } = useSelector((state) => state.masterslice);

    const [selectedUser, setSelectedUser] = useState()

    const [loading, setLoading] = useState(false);
    const [globalFilterValue, setGlobalFilterValue] = useState('');
    const debounce = useDebounce(globalFilterValue, SEARCH_DELAY);
    const [filters, setFilters] = useState({ global: { value: '' } });
    const [sortField, setSortField] = useState('created_at');
    const [sortOrder, setSortOrder] = useState(-1);
    const [perPage, setPerPage] = useState(15);
    const [page, setPage] = useState(1);

    const hasInitialLoaded = useRef(false);

    const fetchData = async () => {
        const request = {
            // "month": startDate ? formatDateDyjs(startDate, 'MM') : null,
            year: startDate ? formatDateDyjs(startDate, 'YYYY') : null,
            // month: startDate ? formatDateDyjs(startDate, 'MM') : null,
            // "page": 1,
            // "limit": 10
        }
        await dispatch(getSaturdayListThunk(request));

    };

    useEffect(() => {
        if (saturdayList?.length == 0) {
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
                    const updatedList = saturdayList?.user?.filter((item) => item.id !== selectedUser?.id);
                    dispatch(updateCustomerList({
                        ...saturdayList,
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

    const onGlobalFilterChange = (e) => {
        const value = e.target.value;
        let _filters = { ...filters };

        if (_filters['global']) { // Check if _filters['global'] is defined
            _filters['global'].value = value;
        }

        setFilters(_filters);
        setGlobalFilterValue(value);
    };

    const onChangeApiCalling = (data) => {
        const request = {
            year: data?.date ? formatDateDyjs(data.date, 'YYYY') : null
            // month: data?.date ? formatDateDyjs(data.date, 'MM') : null
        };
        dispatch(getSaturdayListThunk(request));
    };

    const handleToggle = (rowData) => {
        console.log('rowData', rowData);
        let submitData = {
            id: rowData?.id,
            type: rowData?.type == "working" ? "off" : "working",
            date: rowData?.date
        }
        editSaturday(submitData).then((response) => {
            if (response.code == Codes.SUCCESS) {
                let updatedList = saturdayList?.map((item) => {
                    if (rowData?.id == item.id) {
                        return {
                            ...item,
                            type: response?.data?.type,
                        };
                    }
                    return item;
                });
                dispatch(updateSaterdayList(updatedList));
                TOAST_SUCCESS(response?.message)
            } else {
                TOAST_ERROR(response.message)
            }
        })
    };

    const SaturdayMonthCard = ({ monthObj }) => {
        const [saturdays, setSaturdays] = useState(monthObj.data || []);
        const [loadingId, setLoadingId] = useState(null);

        const handleToggle = async (rowData) => {
            setLoadingId(rowData.id);

            let submitData = {
                id: rowData?.id,
                type: rowData?.type == "working" ? "off" : "working",
                date: rowData?.date,
            };

            try {
                const response = await editSaturday(submitData);

                if (response.code == Codes.SUCCESS) {
                    setSaturdays((prev) =>
                        prev.map((sat) =>
                            sat.id === rowData.id
                                ? { ...sat, type: sat.type == "working" ? "off" : "working" }
                                : sat
                        )
                    );
                    TOAST_SUCCESS(response?.message);
                } else {
                    TOAST_ERROR(response.message);
                }
            } catch (error) {
                console.error("Toggle API Error:", error);
                TOAST_ERROR("Something went wrong. Please try again.");
            } finally {
                setLoadingId(null);
            }
        };
        return (
            <div className="d-flex w-100">
                <div
                    className="hrms-card w-100 d-flex flex-column"
                    style={{
                        borderRadius: '14px',
                        padding: '16px 18px',
                        borderTop: `3px solid ${monthObj.is_current ? '#1F7494' : '#E2E8F0'}`,
                        backgroundColor: '#FFFFFF',
                    }}
                >
                    <div className="d-flex align-items-center justify-content-between mb-3 pb-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                        <h6 className="mb-0" style={{ fontSize: '14.5px', fontWeight: 600, color: '#0F172A' }}>
                            {dayjs(`${dayjs().year()}-${monthObj.month}-01`).format("MMMM YYYY")}
                        </h6>
                        {monthObj.is_current ? (
                            <span className="badge status_font status-blue" style={{ height: '22px', fontSize: '10.5px', padding: '0 9px' }}>
                                Current
                            </span>
                        ) : (
                            <span style={{ fontSize: '11.5px', fontWeight: 500, color: '#94A3B8' }}>
                                {saturdays.slice(0, 5).filter((s) => s.type === 'working').length} working
                            </span>
                        )}
                    </div>

                    <div className="d-flex align-items-center mb-1 px-1" style={{ fontSize: '10.5px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ flex: '0 0 38%' }}>Date</div>
                        <div style={{ flex: '0 0 18%' }}>Sat #</div>
                        <div style={{ flex: '1' }}>Type</div>
                        <div style={{ width: '48px', textAlign: 'right' }}>Toggle</div>
                    </div>

                    <div className="d-flex flex-column">
                        {saturdays.slice(0, 5).map((rowData, i) => {
                            const isWorking = rowData.type === "working";
                            return (
                                <div
                                    key={rowData.id}
                                    className="d-flex align-items-center px-1"
                                    style={{
                                        paddingTop: '9px',
                                        paddingBottom: '9px',
                                        borderTop: i > 0 ? '1px solid #F1F5F9' : 'none',
                                    }}
                                >
                                    <div style={{ flex: '0 0 38%', fontSize: '12.5px', fontWeight: 600, color: '#0F172A' }}>
                                        {dayjs(rowData.date).format(DateFormat?.DATE_FORMAT || "DD/MM/YYYY")}
                                    </div>
                                    <div style={{ flex: '0 0 18%', fontSize: '12px', fontWeight: 500, color: '#64748B' }}>
                                        {getSaturdayOrdinal(rowData.date) || "-"}
                                    </div>
                                    <div style={{ flex: '1' }}>
                                        <span
                                            className={`badge status_font ${isWorking ? 'status-success' : 'status-warning'}`}
                                            style={{ height: '24px', fontSize: '11px', padding: '0 9px' }}
                                        >
                                            <span
                                                style={{
                                                    width: '6px',
                                                    height: '6px',
                                                    borderRadius: '999px',
                                                    backgroundColor: isWorking ? '#059669' : '#D97706',
                                                    display: 'inline-block',
                                                }}
                                            />
                                            {isWorking ? 'Working' : 'Off'}
                                        </span>
                                    </div>
                                    <div className="position-relative d-flex justify-content-end" style={{ width: '48px' }}>
                                        <div className="toggle-switch" style={{ transform: 'scale(0.9)', transformOrigin: 'right center' }}>
                                            <input
                                                type="checkbox"
                                                id={`customSoftSwitch-${rowData.id}`}
                                                checked={isWorking}
                                                onChange={() => handleToggle(rowData)}
                                                disabled={loadingId === rowData.id}
                                            />
                                            <label
                                                htmlFor={`customSoftSwitch-${rowData.id}`}
                                                className={`toggle-switch-label ${isWorking ? "active" : ""}`}
                                            >
                                                <span className="toggle-switch-slider"></span>
                                            </label>
                                        </div>
                                        {loadingId === rowData.id && (
                                            <div
                                                className="position-absolute top-50 start-50 translate-middle"
                                                style={{ pointerEvents: "none" }}
                                            >
                                                <Spinner animation="border" size="sm" />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <>
            <div className="container-fluid mw-100">
                <SubNavbar title={"Saturday List"} header={'Saturday List'} />
                <div className="widget-content searchable-container list">
                    {/* Clean Single-Row Year Filter Toolbar */}
                    <div className="hrms-card mb-3" style={{ padding: '12px 16px', borderRadius: '14px' }}>
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                            <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                                <span style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                                    Saturday Schedule – {formatDateDyjs(startDate, 'YYYY')}
                                </span>
                                <span className="badge status_font status-blue">
                                    {saturdayList?.length || 0} months
                                </span>
                            </div>

                            <DatePicker
                                className="custom-datepicker"
                                picker="year"
                                allowClear={false}
                                format="YYYY"
                                value={startDate}
                                style={{ height: '40px', minHeight: '40px', width: '116px', borderRadius: '10px', backgroundColor: '#FFFFFF' }}
                                onChange={(date) => {
                                    setStartDate(date);
                                    onChangeApiCalling({
                                        date: date,
                                    });
                                }}
                            />
                        </div>
                    </div>

                    {isSaturdayLoading && (!saturdayList || saturdayList.length === 0) ? (
                        <CardGridSkeleton variant="saturday" count={4} />
                    ) : (
                    <div className="saturday_month_view_section hrms-saturday-grid">
                        {saturdayList?.length > 0 ? saturdayList?.map((monthObj) => (
                            <SaturdayMonthCard key={monthObj?.month} monthObj={monthObj} />
                        )) : (
                            <div className="hrms-card p-4" style={{ gridColumn: '1 / -1' }}>
                                <NoDataFound />
                            </div>
                        )}
                    </div>
                    )}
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


