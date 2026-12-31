import React, { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import { addAssignTask, addAttendance, editAssignTask } from '../../utils/api.services';
import BackLink from '../../components/ui/BackLink';
import SubNavbar from '../../layout/SubNavbar';
import Constatnt, { AwsFolder, Codes } from '../../config/constant';
import { formatDate, formatDateDyjs, formatDateIncommingDyjs, getBreakMinutes, getWorkingHours, selectOption, selectOptionCustomer, textInputValidation, } from '../../config/commonFunction';
import { AstroInputTypesEnum, DateFormat, EMPLOYEE_STATUS, InputRegex, PROJECT_LIST, PROJECT_PRIORITY, TimeFormat } from '../../config/commonVariable';
import { useDispatch, useSelector } from 'react-redux';
import { getAssignTaskListThunk, getCustomerListThunk, getProjectListThunk, setLoader } from '../../Store/slices/MasterSlice';
import Spinner from '../../component/Spinner';
import { DatePicker, Select, Space } from 'antd';
import dayjs from 'dayjs';
import { PATHS } from '../../Router/PATHS';
import ReactQuill from 'react-quill-new';
import "react-quill-new/dist/quill.snow.css";

export default function AddAssignTask() {
    const navigation = useNavigate();
    const dispatch = useDispatch();

    const location = useLocation();
    var AssignTaskData = location?.state;

    const { projectList: { data: projectList } } = useSelector((state) => state.masterslice);
    const { customerList: { data: customerList }, } = useSelector((state) => state.masterslice);

    const [is_loding, setIs_loading] = useState(false);
    const [selectedProject, setSelectedProject] = useState({});

    const { register, handleSubmit, setValue, clearErrors, reset, watch, control, trigger, formState: { errors }, } = useForm({
        defaultValues: {
            dates: [{ value: "", isEdit: false }]
            // dates: defaultDates.map(date => ({ value: date, isEdit: true }))
        }
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: "dates"
    });

    useEffect(() => {
        if (projectList?.length === 0) {
            dispatch(getProjectListThunk({}));
        }
    }, []);

    useEffect(() => {
        const request = {
            emp_leave_company: EMPLOYEE_STATUS[0]?.key
        };
        if (customerList?.length === 0) {
            dispatch(getCustomerListThunk(request));
        }
    }, [])

    useEffect(() => {
        if (AssignTaskData && customerList?.length > 0) {

            dispatch(setLoader(true))

            setValue(AstroInputTypesEnum.PROJECT, AssignTaskData?.project_id || null);
            setValue(AstroInputTypesEnum.NAME, AssignTaskData?.title || null);
            setValue(AstroInputTypesEnum.DESCRIPTION, AssignTaskData?.description || null);
            setValue(AstroInputTypesEnum.PRIORITY, AssignTaskData?.priority || null);
            setValue(AstroInputTypesEnum.DATE, AssignTaskData?.due_date ? dayjs(AssignTaskData?.due_date, 'YYYY-MM-DD') : null);
            // get selected objects
            const selectedObjects = projectList?.filter((p) => (p.id == AssignTaskData?.project_id));
            setSelectedProject(selectedObjects?.length > 0 ? selectedObjects[0]?.team?.split(",").map((id) => id.trim()) : []);
            if (selectedObjects?.length > 0) {
                // Extract user_id as strings
                const teamArray = AssignTaskData?.assigned_users?.map(user => String(user.user_id)) || [];
                // Set value in form
                setValue(AstroInputTypesEnum.EMPLOYEE, teamArray);
            }

            const formattedDates = Array.isArray(AssignTaskData?.due_date)
                ? AssignTaskData.due_date.map(date => ({
                    value: dayjs(date, "YYYY-MM-DD").format(DateFormat?.DATE_FORMAT), // convert to display format
                    isEdit: true
                }))
                : [];

            // If empty, fallback to default empty field
            const datesForForm = formattedDates.length > 0
                ? formattedDates
                : [{ value: "", isEdit: false }];

            setValue("dates", datesForForm);
            dispatch(setLoader(false))
        }
    }, [AssignTaskData, customerList]);

    const onSubmitData = async (data) => {
        try {
            const newDateValue = data.dates.find(item => item.isEdit === false)?.value ?? "";

            dispatch(setLoader(true))
            let request = {
                project_id: data[AstroInputTypesEnum.PROJECT],
                title: data[AstroInputTypesEnum.NAME],
                description: data[AstroInputTypesEnum.DESCRIPTION],
                due_date: newDateValue ? [formatDateIncommingDyjs(newDateValue, DateFormat?.DATE_FORMAT, DateFormat?.DATE_DASH_TIME_FORMAT)] : [],
                assign_to: data[AstroInputTypesEnum.EMPLOYEE]?.length == 1 ? data[AstroInputTypesEnum.EMPLOYEE][0]?.toString() : data[AstroInputTypesEnum.EMPLOYEE],
                priority: data[AstroInputTypesEnum.PRIORITY],
                status: ""
            };
            console.log('request', request, 'newDateValue', data[AstroInputTypesEnum.EMPLOYEE]);
            if (AssignTaskData) {
                request.task_id = AssignTaskData?.task_id?.toString();
                addAssignTask(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message)
                        navigation(PATHS?.LIST_ASSIGN_TASK)
                        dispatch(getAssignTaskListThunk({}));
                        dispatch(setLoader(false))
                    } else {
                        TOAST_ERROR(response.message)
                        dispatch(setLoader(false))
                    }
                })
            } else {
                addAssignTask(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message)
                        navigation(PATHS?.LIST_ASSIGN_TASK)
                        dispatch(getAssignTaskListThunk({}));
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
                <BackLink to={PATHS.LIST_ASSIGN_TASK} label="Back to Assigned Tasks" />
                <SubNavbar title={AssignTaskData ? 'Edit Assign Task' : 'Add Assign Task'} header={'Assign Task List'} subHeaderOnlyView={AssignTaskData ? 'Edit Assign Task' : 'Add Assign Task'} />
                <form onSubmit={handleSubmit(onSubmitData)} noValidate>
                    {/* Section 1: Task & Project Info */}
                    <div className="hrms-card hrms-form-section mb-3" style={{ padding: '22px 24px', borderRadius: '14px' }}>
                        <div className="mb-3 pb-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                            <h6 className="mb-0" style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                                1. Task &amp; Project Info
                            </h6>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                Select the project and enter a clear, descriptive task title
                            </div>
                        </div>

                        <div className="row g-3">
                            <div className="col-12 col-md-5">
                                <label htmlFor="task_project" className="form-label">
                                    Select Project <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <Controller
                                    name={AstroInputTypesEnum.PROJECT}
                                    control={control}
                                    rules={{ required: "Select at least one project" }}
                                    render={({ field }) => (
                                        <Select
                                            id="task_project"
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
                                            optionFilterProp="label"
                                            showSearch
                                            optionRender={(option) => (
                                                <Space>{option?.label}</Space>
                                            )}
                                            disabled={AssignTaskData ? true : false}
                                        />
                                    )}
                                />
                                {errors[AstroInputTypesEnum.PROJECT]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                        {errors[AstroInputTypesEnum.PROJECT]?.message}
                                    </div>
                                )}
                                {AssignTaskData && (
                                    <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '5px' }}>
                                        Project cannot be changed while editing an existing task.
                                    </div>
                                )}
                            </div>

                            <div className="col-12 col-md-7">
                                <label htmlFor="task_name" className="form-label">
                                    Task Name <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    id="task_name"
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g. Implement payroll tax API"
                                    autoComplete="nope"
                                    {...register(AstroInputTypesEnum.NAME, textInputValidation(AstroInputTypesEnum.NAME, 'Enter task name'))}
                                />
                                {errors[AstroInputTypesEnum.NAME]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                        {errors[AstroInputTypesEnum.NAME]?.message}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Section 2: Assignment, Priority & Deadlines */}
                    <div className="hrms-card hrms-form-section mb-3" style={{ padding: '22px 24px', borderRadius: '14px' }}>
                        <div className="mb-3 pb-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                            <h6 className="mb-0" style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                                2. Assignment, Priority &amp; Deadlines
                            </h6>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                Assign team members, set task priority, and schedule deadline date(s)
                            </div>
                        </div>

                        <div className="row g-3">
                            <div className="col-12">
                                <label htmlFor="task_employees" className="form-label">
                                    Select Employee <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <Controller
                                    name={AstroInputTypesEnum.EMPLOYEE}
                                    control={control}
                                    rules={{ required: "Select at least one employee" }}
                                    render={({ field }) => (
                                        <Select
                                            id="task_employees"
                                            mode="multiple"
                                            style={{ width: "100%" }}
                                            placeholder={selectedProject?.length > 0 ? "Select team members" : "Select a project first to filter team members"}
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
                                            optionFilterProp="label"
                                            optionRender={(option) => (
                                                <Space>{option?.label}</Space>
                                            )}
                                        />
                                    )}
                                />
                                {errors[AstroInputTypesEnum.EMPLOYEE]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                        {errors[AstroInputTypesEnum.EMPLOYEE]?.message}
                                    </div>
                                )}
                            </div>

                            <div className="col-12 col-md-4">
                                <div className="d-flex align-items-center" style={{ height: '24px', marginBottom: '6px' }}>
                                    <label htmlFor="task_priority" className="form-label mb-0">
                                        Priority <span style={{ color: '#DC2626' }}>*</span>
                                    </label>
                                </div>
                                <Controller
                                    name={AstroInputTypesEnum.PRIORITY}
                                    control={control}
                                    rules={{ required: "Select priority" }}
                                    render={({ field }) => (
                                        <Select
                                            id="task_priority"
                                            style={{ width: "100%" }}
                                            placeholder="Select priority"
                                            value={field.value || undefined}
                                            onChange={(selectedId) => {
                                                field.onChange(selectedId);
                                                setValue(AstroInputTypesEnum.PRIORITY, selectedId);
                                            }}
                                            options={PROJECT_PRIORITY?.map((c) => ({
                                                label: c.value,
                                                value: c.key,
                                            })) || []}
                                            optionRender={(option) => <Space>{option?.label}</Space>}
                                        />
                                    )}
                                />
                                {errors[AstroInputTypesEnum.PRIORITY]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                        {errors[AstroInputTypesEnum.PRIORITY]?.message}
                                    </div>
                                )}
                            </div>

                            <div className="col-12 col-md-8">
                                <div className="d-flex justify-content-between align-items-center" style={{ height: '24px', marginBottom: '6px' }}>
                                    <label className="form-label mb-0">
                                        Deadline Date <span style={{ color: '#DC2626' }}>*</span>
                                    </label>
                                    {!fields?.some(item => item.isEdit === false) && (
                                        <button
                                            type="button"
                                            className="btn btn-sm d-inline-flex align-items-center"
                                            style={{
                                                height: '24px',
                                                minHeight: '24px',
                                                padding: '0 10px',
                                                borderRadius: '7px',
                                                backgroundColor: '#EAF4F8',
                                                border: '1px solid rgba(31, 116, 148, 0.35)',
                                                color: '#1F7494',
                                                fontSize: '11.5px',
                                                fontWeight: 600,
                                            }}
                                            onClick={() => append({ value: "", isEdit: false })}
                                        >
                                            + Add Date
                                        </button>
                                    )}
                                </div>
                                <div className="row g-2">
                                    {fields.map((item, index) => (
                                        <div key={item.id} className={fields.length > 1 ? "col-12 col-sm-6" : "col-12"}>
                                            <Controller
                                                name={`dates.${index}.value`}
                                                control={control}
                                                rules={{ required: "Select Deadline Date" }}
                                                render={({ field }) => (
                                                    <DatePicker
                                                        className="form-control custom-datepicker w-100"
                                                        format={DateFormat?.DATE_FORMAT}
                                                        value={field.value ? dayjs(field.value, DateFormat?.DATE_FORMAT) : null}
                                                        onChange={(date) =>
                                                            field.onChange(date ? dayjs(date).format(DateFormat?.DATE_FORMAT) : null)
                                                        }
                                                        allowClear={false}
                                                        disabled={item.isEdit === true}
                                                        placeholder="DD/MM/YYYY"
                                                    />
                                                )}
                                            />
                                        </div>
                                    ))}
                                </div>
                                {errors.dates && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                        {errors.dates?.map((err) => err?.value?.message).filter(Boolean).join(", ")}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Section 3: Task Description */}
                    <div className="hrms-card hrms-form-section" style={{ padding: '22px 24px', borderRadius: '14px' }}>
                        <div className="mb-3 pb-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                            <h6 className="mb-0" style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                                3. Task Description
                            </h6>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                Provide requirements, acceptance criteria, or reference links
                            </div>
                        </div>

                        <div>
                            <label htmlFor="task_description" className="form-label">
                                Description <span style={{ color: '#DC2626' }}>*</span>
                            </label>
                            <Controller
                                name={AstroInputTypesEnum.DESCRIPTION}
                                control={control}
                                rules={{ required: "Enter task description" }}
                                render={({ field }) => (
                                    <ReactQuill
                                        {...field}
                                        theme="snow"
                                        placeholder="Write clear task requirements..."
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
                                onClick={() => { navigation(PATHS?.LIST_ASSIGN_TASK) }}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn btn-primary"
                                style={{ height: '40px', minWidth: '136px', borderRadius: '10px', fontSize: '13px', fontWeight: 600 }}
                            >
                                {AssignTaskData ? 'Update Task' : 'Assign Task'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    )
}
