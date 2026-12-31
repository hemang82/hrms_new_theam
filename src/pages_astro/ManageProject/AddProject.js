import React, { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import { addAttendance, addProject, editProject } from '../../utils/api.services';
import BackLink from '../../components/ui/BackLink';
import SubNavbar from '../../layout/SubNavbar';
import Constatnt, { AwsFolder, Codes } from '../../config/constant';
import { formatDate, formatDateDyjs, formatDateIncommingDyjs, getBreakMinutes, getWorkingHours, selectOption, selectOptionCustomer, textInputValidation, } from '../../config/commonFunction';
import { AstroInputTypesEnum, DateFormat, EMPLOYEE_STATUS, InputRegex, PROJECT_PRIORITY, TimeFormat } from '../../config/commonVariable';
import { useDispatch, useSelector } from 'react-redux';
import { getCustomerListThunk, getProjectListThunk, setLoader } from '../../Store/slices/MasterSlice';
import Spinner from '../../component/Spinner';
import { DatePicker, Select, Space } from 'antd';
import dayjs from 'dayjs';
import { PATHS } from '../../Router/PATHS';
import ReactQuill from 'react-quill-new';
import "react-quill-new/dist/quill.snow.css";

export default function AddProject() {
    const navigation = useNavigate();
    const dispatch = useDispatch();

    const location = useLocation();
    var ProjectData = location?.state;

    const { customerList: { data: customerList }, } = useSelector((state) => state.masterslice);

    const [is_loding, setIs_loading] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState(null);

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
        const request = {
            emp_leave_company: EMPLOYEE_STATUS[0]?.key
        };
        if (customerList?.length === 0) {
            dispatch(getCustomerListThunk(request));
        }
    }, [])

    useEffect(() => {
        if (ProjectData && customerList?.length > 0) {
            dispatch(setLoader(true))
            const teamArray = ProjectData?.team ? ProjectData?.team?.split(",").map(Number) : [];
            const selectedEmployees = customerList?.filter(emp => teamArray?.includes(emp?.id)) || [];
            setValue(AstroInputTypesEnum.EMPLOYEE, teamArray || []);
            setValue(AstroInputTypesEnum.NAME, ProjectData?.name || null);
            setValue(AstroInputTypesEnum.DESCRIPTION, ProjectData?.description || null);
            setValue(AstroInputTypesEnum.PRIORITY, ProjectData?.priority || null);
            // setValue(AstroInputTypesEnum.DATE, ProjectData?.deadline ? dayjs(ProjectData?.deadline, 'YYYY-MM-DD') : null);
            console.log('ProjectDataProjectData', ProjectData);

            const formattedDates = Array.isArray(ProjectData?.deadline)
                ? ProjectData.deadline.map(date => ({
                    value: dayjs(date, "YYYY-MM-DD").format(DateFormat?.DATE_FORMAT), // convert to display format
                    isEdit: true // existing deadlines
                }))
                : [];
            // If empty, fallback to default empty field
            const datesForForm = formattedDates.length > 0
                ? formattedDates
                : [{ value: "", isEdit: false }];
            setValue("dates", datesForForm);
            dispatch(setLoader(false))
        }
    }, [ProjectData, customerList]);

    const onSubmitData = async (data) => {
        try {

            dispatch(setLoader(true))

            const newDateValue = data.dates.find(item => item.isEdit === false)?.value ?? "";

            let request = {
                name: data[AstroInputTypesEnum.NAME],
                description: data[AstroInputTypesEnum.DESCRIPTION],
                deadline: newDateValue ? [formatDateIncommingDyjs(newDateValue, DateFormat?.DATE_FORMAT, DateFormat?.DATE_DASH_TIME_FORMAT)] : [],
                team: data[AstroInputTypesEnum.EMPLOYEE]?.length == 1 ? data[AstroInputTypesEnum.EMPLOYEE][0]?.toString() : data[AstroInputTypesEnum.EMPLOYEE],
                priority: data[AstroInputTypesEnum.PRIORITY]
            };

            console.log('requestrequestrequest', request, 'data', newDateValue);

            if (ProjectData) {
                request.project_id = ProjectData?.id?.toString();
                editProject(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message)
                        dispatch(getProjectListThunk({}));
                        navigation(PATHS?.LIST_PROJECT)
                    } else {
                        TOAST_ERROR(response.message)
                    }
                })
            } else {
                addProject(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message)
                        navigation(PATHS?.LIST_PROJECT)
                        dispatch(getProjectListThunk({}));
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
                <BackLink to={PATHS.LIST_PROJECT} label="Back to Projects" />
                <SubNavbar title={ProjectData ? 'Edit Project' : 'Add Project'} header={'Project List'} subHeaderOnlyView={ProjectData ? 'Edit Project' : 'Add Project'} />
                <form onSubmit={handleSubmit(onSubmitData)} noValidate>
                    {/* Section 1: Project Info */}
                    <div className="hrms-card hrms-form-section mb-3" style={{ padding: '22px 24px', borderRadius: '14px' }}>
                        <div className="mb-3 pb-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                            <h6 className="mb-0" style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                                1. Project Information
                            </h6>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                Enter the project name and assign team members
                            </div>
                        </div>

                        <div className="row g-3">
                            <div className="col-12 col-md-5">
                                <label htmlFor="project_name" className="form-label">
                                    Project Name <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    id="project_name"
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g. HRMS Admin Redesign"
                                    autoComplete="nope"
                                    {...register(AstroInputTypesEnum.NAME, textInputValidation(AstroInputTypesEnum.NAME, 'Enter project name'))}
                                />
                                {errors[AstroInputTypesEnum.NAME]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>
                                        {errors[AstroInputTypesEnum.NAME]?.message}
                                    </div>
                                )}
                            </div>

                            <div className="col-12 col-md-7">
                                <label htmlFor="project_employees" className="form-label">
                                    Select Employee <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <Controller
                                    name={AstroInputTypesEnum.EMPLOYEE}
                                    control={control}
                                    rules={{ required: "Select at least one employee" }}
                                    render={({ field }) => (
                                        <Select
                                            id="project_employees"
                                            mode="multiple"
                                            style={{ width: "100%" }}
                                            placeholder="Select team members"
                                            value={field.value || []}
                                            onChange={(selectedIds) => {
                                                field.onChange(selectedIds);
                                                setValue(AstroInputTypesEnum.EMPLOYEE, selectedIds);
                                            }}
                                            options={customerList?.map((c) => ({
                                                label: c.name,
                                                value: c.id,
                                            })) || []}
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
                                    <label htmlFor="project_priority" className="form-label mb-0">
                                        Priority <span style={{ color: '#DC2626' }}>*</span>
                                    </label>
                                </div>
                                <Controller
                                    name={AstroInputTypesEnum.PRIORITY}
                                    control={control}
                                    rules={{ required: "Select priority" }}
                                    render={({ field }) => (
                                        <Select
                                            id="project_priority"
                                            style={{ width: "100%" }}
                                            placeholder="Select priority"
                                            value={field.value || undefined}
                                            onChange={(selectedId) => {
                                                field.onChange(selectedId);
                                                setValue(AstroInputTypesEnum.PRIORITY, selectedId);
                                            }}
                                            options={
                                                PROJECT_PRIORITY?.map((c) => ({
                                                    label: c.value,
                                                    value: c.key,
                                                })) || []
                                            }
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
                                        Deadline Dates <span style={{ color: '#DC2626' }}>*</span>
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

                    {/* Section 2: Project Description */}
                    <div className="hrms-card hrms-form-section" style={{ padding: '22px 24px', borderRadius: '14px' }}>
                        <div className="mb-3 pb-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                            <h6 className="mb-0" style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                                2. Project Description
                            </h6>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                Document project scope, deliverables, and key milestones
                            </div>
                        </div>

                        <div>
                            <label htmlFor="project_description" className="form-label">
                                Description <span style={{ color: '#DC2626' }}>*</span>
                            </label>
                            <Controller
                                name={AstroInputTypesEnum.DESCRIPTION}
                                control={control}
                                rules={{ required: "Enter project description" }}
                                render={({ field }) => (
                                    <ReactQuill
                                        {...field}
                                        theme="snow"
                                        placeholder="Write project scope and details..."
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
                                onClick={() => { navigation(PATHS?.LIST_PROJECT) }}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn btn-primary"
                                style={{ height: '40px', minWidth: '136px', borderRadius: '10px', fontSize: '13px', fontWeight: 600 }}
                            >
                                {ProjectData ? 'Update Project' : 'Create Project'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    )
}
