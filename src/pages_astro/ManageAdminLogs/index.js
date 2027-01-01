import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../layout/Header';
import Slidebar from '../../layout/Slidebar';
import SubNavbar from '../../layout/SubNavbar';
import { EditUser, CustomerList, adminLogs } from '../../utils/api.services';
import { ExportToCSV, ExportToExcel, ExportToPdf, SWIT_DELETE, SWIT_DELETE_SUCCESS, TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import profile_image from '../../assets/Images/default.jpg'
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
import { DateFormat, EMPLOYEE_STATUS, STATUS_COLORS, TimeFormat } from '../../config/commonVariable';
import { IoAddCircleOutline } from 'react-icons/io5';
import ThemeSelect from '../../components/ui/ThemeSelect';
import TableSkeleton from '../../components/ui/TableSkeleton';
import EmptyState from '../../components/ui/EmptyState';
import dayjs from 'dayjs';

export default function ManageSalary() {

    let navigat = useNavigate();
    const dispatch = useDispatch();
    const dateFormat = "MMM-YYYY";
    const [startDate, setStartDate] = useState(dayjs().subtract(1, 'month'));

    const [totalRows, setTotalRows] = useState(0);
    const [checked, setChecked] = useState('');
    const [is_load, setis_load] = useState(false);

    // const { salaryList: { data: salaryList }, } = useSelector((state) => state.masterslice);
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
    const [employeeStatus, setEmployeeStatus] = useState(EMPLOYEE_STATUS[0]);

    const hasInitialLoaded = useRef(false);
    const [first, setFirst] = useState(0);
    const [adminLogsList, setAdminLogsList] = useState([]);
    const [isLogsLoading, setIsLogsLoading] = useState(false);

    const fetchData = async () => {
        setIsLogsLoading(true);
        adminLogs().then((response) => {
            if (response?.code == Codes?.SUCCESS) {
                const filteredLogs = (response?.data || []).filter(
                    (item) => !item?.created_at || !dayjs(item.created_at).isSame(dayjs(), 'day')
                );
                setAdminLogsList(filteredLogs)
            } else {
                setAdminLogsList([])
            }
        }).finally(() => setIsLogsLoading(false));
    };

    useEffect(() => {
        if (adminLogsList?.length === 0) {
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
                    const updatedList = adminLogsList?.user?.filter((item) => item.id !== selectedUser?.id);
                    dispatch(updateCustomerList({
                        ...adminLogsList,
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

    // ---------------------------------- Export Data ----------------------------------

    const handleExportApiCall = async () => {
        dispatch(setLoader(true));
        let submitData = {
            search: globalFilterValue
        }
        const salaryData = adminLogsList?.map((salary, index) => ({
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

    const onPageChange = (Data) => {
        setPage(Data)
    }

    const handleSort = (event) => {
        console.log("Sort event triggered:", event);
        setSortField(event.sortField); // ✅ correct key
        setSortOrder(event.sortOrder);
    };

    function formatText(value) {
        if (!value) return "";

        // remove all underscores
        const cleaned = value.replace(/_/g, " ");

        // capitalize first letter
        return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }

    return (
        <>
            <div className="container-fluid mw-100">
                <SubNavbar title={"Admin Logs List"} header={'Admin Logs List'} />
                <div className="widget-content searchable-container list">
                    {/* Single-Row Clean Filter Toolbar */}
                    <div className="hrms-card mb-3" style={{ padding: '12px 14px', borderRadius: '14px' }}>
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                            <div className="position-relative" style={{ flex: '1 1 200px', maxWidth: '300px', minWidth: '160px' }}>
                                <input
                                    type="text"
                                    className="form-control ps-5"
                                    id="input-search"
                                    placeholder="Search user, module or action..."
                                    value={globalFilterValue}
                                    onChange={(e) => { setFirst(0); setGlobalFilterValue(e.target.value); }}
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
                                        onClick={() => { setFirst(0); setGlobalFilterValue(''); }}
                                        className="border-0 bg-transparent position-absolute top-50 end-0 translate-middle-y me-2 d-inline-flex align-items-center justify-content-center"
                                        style={{ color: '#94A3B8', padding: '4px', cursor: 'pointer' }}
                                    >
                                        <i className="ti ti-x" style={{ fontSize: '14px' }} />
                                    </button>
                                )}
                            </div>
                            <span className="badge status_font status-blue">
                                {adminLogsList?.length || 0} log entries
                            </span>
                        </div>
                    </div>

                    {/* Mobile Cards (< 768px) */}
                    <div className="d-md-none d-flex flex-column" style={{ gap: '10px' }}>
                        {isLogsLoading && adminLogsList.length === 0 ? (
                            <TableSkeleton variant="cards" rows={4} withAvatar={false} cardBadge={false} cardActionsCount={0} />
                        ) : adminLogsList?.length > 0 ? (
                            adminLogsList
                                .filter((r) => {
                                    const q = globalFilterValue.trim().toLowerCase();
                                    if (!q) return true;
                                    return `${r?.user_name || ''} ${r?.module || ''} ${r?.action || ''}`.toLowerCase().includes(q);
                                })
                                .slice(0, 30)
                                .map((rowData, idx) => (
                                    <div key={rowData?.id || idx} className="hrms-card" style={{ padding: '14px', borderRadius: '12px' }}>
                                        <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                                            <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>
                                                {rowData?.user_name || '-'}
                                            </span>
                                            <span className="badge status_font status-blue">{formatText(rowData?.action) || '-'}</span>
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#475569' }}>
                                            Module: <strong style={{ color: '#0F172A' }}>{formatText(rowData?.module) || '-'}</strong>
                                        </div>
                                        <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '4px' }}>
                                            {formatDate(rowData?.created_at, DateFormat?.DATE_YEAR_WISE_SLASH_TIME_FORMAT)}
                                        </div>
                                    </div>
                                ))
                        ) : (
                            <div className="hrms-card text-center" style={{ padding: '32px', color: '#64748B', fontSize: '13.5px' }}>No Logs found.</div>
                        )}
                    </div>

                    {/* Desktop DataTable */}
                    <div className="d-none d-md-block">
                        {isLogsLoading && adminLogsList.length === 0 ? (
                            <TableSkeleton
                                variant="table"
                                rows={6}
                                schema={['index', 'text', 'date', 'text', 'text']}
                            />
                        ) : (
                            <div className="card p-0 overflow-hidden">
                                <div className="table-responsive">
                                    <DataTable
                                        value={adminLogsList}
                                        paginator
                                        first={first}
                                        rows={perPage}
                                        onPage={(e) => setFirst(e.first)}
                                        globalFilter={globalFilterValue}
                                        globalFilterFields={['user_name', 'module', 'action']}
                                        currentPageReportTemplate='Showing {first} to {last} of {totalRecords} logs'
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
                                                title="No admin logs found"
                                                description="No audit entries match your search query."
                                                onReset={globalFilterValue ? () => { setFirst(0); setGlobalFilterValue(''); } : undefined}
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
                                            field="user_name"
                                            header="User Name"
                                            sortable
                                            style={{ minWidth: '12rem', whiteSpace: 'nowrap', textTransform: 'capitalize' }}
                                            body={(rowData) => <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A' }}>{rowData?.user_name || '-'}</span>}
                                        />

                                        <Column
                                            field="module"
                                            header="Module"
                                            sortable
                                            style={{ minWidth: '11rem', whiteSpace: 'nowrap', textTransform: 'capitalize' }}
                                            body={(rowData) => <span style={{ color: '#334155', fontSize: '13px' }}>{formatText(rowData?.module)}</span>}
                                        />

                                        <Column
                                            field="action"
                                            header="Action"
                                            style={{ minWidth: '10rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => {
                                                const act = String(rowData?.action || '').toLowerCase();
                                                const cls = act.includes('delete') || act.includes('remove') || act.includes('reject')
                                                    ? 'status-danger'
                                                    : act.includes('add') || act.includes('create') || act.includes('approve')
                                                        ? 'status-success'
                                                        : 'status-blue';
                                                return <span className={`badge status_font ${cls}`}>{formatText(rowData?.action) || '-'}</span>;
                                            }}
                                        />

                                        <Column
                                            field="created_at"
                                            header="Timestamp"
                                            sortable
                                            style={{ minWidth: '11rem', whiteSpace: 'nowrap' }}
                                            body={(rowData) => (
                                                <span style={{ color: '#475569', fontSize: '12.5px' }}>
                                                    {formatDate(rowData?.created_at, DateFormat?.DATE_YEAR_WISE_SLASH_TIME_FORMAT)}
                                                </span>
                                            )}
                                        />
                                    </DataTable>
                                </div>
                            </div>
                        )}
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


