import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import ThemeSelect from '../../components/ui/ThemeSelect';
import BackLink from '../../components/ui/BackLink';
import { DatePicker } from 'antd';
import dayjs from 'dayjs';
import { useDispatch, useSelector } from 'react-redux';
import { Language, TOAST_ERROR, TOAST_SUCCESS, allowLettersAndSpaces } from '../../config/common';
import { AddUser, CustomerDetails, departnmentList, EditUser, DeleteEmpSalaryHistory } from '../../utils/api.services';
import { Codes, ModelName } from '../../config/constant';
import { formatDateDyjs, formatDate, handelInputText, textInputValidation, textValidation, openModel, closeModel } from '../../config/commonFunction';
import { AstroInputTypesEnum, DateFormat, InputRegex, InputTypesEnum } from '../../config/commonVariable';
import { getCustomerListThunk, setLoader } from '../../Store/slices/MasterSlice';
import { PATHS } from '../../Router/PATHS';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';

export default function AddCustomer() {
    const navigation = useNavigate();
    const dispatch = useDispatch();
    const location = useLocation();
    const userData = location?.state;

    const [selectedBirthDate, setSelectedBirthDate] = useState(dayjs());
    const [selectedJoiningDate, setSelectedJoiningDate] = useState(dayjs());
    const [selectedIncrementDate, setSelectedIncrementDate] = useState(null);
    const [departnmentlistArray, setDepartnmentlistArray] = useState([]);

    // Salary Increment History states
    const [userDetails, setUserDetails] = useState({});
    const { customModel } = useSelector((state) => state.masterslice);
    const [selectedHistoryId, setSelectedHistoryId] = useState(null);
    const [editSalary, setEditSalary] = useState('');
    const [editDate, setEditDate] = useState(null);
    const [formErrors, setFormErrors] = useState({});
    const [isAddMode, setIsAddMode] = useState(false);

    const {
        register,
        control,
        handleSubmit,
        setValue,
        clearErrors,
        trigger,
        formState: { errors },
    } = useForm({
        defaultValues: {
            [AstroInputTypesEnum.IS_INTERN]: '0',
            is_panel_attendance: false,
        },
    });

    useEffect(() => {
        departnmentList().then((response) => {
            if (response?.code == Codes.SUCCESS) {
                setDepartnmentlistArray(response?.data);
            }
        });
    }, [userData]);

    useEffect(() => {
        if (userData) {
            dispatch(setLoader(true));
            CustomerDetails({ employee_id: userData?.id.toString() }).then((response) => {
                if (response?.code == Codes.SUCCESS) {
                    const responseDetails = response?.data;
                    setUserDetails(responseDetails);
                    setValue(AstroInputTypesEnum?.NAME, responseDetails?.name);
                    setValue(AstroInputTypesEnum?.EMAIL, responseDetails?.email);
                    setValue(AstroInputTypesEnum?.MOBILE, responseDetails?.phone_number);
                    setValue(AstroInputTypesEnum?.CURRENT_ADDRESH, responseDetails?.location);
                    setValue(AstroInputTypesEnum?.GENDER, responseDetails?.gender || 'M');
                    setSelectedBirthDate(responseDetails?.birth_date ? dayjs(responseDetails.birth_date) : null);
                    setValue(AstroInputTypesEnum?.PASSWORD, responseDetails?.password);
                    setValue(AstroInputTypesEnum?.MONTHLY_SALARY, responseDetails?.salary_monthly);
                    setValue(AstroInputTypesEnum?.SENIOR_NAME, responseDetails?.senior_name);
                    setValue(AstroInputTypesEnum?.DESIGNATION, responseDetails?.designation);
                    setSelectedJoiningDate(responseDetails?.joining_date ? dayjs(responseDetails.joining_date) : null);
                    setSelectedIncrementDate(responseDetails?.increment_date ? dayjs(responseDetails.increment_date) : null);
                    setValue(
                        AstroInputTypesEnum?.IS_INTERN,
                        responseDetails?.is_intern !== undefined && responseDetails?.is_intern !== null
                            ? responseDetails.is_intern.toString()
                            : '0'
                    );
                    setValue('is_panel_attendance', responseDetails?.is_panel_attendance == 1);
                    setValue('tax', responseDetails?.professional_tax ?? '');
                    setValue('tds', responseDetails?.tds ?? '');
                    dispatch(setLoader(false));
                }
            });
        }
    }, [userData, setValue, dispatch]);

    useEffect(() => {
        if (userData && departnmentlistArray?.length > 0) {
            setValue(AstroInputTypesEnum?.DEPARTMENT, userData?.department?.toString());
        }
    }, [departnmentlistArray, userData, setValue]);

    const handleAddClick = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        setIsAddMode(true);
        setSelectedHistoryId(null);
        setEditSalary('');
        setEditDate(dayjs());
        setFormErrors({});
        openModel(dispatch, ModelName.EDIT_SALARY_MODEL);
    };

    const handleEditClick = (e, history) => {
        e.preventDefault();
        e.stopPropagation();
        setIsAddMode(false);
        setSelectedHistoryId(history);
        setEditSalary(history?.new_salary || '');
        setEditDate(history?.increment_date && dayjs(history.increment_date).isValid() ? dayjs(history.increment_date) : null);
        setFormErrors({});
        openModel(dispatch, ModelName.EDIT_SALARY_MODEL);
    };

    const handleEditSubmit = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        const errs = {};
        if (!editSalary || editSalary.toString().trim() === '') {
            errs.salary = 'Please enter Monthly Salary';
        }
        if (!editDate) {
            errs.date = 'Please select Increment Date';
        }

        if (Object.keys(errs).length > 0) {
            setFormErrors(errs);
            return;
        }

        setFormErrors({});
        dispatch(setLoader(true));
        const editRequest = {
            employee_id: userData?.id?.toString(),
            salary_monthly: editSalary?.toString(),
            increment_date: editDate ? formatDateDyjs(editDate, 'YYYY-MM-DD') : '',
            action: 'admin',
        };
        EditUser(editRequest)
            .then((res) => {
                if (res?.code == Codes.SUCCESS) {
                    setValue(AstroInputTypesEnum?.MONTHLY_SALARY, editSalary);
                    CustomerDetails({ employee_id: userData?.id.toString() }).then((response) => {
                        if (response?.code == Codes.SUCCESS) {
                            setUserDetails(response?.data);
                        }
                        dispatch(setLoader(false));
                    });
                } else {
                    dispatch(setLoader(false));
                }
                closeModel(dispatch);
            })
            .catch(() => {
                dispatch(setLoader(false));
                closeModel(dispatch);
            });
    };

    const handleDeleteClick = (e, history) => {
        e.preventDefault();
        e.stopPropagation();
        setSelectedHistoryId(history);
        openModel(dispatch, ModelName.DELETE_MODEL);
    };

    const handleConfirmDelete = (is_true) => {
        if (!is_true) {
            closeModel(dispatch);
            return;
        }
        dispatch(setLoader(true));
        DeleteEmpSalaryHistory({ salary_history_id: selectedHistoryId?.id })
            .then((res) => {
                if (res?.code == Codes.SUCCESS) {
                    CustomerDetails({ employee_id: userData?.id.toString() }).then((response) => {
                        if (response?.code == Codes.SUCCESS) {
                            setUserDetails(response?.data);
                        }
                        dispatch(setLoader(false));
                    });
                } else {
                    dispatch(setLoader(false));
                }
                closeModel(dispatch);
            })
            .catch(() => {
                dispatch(setLoader(false));
                closeModel(dispatch);
            });
    };

    const onSubmitData = async (data) => {
        try {
            dispatch(setLoader(true));
            const request = {
                name: data[AstroInputTypesEnum.NAME],
                email: data[AstroInputTypesEnum.EMAIL],
                phone_number: data[AstroInputTypesEnum.MOBILE],
                location: data[AstroInputTypesEnum.CURRENT_ADDRESH],
                birth_date: formatDateDyjs(selectedBirthDate, DateFormat?.DATE_DASH_TIME_FORMAT),
                gender: data[AstroInputTypesEnum.GENDER],
                password: data[AstroInputTypesEnum.PASSWORD],
                salary_monthly: data[AstroInputTypesEnum.MONTHLY_SALARY],
                designation: data[AstroInputTypesEnum.DESIGNATION],
                senior_name: data[AstroInputTypesEnum.SENIOR_NAME],
                department: data[AstroInputTypesEnum.DEPARTMENT],
                joining_date: formatDateDyjs(selectedJoiningDate, DateFormat?.DATE_DASH_TIME_FORMAT),
                is_intern: data[AstroInputTypesEnum.IS_INTERN],
                profile_photo: 'test.jpg',
                is_panel_attendance: data.is_panel_attendance ? '1' : '0',
                tax: data.tax !== '' && data.tax !== undefined && data.tax !== null ? Number(data.tax) : 0,
                tds: data.tds !== '' && data.tds !== undefined && data.tds !== null ? Number(data.tds) : 0,
            };
            if (userData) {
                request.employee_id = userData?.id?.toString();
                request.action = 'admin';
                EditUser(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message);
                        navigation(PATHS?.EMPLOYEE_LIST);
                        dispatch(setLoader(false));
                        dispatch(getCustomerListThunk(request));
                    } else {
                        TOAST_ERROR(response.message);
                        dispatch(setLoader(false));
                    }
                });
            } else {
                AddUser(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message);
                        navigation(PATHS?.EMPLOYEE_LIST);
                        dispatch(setLoader(false));
                        dispatch(getCustomerListThunk({ emp_leave_company: '0' }));
                    } else {
                        TOAST_ERROR(response.message);
                        dispatch(setLoader(false));
                    }
                });
            }
        } catch (error) {
            TOAST_ERROR('Somthing went wrong');
        }
    };

    const handleInputChange = async (key, value) => {
        let filteredValue = value;
        if (key === AstroInputTypesEnum.PANCARD) {
            filteredValue = value.replace(InputRegex.ONCHANGE_PANNUMBER_REGEX, '');
        } else if (key === AstroInputTypesEnum.ADHARCARD) {
            filteredValue = value.replace(InputRegex.ONCHANGE_AADHAR_REGEX, '');
        } else if (key === AstroInputTypesEnum.MOBILE || key === AstroInputTypesEnum.MONTHLY_SALARY) {
            filteredValue = value.replace(InputRegex.ONCHANGE_MOBILE_REGEX, '');
        }
        setValue(key, filteredValue);
        clearErrors(key);
        await trigger(key);
    };

    return (
        <>
            <div className="container-fluid mw-100" style={{ fontFamily: 'var(--font-sans), "Manrope", sans-serif' }}>
                <BackLink to="/user_list" label="Back to Employees" />
                <form onSubmit={handleSubmit(onSubmitData)} noValidate>
                    {/* Card 1: 1. Personal Information (Exact Figma 07) */}
                    <div className="hrms-card mb-3" style={{ padding: '24px' }}>
                        <div className="mb-3 pb-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                            <h3 className="mb-0" style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                                1. Personal Information
                            </h3>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                Employee name, contact details, date of birth, and gender
                            </div>
                        </div>
                        <div className="row g-3">
                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Full Name <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g. Vivek Prajapati"
                                    onKeyPress={allowLettersAndSpaces}
                                    autoComplete="nope"
                                    {...register(AstroInputTypesEnum.NAME, textInputValidation(AstroInputTypesEnum.NAME, Language('Enter full name')))}
                                />
                                {errors[AstroInputTypesEnum.NAME]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.NAME]?.message}</div>
                                )}
                            </div>

                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Email Address <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g. vivek@tracewave.com"
                                    autoComplete="nope"
                                    {...register(AstroInputTypesEnum.EMAIL, textValidation(AstroInputTypesEnum.EMAIL, Language('Enter email address')))}
                                    onChange={(e) => handleInputChange(AstroInputTypesEnum.EMAIL, e.target.value)}
                                />
                                {errors[AstroInputTypesEnum.EMAIL]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.EMAIL]?.message}</div>
                                )}
                            </div>

                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Mobile Number <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g. +91 98765 43210"
                                    autoComplete="nope"
                                    maxLength={10}
                                    {...register(AstroInputTypesEnum.MOBILE, textInputValidation(AstroInputTypesEnum.MOBILE, Language('Enter mobile number')))}
                                    onChange={(e) => handleInputChange(AstroInputTypesEnum.MOBILE, e.target.value)}
                                />
                                {errors[AstroInputTypesEnum.MOBILE]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.MOBILE]?.message}</div>
                                )}
                            </div>

                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Date of Birth <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <DatePicker
                                    className="form-control custom-datepicker w-100"
                                    format={DateFormat?.DATE_FORMAT}
                                    value={selectedBirthDate}
                                    onChange={(date) => setSelectedBirthDate(date)}
                                    allowClear={false}
                                    picker="date"
                                    placeholder="Select date"
                                />
                            </div>

                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Gender <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <Controller
                                    name={AstroInputTypesEnum.GENDER}
                                    control={control}
                                    rules={{ required: 'Please Enter Gender' }}
                                    render={({ field }) => (
                                        <ThemeSelect
                                            name={field.name}
                                            value={field.value ?? ''}
                                            onChange={field.onChange}
                                            onBlur={field.onBlur}
                                            placeholder="Select Gender"
                                            isInvalid={Boolean(errors[AstroInputTypesEnum.GENDER])}
                                        >
                                            <option value="">Select Gender</option>
                                            <option value="M">Male</option>
                                            <option value="F">Female</option>
                                        </ThemeSelect>
                                    )}
                                />
                                {errors[AstroInputTypesEnum.GENDER]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.GENDER]?.message}</div>
                                )}
                            </div>

                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Password <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    id="inputPassword"
                                    placeholder="Minimum 8 characters"
                                    onChange={handelInputText}
                                    {...register(AstroInputTypesEnum.PASSWORD, textValidation(InputTypesEnum.PASSWORD))}
                                />
                                {errors[AstroInputTypesEnum.PASSWORD]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.PASSWORD]?.message}</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Card 2: 2. Role & Employment Details (Exact Figma 07) */}
                    <div className="hrms-card mb-3" style={{ padding: '24px' }}>
                        <div className="mb-3 pb-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                            <h3 className="mb-0" style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                                2. Role &amp; Employment Details
                            </h3>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                Department, designation, joining date, and reporting senior
                            </div>
                        </div>
                        <div className="row g-3">
                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Department <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <Controller
                                    name={AstroInputTypesEnum.DEPARTMENT}
                                    control={control}
                                    rules={{ required: 'Select department' }}
                                    render={({ field }) => (
                                        <ThemeSelect
                                            name={field.name}
                                            value={field.value ?? ''}
                                            onChange={field.onChange}
                                            onBlur={field.onBlur}
                                            placeholder="Select department"
                                            isInvalid={Boolean(errors[AstroInputTypesEnum.DEPARTMENT])}
                                        >
                                            <option value="">Select department</option>
                                            {departnmentlistArray?.map((dept, index) => (
                                                <option key={index} value={dept?.id}>
                                                    {dept?.dept_name}
                                                </option>
                                            ))}
                                        </ThemeSelect>
                                    )}
                                />
                                {errors[AstroInputTypesEnum.DEPARTMENT]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.DEPARTMENT]?.message}</div>
                                )}
                            </div>

                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Designation <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g. Senior Frontend Developer"
                                    autoComplete="nope"
                                    {...register(AstroInputTypesEnum.DESIGNATION, textInputValidation(AstroInputTypesEnum.DESIGNATION, Language('Enter Designation')))}
                                />
                                {errors[AstroInputTypesEnum.DESIGNATION]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.DESIGNATION]?.message}</div>
                                )}
                            </div>

                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Reporting Manager <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g. Hemang Patel"
                                    autoComplete="nope"
                                    {...register(AstroInputTypesEnum.SENIOR_NAME, textInputValidation(AstroInputTypesEnum.SENIOR_NAME, Language('Enter senior name')))}
                                />
                                {errors[AstroInputTypesEnum.SENIOR_NAME]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.SENIOR_NAME]?.message}</div>
                                )}
                            </div>

                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Joining Date <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <DatePicker
                                    className="form-control custom-datepicker w-100"
                                    format={DateFormat?.DATE_FORMAT}
                                    value={selectedJoiningDate}
                                    onChange={(date) => setSelectedJoiningDate(date)}
                                    allowClear={false}
                                    picker="date"
                                    placeholder="Select date"
                                />
                            </div>

                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Employee Type <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <Controller
                                    name={AstroInputTypesEnum.IS_INTERN}
                                    control={control}
                                    rules={{ required: 'Please Select Employee Type' }}
                                    render={({ field }) => (
                                        <ThemeSelect
                                            name={field.name}
                                            value={field.value ?? ''}
                                            onChange={field.onChange}
                                            onBlur={field.onBlur}
                                            placeholder="Select Employee Type"
                                            isInvalid={Boolean(errors[AstroInputTypesEnum.IS_INTERN])}
                                        >
                                            <option value="">Select Employee Type</option>
                                            <option value="0">Permanent</option>
                                            <option value="1">Intern</option>
                                        </ThemeSelect>
                                    )}
                                />
                                {errors[AstroInputTypesEnum.IS_INTERN]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.IS_INTERN]?.message}</div>
                                )}
                            </div>

                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Current Address <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Enter full residential address"
                                    autoComplete="off"
                                    {...register(
                                        AstroInputTypesEnum.CURRENT_ADDRESH,
                                        textInputValidation(AstroInputTypesEnum.CURRENT_ADDRESH, Language('Enter address'))
                                    )}
                                />
                                {errors[AstroInputTypesEnum.CURRENT_ADDRESH]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.CURRENT_ADDRESH]?.message}</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Card 3: 3. Compensation, Tax & TDS (Exact Figma 07 Teal-Highlighted Card) */}
                    <div
                        className="hrms-card mb-3"
                        style={{
                            padding: '24px',
                            border: '1.5px solid #1F7494',
                        }}
                    >
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2" style={{ borderBottom: '1px solid #EEF2F6' }}>
                            <div>
                                <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#0F172A', margin: 0 }}>
                                    3. Compensation, Tax &amp; TDS
                                </h3>
                                <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                    Base monthly salary along with default Tax &amp; TDS deductions
                                </div>
                            </div>
                            <span
                                style={{
                                    padding: '5px 12px',
                                    borderRadius: '999px',
                                    backgroundColor: '#EAF4F8',
                                    color: '#1F7494',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                }}
                            >
                                Default Monthly Deductions
                            </span>
                        </div>
                        <div className="row g-3">
                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Monthly Salary (₹) <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g. 45000"
                                    autoComplete="nope"
                                    maxLength={10}
                                    {...register(AstroInputTypesEnum.MONTHLY_SALARY, textInputValidation(AstroInputTypesEnum.MONTHLY_SALARY, Language('Enter Monthly Salary')))}
                                    onChange={(e) => handleInputChange(AstroInputTypesEnum.MONTHLY_SALARY, e.target.value)}
                                />
                                <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B', marginTop: '6px' }}>
                                    Base gross monthly salary before deductions
                                </div>
                                {errors[AstroInputTypesEnum.MONTHLY_SALARY]?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors[AstroInputTypesEnum.MONTHLY_SALARY]?.message}</div>
                                )}
                            </div>

                            <div className="col-12 col-md-4">
                                <label htmlFor="tax" className="form-label">
                                    Tax <span style={{ color: '#64748B', fontWeight: 500 }}>(Optional)</span>
                                </label>
                                <input
                                    id="tax"
                                    type="number"
                                    min="0"
                                    className="form-control"
                                    placeholder="e.g. 200"
                                    autoComplete="nope"
                                    {...register('tax', { min: { value: 0, message: 'Tax cannot be negative' } })}
                                />
                                <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B', marginTop: '6px' }}>
                                    Leave blank or 0 if not applicable
                                </div>
                                {errors.tax?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors.tax?.message}</div>
                                )}
                            </div>

                            <div className="col-12 col-md-4">
                                <label htmlFor="tds" className="form-label">
                                    TDS <span style={{ color: '#64748B', fontWeight: 500 }}>(Optional)</span>
                                </label>
                                <input
                                    id="tds"
                                    type="number"
                                    min="0"
                                    className="form-control"
                                    placeholder="e.g. 1500"
                                    autoComplete="nope"
                                    {...register('tds', { min: { value: 0, message: 'TDS cannot be negative' } })}
                                />
                                <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748B', marginTop: '6px' }}>
                                    Pre-filled automatically when editing
                                </div>
                                {errors.tds?.message && (
                                    <div className="errorc mt-1" style={{ fontSize: '12px' }}>{errors.tds?.message}</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Bottom Action Strip (Exact Figma 07) */}
                    <div
                        className="hrms-card d-flex flex-wrap align-items-center justify-content-between gap-3"
                        style={{ padding: '16px 24px' }}
                    >
                        <div className="d-flex align-items-center" style={{ gap: '12px' }}>
                            <style>
                                {`
                                    #panelAttendanceSwitch:checked {
                                        background-color: #1F7494 !important;
                                        border-color: #1F7494 !important;
                                    }
                                    #panelAttendanceSwitch:focus {
                                        box-shadow: 0 0 0 3px rgba(31, 116, 148, 0.16) !important;
                                    }
                                `}
                            </style>
                            <div className="form-check form-switch mb-0">
                                <input
                                    className="form-check-input"
                                    type="checkbox"
                                    role="switch"
                                    id="panelAttendanceSwitch"
                                    style={{ width: '42px', height: '22px', cursor: 'pointer', marginTop: 0 }}
                                    {...register('is_panel_attendance')}
                                />
                            </div>
                            <label htmlFor="panelAttendanceSwitch" style={{ fontSize: '13.5px', fontWeight: 600, color: '#0F172A', cursor: 'pointer', margin: 0 }}>
                                Enable Panel Attendance Check-in / Check-out
                            </label>
                        </div>

                        <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                            <button
                                type="button"
                                className="btn btn-light"
                                style={{ height: '42px', minWidth: '100px' }}
                                onClick={() => navigation(PATHS?.EMPLOYEE_LIST)}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn btn-primary"
                                style={{ height: '42px', minWidth: '140px' }}
                            >
                                {userData ? 'Update Employee' : 'Save Employee'}
                            </button>
                        </div>
                    </div>
                </form>

                {/* Salary Increment History Card (Only in Edit mode) */}
                {userData && (
                    <div className="hrms-card mt-3" style={{ overflow: 'hidden' }}>
                        <div
                            className="d-flex flex-wrap align-items-center justify-content-between gap-2"
                            style={{ padding: '18px 24px', borderBottom: '1px solid #EEF2F6' }}
                        >
                            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#0F172A', margin: 0 }}>
                                Salary Increment History
                            </h3>
                            <button
                                type="button"
                                className="btn d-inline-flex align-items-center"
                                onClick={handleAddClick}
                                style={{
                                    height: '38px',
                                    padding: '0 16px',
                                    borderRadius: '10px',
                                    backgroundColor: '#EAF4F8',
                                    color: '#1F7494',
                                    border: 'none',
                                    fontSize: '13px',
                                    fontWeight: 600,
                                    gap: '6px',
                                }}
                            >
                                <i className="ti ti-plus" /> Record Increment
                            </button>
                        </div>

                        <div className="table-responsive">
                            <table className="table mb-0 align-middle">
                                <thead>
                                    <tr>
                                        <th style={{ padding: '12px 24px' }}>Effective Date</th>
                                        <th style={{ padding: '12px 16px' }}>Old Salary</th>
                                        <th style={{ padding: '12px 16px' }}>Increment</th>
                                        <th style={{ padding: '12px 16px' }}>New Salary</th>
                                        <th style={{ padding: '12px 16px' }}>Percentage</th>
                                        <th style={{ padding: '12px 24px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {userDetails?.salary_history?.length > 0 ? (
                                        userDetails.salary_history.map((history, index) => {
                                            const oldVal = Number(history?.old_salary || 0);
                                            const incVal = Number(history?.increment_amount || 0);
                                            const pct = oldVal > 0 ? ((incVal / oldVal) * 100).toFixed(1) : null;
                                            return (
                                                <tr key={index}>
                                                    <td style={{ padding: '13px 24px', fontWeight: 600, color: '#0F172A' }}>
                                                        {formatDate(history?.increment_date, DateFormat?.DATE_FORMAT) || 'N/A'}
                                                    </td>
                                                    <td style={{ padding: '13px 16px' }}>₹ {history?.old_salary || '0'}</td>
                                                    <td style={{ padding: '13px 16px' }}>
                                                        <span style={{ fontWeight: 600, color: incVal > 0 ? '#059669' : incVal < 0 ? '#DC2626' : '#334155' }}>
                                                            {incVal > 0 ? '+' : ''}₹ {history?.increment_amount || '0'}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '13px 16px', fontWeight: 600, color: '#0F172A' }}>
                                                        ₹ {history?.new_salary || '0'}
                                                    </td>
                                                    <td style={{ padding: '13px 16px' }}>
                                                        {pct !== null ? (
                                                            <span
                                                                className={`badge status_font ${incVal >= 0 ? 'status-success' : 'status-danger'}`}
                                                            >
                                                                {incVal > 0 ? '+' : ''}{pct}%
                                                            </span>
                                                        ) : (
                                                            '-'
                                                        )}
                                                    </td>
                                                    <td style={{ padding: '13px 24px' }}>
                                                        <div className="action-btn">
                                                            <a className="cursor_pointer" onClick={(e) => handleEditClick(e, history)} title="Edit">
                                                                <i className="ti ti-edit" />
                                                            </a>
                                                            <a className="delete cursor_pointer" onClick={(e) => handleDeleteClick(e, history)} title="Delete">
                                                                <i className="ti ti-trash" />
                                                            </a>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    ) : (
                                        <tr>
                                            <td colSpan="6" className="p-4 text-center text-muted">
                                                No Salary Increment History Found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Delete Modal */}
            {customModel?.isOpen && customModel?.modalType === ModelName.DELETE_MODEL && (
                <Model>
                    <DeleteComponent onConfirm={handleConfirmDelete} />
                </Model>
            )}

            {/* Add / Edit Salary Modal */}
            {customModel?.isOpen && customModel?.modalType === ModelName.EDIT_SALARY_MODEL && (
                <Model title={isAddMode ? 'Add Salary Increment' : 'Edit Salary History'}>
                    <div className="p-2">
                        <div className="text-start">
                            <div className="mb-3">
                                <label className="form-label">
                                    Monthly Salary <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <input
                                    type="number"
                                    className="form-control"
                                    placeholder="Enter Monthly Salary"
                                    value={editSalary}
                                    onChange={(e) => {
                                        setEditSalary(e.target.value);
                                        setFormErrors({ ...formErrors, salary: null });
                                    }}
                                />
                                {formErrors.salary && <div className="text-danger mt-1" style={{ fontSize: '12px' }}>{formErrors.salary}</div>}
                            </div>
                            <div className="mb-3">
                                <label className="form-label">
                                    Increment Date <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <DatePicker
                                    className="form-control w-100"
                                    format={DateFormat?.DATE_FORMAT || 'DD/MM/YYYY'}
                                    value={editDate}
                                    onChange={(date) => {
                                        setEditDate(date);
                                        setFormErrors({ ...formErrors, date: null });
                                    }}
                                    allowClear={false}
                                />
                                {formErrors.date && <div className="text-danger mt-1" style={{ fontSize: '12px' }}>{formErrors.date}</div>}
                            </div>
                        </div>
                        <div className="d-flex justify-content-end gap-2 mt-4">
                            <button type="button" className="btn btn-light" style={{ height: '42px', padding: '0 20px' }} onClick={() => closeModel(dispatch)}>
                                Cancel
                            </button>
                            <button type="button" className="btn btn-primary" style={{ height: '42px', padding: '0 22px' }} onClick={handleEditSubmit}>
                                {isAddMode ? 'Add Increment' : 'Save Changes'}
                            </button>
                        </div>
                    </div>
                </Model>
            )}
        </>
    );
}
