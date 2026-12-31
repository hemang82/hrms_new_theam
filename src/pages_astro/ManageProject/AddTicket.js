import React, { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import { addAttendance, addTicket, editTicket } from '../../utils/api.services';
import BackLink from '../../components/ui/BackLink';
import SubNavbar from '../../layout/SubNavbar';
import Constatnt, { AwsFolder, Codes } from '../../config/constant';
import { formatDate, formatDateDyjs, getBreakMinutes, getWorkingHours, selectOption, selectOptionCustomer, textInputValidation, } from '../../config/commonFunction';
import { AstroInputTypesEnum, DateFormat, EMPLOYEE_STATUS, InputRegex, PROJECT_LIST, PROJECT_PRIORITY, TASK_LIST, TimeFormat } from '../../config/commonVariable';
import { useDispatch, useSelector } from 'react-redux';
import { getAssignTaskListThunk, getCustomerListThunk, getListTicketThunk, getProjectListThunk, setLoader } from '../../Store/slices/MasterSlice';
import Spinner from '../../component/Spinner';
import { DatePicker, Select, Space } from 'antd';
import dayjs from 'dayjs';
import { PATHS } from '../../Router/PATHS';
import ReactQuill from 'react-quill-new';
import "react-quill-new/dist/quill.snow.css";

export default function AddTicket() {

    const navigation = useNavigate();
    const dispatch = useDispatch();

    const location = useLocation();
    var TicketData = location?.state;

    const { assignTaskList: { data: assignTaskList } } = useSelector((state) => state.masterslice);
    const { projectList: { data: projectList } } = useSelector((state) => state.masterslice);
    const { customerList: { data: customerList }, } = useSelector((state) => state.masterslice);

    const [is_loding, setIs_loading] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [selectedProject, setSelectedProject] = useState({});


    const { register, handleSubmit, setValue, clearErrors, reset, watch, control, trigger, formState: { errors }, } = useForm({
        defaultValues: {
            breaks: [{ start: null, end: null }],
        },
    });

    // const { fields, append, remove } = useFieldArray({
    //     control,
    //     name: "breaks",
    // });

    useEffect(() => {
        const request = {
            emp_leave_company: EMPLOYEE_STATUS[0]?.key
        };
        if (customerList?.length === 0) {
            dispatch(getCustomerListThunk(request));
        }
        if (projectList?.length === 0) {
            dispatch(getProjectListThunk({}));
        }
    }, [])

    useEffect(() => {
        if (TicketData && customerList?.length > 0) {

            setValue(AstroInputTypesEnum.PROJECT, TicketData?.project_id || null);

            setValue(AstroInputTypesEnum.TITLE, TicketData?.title || null);

            // watch(AstroInputTypesEnum.PROJECT) && setValue(AstroInputTypesEnum.TASK, TicketData?.task_id?.toString() || null);

            setValue(AstroInputTypesEnum.DESCRIPTION, TicketData?.description || null);

            // get selected objects
            const selectedObjects = projectList?.filter((p) => (p.id == TicketData?.project_id));
            setSelectedProject(selectedObjects?.length > 0 ? selectedObjects[0]?.team?.split(",").map((id) => id.trim()) : []);

            if (selectedObjects?.length > 0) {
                const AssignTO = TicketData?.assign_to ? TicketData?.assign_to?.split(",").map(String) : [];
                setValue(AstroInputTypesEnum.EMPLOYEE, AssignTO || []);
            }
            dispatch(setLoader(false))
        }
    }, [TicketData, customerList]);

    const onSubmitData = async (data) => {
        try {
            dispatch(setLoader(true))
            let request = {
                project_id: data[AstroInputTypesEnum.PROJECT],
                // task_id: data[AstroInputTypesEnum.TASK],
                title: data[AstroInputTypesEnum.TITLE],
                description: data[AstroInputTypesEnum.DESCRIPTION],
                // deadline: formatDateDyjs(data[AstroInputTypesEnum.DATE], DateFormat?.DATE_DASH_TIME_FORMAT),
                assign_to: data[AstroInputTypesEnum.EMPLOYEE]?.length == 1 ? data[AstroInputTypesEnum.EMPLOYEE][0]?.toString() : data[AstroInputTypesEnum.EMPLOYEE],
                // priority: data[AstroInputTypesEnum.PRIORITY]
                status: ""
            };
            if (TicketData) {
                request.ticket_id = TicketData?.id?.toString();
                editTicket(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message)
                        dispatch(getListTicketThunk({}));
                        navigation(PATHS?.LIST_TICKET)
                    } else {
                        TOAST_ERROR(response.message)
                    }
                })
            } else {
                addTicket(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message)
                        navigation(PATHS?.LIST_TICKET)
                        dispatch(getListTicketThunk({}));
                        dispatch(setLoader(false))
                    } else {
                        TOAST_ERROR(response.message)
                        dispatch(setLoader(false))
                    }
                })
            }
        } catch (error) {
            TOAST_ERROR('Somthing went wrong')
            dispatch(setLoader(false))
        }
    }

    const handleInputChange = async (key, value) => {
        let filteredValue = value;
        if (key === AstroInputTypesEnum.PANCARD) {
            filteredValue = value.replace(InputRegex.ONCHANGE_PANNUMBER_REGEX, '');
        } else if (key === AstroInputTypesEnum.ADHARCARD) {
            filteredValue = value.replace(InputRegex.ONCHANGE_AADHAR_REGEX, '');
        } else if (key === AstroInputTypesEnum.MOBILE || key === AstroInputTypesEnum.MONTHLY_SALARY) {
            filteredValue = value.replace(InputRegex.ONCHANGE_MOBILE_REGEX, '');
        }
        setValue(key, filteredValue)
        clearErrors(key);               // Clear error message (if any)
        await trigger(key);
    };

    const handleChange = value => {
        console.log(`selected ${value}`);
    };

    return (
        <>
            {<Spinner isActive={is_loding} message={'Please Wait'} />}
            <div className="container-fluid mw-100" style={{ fontFamily: 'var(--font-sans), "Manrope", sans-serif' }}>
                <BackLink to={PATHS.LIST_TICKET} label="Back to Tickets" />
                <SubNavbar title={TicketData ? 'Edit Ticket' : 'Add Ticket'} header={'Ticket List'} subHeaderOnlyView={TicketData ? 'Edit Ticket' : 'Add Ticket'} />
                <form onSubmit={handleSubmit(onSubmitData)} noValidate>
                    {/* Section 1: Ticket & Project Details */}
                    <div className="hrms-card hrms-form-section mb-3" style={{ padding: '22px 24px', borderRadius: '14px' }}>
                        <div className="mb-3 pb-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                            <h6 className="mb-0" style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                                1. Ticket &amp; Project Details
                            </h6>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                Select the project, enter a concise ticket name, and assign team members
                            </div>
                        </div>

                        <div className="row g-3">
                            <div className="col-12 col-md-6">
                                <label htmlFor="ticket_project" className="form-label">
                                    Select Project <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <Controller
                                    name={AstroInputTypesEnum.PROJECT}
                                    control={control}
                                    rules={{ required: "Select at least one project" }}
                                    render={({ field }) => (
                                        <Select
                                            id="ticket_project"
                                            style={{ width: "100%" }}
                                            placeholder="Select project"
                                            value={field.value || undefined}
                                            onChange={(selectedIds) => {
                                                field.onChange(selectedIds);
                                                setValue(AstroInputTypesEnum.PROJECT, selectedIds);
                                                const selectedObjects = projectList?.filter((p) => (p.id == selectedIds));
                                                setSelectedProject(selectedObjects?.length > 0 ? selectedObjects[0]?.team?.split(",").map((id) => id.trim()) : []);
                                            }}
                                            options={projectList?.map((c) => ({
                                                label: c.name,
                                                value: c.id,
                                            })) || []}
                                            disabled={TicketData ? true : false}
                                            optionFilterProp="label"
                                            showSearch
                                            optionRender={(option) => (
                                                <Space>{option?.label}</Space>
                                            )}
                                        />
                                    )}
                                />
                                {errors[AstroInputTypesEnum.PROJECT]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                        {errors[AstroInputTypesEnum.PROJECT]?.message}
                                    </div>
                                )}
                            </div>

                            <div className="col-12 col-md-6">
                                <label htmlFor="ticket_title" className="form-label">
                                    Ticket Name <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    id="ticket_title"
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g. Fix attendance export date format"
                                    autoComplete="nope"
                                    {...register(AstroInputTypesEnum.TITLE, textInputValidation(AstroInputTypesEnum.TITLE, 'Enter ticket name'))}
                                />
                                {errors[AstroInputTypesEnum.TITLE]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                        {errors[AstroInputTypesEnum.TITLE]?.message}
                                    </div>
                                )}
                            </div>

                            <div className="col-12">
                                <label htmlFor="ticket_employees" className="form-label">
                                    Select Employee <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <Controller
                                    name={AstroInputTypesEnum.EMPLOYEE}
                                    control={control}
                                    rules={{ required: "Select at least one employee" }}
                                    render={({ field }) => (
                                        <Select
                                            id="ticket_employees"
                                            mode="multiple"
                                            style={{ width: "100%" }}
                                            placeholder={selectedProject?.length > 0 ? "Select team members" : "Select a project first to load members"}
                                            value={field.value || []}
                                            onChange={(selectedIds) => {
                                                field.onChange(selectedIds);
                                                setValue(AstroInputTypesEnum.EMPLOYEE, selectedIds);
                                            }}
                                            options={
                                                customerList?.filter((c) => selectedProject?.length > 0 && selectedProject?.includes(String(c.id)))
                                                    .map((c) => ({
                                                        label: c.name,
                                                        value: String(c.id),
                                                    })) || []
                                            }
                                            optionRender={(option) => (
                                                <Space>{option?.label}</Space>
                                            )}
                                            optionFilterProp="label"
                                        />
                                    )}
                                />
                                {errors[AstroInputTypesEnum.EMPLOYEE]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                        {errors[AstroInputTypesEnum.EMPLOYEE]?.message}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Section 2: Ticket Description */}
                    <div className="hrms-card hrms-form-section" style={{ padding: '22px 24px', borderRadius: '14px' }}>
                        <div className="mb-3 pb-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                            <h6 className="mb-0" style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                                2. Ticket Description
                            </h6>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                Describe the issue, steps to reproduce, or expected outcome
                            </div>
                        </div>

                        <div>
                            <label htmlFor="ticket_description" className="form-label">
                                Description <span style={{ color: '#DC2626' }}>*</span>
                            </label>
                            <Controller
                                name={AstroInputTypesEnum.DESCRIPTION}
                                control={control}
                                rules={{ required: "Enter description" }}
                                render={({ field }) => (
                                    <ReactQuill
                                        {...field}
                                        theme="snow"
                                        placeholder="Write ticket details..."
                                        className="custom-quill w-100"
                                    />
                                )}
                            />
                            {errors[AstroInputTypesEnum.DESCRIPTION]?.message && (
                                <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                    {errors[AstroInputTypesEnum.DESCRIPTION]?.message}
                                </div>
                            )}
                        </div>

                        <div className="d-flex justify-content-end align-items-center pt-3 mt-4" style={{ borderTop: '1px solid #EEF2F6', gap: '10px' }}>
                            <button
                                type="button"
                                className="btn btn-light"
                                style={{ height: '40px', minWidth: '100px', borderRadius: '10px', fontSize: '13px', fontWeight: 600 }}
                                onClick={() => { navigation(PATHS?.LIST_TICKET) }}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn btn-primary"
                                style={{ height: '40px', minWidth: '136px', borderRadius: '10px', fontSize: '13px', fontWeight: 600 }}
                            >
                                {TicketData ? 'Update Ticket' : 'Create Ticket'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    )
}
