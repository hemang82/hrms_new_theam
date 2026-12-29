import React, { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form';
import { Language, TOAST_ERROR, TOAST_SUCCESS, allowLettersAndSpaces } from '../../config/common';
import { AddUser, CustomerDetails, departnmentList, EditUser, DeleteEmpSalaryHistory } from '../../utils/api.services';
import SubNavbar from '../../layout/SubNavbar';
import { Codes, ModelName } from '../../config/constant';
import { formatDateDyjs, formatDate, handelInputText, textInputValidation, textValidation, openModel, closeModel } from '../../config/commonFunction';
import { AstroInputTypesEnum, DateFormat, InputRegex, InputTypesEnum } from '../../config/commonVariable';
import { useDispatch, useSelector } from 'react-redux';
import { getCustomerListThunk, setLoader } from '../../Store/slices/MasterSlice';
import { DatePicker } from 'antd';
import dayjs from 'dayjs';
import { PATHS } from '../../Router/PATHS';
import Model from '../../component/Model';
import { DeleteComponent } from '../CommonPages/CommonComponent';

export default function AddCustomer() {
    const navigation = useNavigate();
    const dispatch = useDispatch();
    const location = useLocation();
    var userData = location?.state;

    const [selectedBirthDate, setSelectedBirthDate] = useState(dayjs()); // Default to today
    const [selectedJoiningDate, setSelectedJoiningDate] = useState(dayjs()); // Default to today
    const [selectedIncrementDate, setSelectedIncrementDate] = useState(null); // Increment date
    const [incrementDateError, setIncrementDateError] = useState(false);
    const [departnmentlistArray, setDepartnmentlistArray] = useState([]);
    
    // States for Salary Increment History table
    const [userDetails, setUserDetails] = useState({});
    const { customModel } = useSelector((state) => state.masterslice);
    const [selectedHistoryId, setSelectedHistoryId] = useState(null);
    const [editSalary, setEditSalary] = useState("");
    const [editDate, setEditDate] = useState(null);
    const [formErrors, setFormErrors] = useState({});
    const [isAddMode, setIsAddMode] = useState(false);

    const {
        register,
        handleSubmit,
        setValue,
        clearErrors,
        trigger,
        formState: { errors },
    } = useForm({
        defaultValues: {
            [AstroInputTypesEnum.IS_INTERN]: '0',
            is_panel_attendance: false
        }
    });

    useEffect(() => {
        departnmentList().then((response) => {
            if (response?.code == Codes.SUCCESS) {
                setDepartnmentlistArray(response?.data)
            }
        })
    }, [userData])

    useEffect(() => {
        if (userData) {
            dispatch(setLoader(true))
            CustomerDetails({ employee_id: userData?.id.toString() }).then((response) => {
                if (response?.code == Codes.SUCCESS) {
                    let responseDetails = response?.data;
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
                    setSelectedJoiningDate(responseDetails?.joining_date ? dayjs(responseDetails.joining_date) : null)
                    setSelectedIncrementDate(responseDetails?.increment_date ? dayjs(responseDetails.increment_date) : null)
                    setValue(AstroInputTypesEnum?.IS_INTERN, responseDetails?.is_intern !== undefined && responseDetails?.is_intern !== null ? responseDetails.is_intern.toString() : '0');
                    setValue("is_panel_attendance", responseDetails?.is_panel_attendance == 1 ? true : false);
                    setValue("tax", responseDetails?.professional_tax ?? "");
                    setValue("tds", responseDetails?.tds ?? "");
                    dispatch(setLoader(false))
                }
            })
        }
        // departnmentList().then((response) => {
        //     if (response?.code == Codes.SUCCESS) {
        //         setDepartnmentlistArray(response?.data)
        //         if (userData) {
        //             const departmentId = response?.data?.find((dept) => dept.id == userData.department)?.id;
        //             if (departmentId) {
        //                 // setValue(AstroInputTypesEnum?.DEPARTMENT, departmentId.toString());
        //                 setValue(AstroInputTypesEnum?.DEPARTMENT , departmentId);
        //             }
        //         }
        //     }
        // })
    }, [userData, setValue]);

    useEffect(() => {
        if (userData) {
            if (departnmentlistArray?.length > 0) {
                setValue(AstroInputTypesEnum?.DEPARTMENT, userData?.department.toString());
            }
        }
    }, [departnmentlistArray])

    const handleAddClick = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        setIsAddMode(true);
        setSelectedHistoryId(null);
        setEditSalary("");
        setEditDate(dayjs());
        setFormErrors({});
        openModel(dispatch, ModelName.EDIT_SALARY_MODEL);
    };

    const handleEditClick = (e, history) => {
        e.preventDefault();
        e.stopPropagation();
        setIsAddMode(false);
        setSelectedHistoryId(history);
        setEditSalary(history?.new_salary || "");
        setEditDate(history?.increment_date && dayjs(history.increment_date).isValid() ? dayjs(history.increment_date) : null);
        setFormErrors({});
        openModel(dispatch, ModelName.EDIT_SALARY_MODEL);
    };

    const handleEditSubmit = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        
        let errs = {};
        if (!editSalary || editSalary.toString().trim() === "") {
            errs.salary = "Please enter Monthly Salary";
        }
        if (!editDate) {
            errs.date = "Please select Increment Date";
        }

        if (Object.keys(errs).length > 0) {
            setFormErrors(errs);
            return;
        }
        
        setFormErrors({});
        dispatch(setLoader(true));
        let editRequest = {
            employee_id: userData?.id?.toString(),
            salary_monthly: editSalary?.toString(),
            increment_date: editDate ? formatDateDyjs(editDate, 'YYYY-MM-DD') : "",
            action: "admin"
        };
        EditUser(editRequest).then((res) => {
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
        }).catch(() => {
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
        DeleteEmpSalaryHistory({ salary_history_id: selectedHistoryId?.id }).then((res) => {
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
        }).catch(() => {
            dispatch(setLoader(false));
            closeModel(dispatch);
        });
    };

    const onSubmitData = async (data) => {
        try {
            dispatch(setLoader(true))
            let request = {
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
                is_panel_attendance: data.is_panel_attendance ? "1" : "0",
                tax: data.tax !== "" && data.tax !== undefined && data.tax !== null ? Number(data.tax) : 0,
                tds: data.tds !== "" && data.tds !== undefined && data.tds !== null ? Number(data.tds) : 0,
            }
            if (userData) {
                request.employee_id = userData?.id?.toString();
                request.action = "admin";
                EditUser(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message)
                        navigation(PATHS?.EMPLOYEE_LIST)
                        dispatch(setLoader(false))
                        dispatch(getCustomerListThunk(request));
                    } else {
                        TOAST_ERROR(response.message)
                        dispatch(setLoader(false))
                    }
                })
            } else {
                AddUser(request).then((response) => {
                    if (response?.code == Codes.SUCCESS) {
                        TOAST_SUCCESS(response?.message)
                        navigation(PATHS?.EMPLOYEE_LIST)
                        dispatch(setLoader(false))
                        dispatch(getCustomerListThunk({ emp_leave_company: '1' }));
                    } else {
                        TOAST_ERROR(response.message)
                        dispatch(setLoader(false))
                    }
                })
            }
        } catch (error) {
            TOAST_ERROR('Somthing went wrong')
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
        clearErrors(key);
        await trigger(key);
    };

    return (
        <>
            {/* {<Spinner isActive={is_loding} message={'Please Wait'} />}  */}
            <div className="container-fluid mw-100">
                <SubNavbar title={userData ? 'Edit Employee' : 'Add Employee'} header={'Employee List'} subHeaderOnlyView={userData ? 'Edit Employee' : 'Add Employee'} />
                <div className="row m-2">
                    <div className="col-12 justify-content-center">
                        <div className='row justify-content-center '>
                            <form onSubmit={handleSubmit(onSubmitData)} className="w-100">
                                <div className="card shadow-sm" >
                                    <div className="card-body p-4">

                                        <div className="pb-3 border-bottom d-flex align-items-center justify-content-between mb-4">
                                            <h5 className="text-secondary mb-0 fw-semibold fs-6">{userData ? 'Edit Employee' : 'Add Employee'}</h5>
                                        </div>

                                        <div className='row col-12 '>
                                            <div className='col-md-6 '>
                                                <div className="mb-4">
                                                    <label htmlFor="lastname" className="form-label fw-semibold">
                                                        Name <span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <div className="input-group border rounded-1">
                                                        <input
                                                            type="text"
                                                            className="form-control ps-2"
                                                            placeholder="Enter Full Name"
                                                            onKeyPress={allowLettersAndSpaces}
                                                            autoComplete='nope'
                                                            {...register(AstroInputTypesEnum.NAME, textInputValidation(AstroInputTypesEnum.NAME, Language('Enter full name')))}
                                                        />
                                                    </div>
                                                    <label className="errorc ps-1 pt-1">
                                                        {errors[AstroInputTypesEnum.NAME]?.message}
                                                    </label>
                                                </div>

                                                <div className="mb-4">
                                                    <label htmlFor="lastname" className="form-label fw-semibold">
                                                        Mobile Number <span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <div className="input-group border rounded-1">
                                                        <input
                                                            name={AstroInputTypesEnum.MOBILE}
                                                            type="text"
                                                            className="form-control ps-2"
                                                            placeholder="Enter Mobile Number"
                                                            autoComplete='nope'
                                                            {...register(AstroInputTypesEnum.MOBILE, textInputValidation(AstroInputTypesEnum.MOBILE, Language('Enter mobile number')))}
                                                            onChange={(e) => handleInputChange(AstroInputTypesEnum.MOBILE, e.target.value)}
                                                            maxLength={10}
                                                        />
                                                    </div>
                                                    <label className="errorc ps-1 pt-1">
                                                        {errors[AstroInputTypesEnum.MOBILE]?.message}
                                                    </label>
                                                </div>

                                                <div className="mb-4">
                                                    <label htmlFor="lastname" className="form-label fw-semibold">
                                                        Gender <span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <div className="input-group border rounded-1">
                                                        <select
                                                            className="form-control ps-2"
                                                            autoComplete="nope"
                                                            {...register(AstroInputTypesEnum.GENDER, {
                                                                required: "Please Enter Gender",
                                                            })}
                                                        >
                                                            <option value="">Select Gender</option>
                                                            <option value="M">Male</option>
                                                            <option value="F">Female</option>
                                                        </select>
                                                    </div>
                                                    <label className="errorc ps-1 pt-1">
                                                        {errors[AstroInputTypesEnum.GENDER]?.message}
                                                    </label>
                                                </div>



                                                <div className="mb-4">
                                                    <label htmlFor="lastname" className="form-label fw-semibold">
                                                        Designation <span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <div className="input-group border rounded-1">
                                                        <input
                                                            type="text"
                                                            className="form-control ps-2"
                                                            placeholder="Enter Designation"
                                                            autoComplete='nope'
                                                            {...register(AstroInputTypesEnum.DESIGNATION, textInputValidation(AstroInputTypesEnum.DESIGNATION, Language('Enter Designation')))}
                                                        />
                                                    </div>
                                                    <label className="errorc ps-1 pt-1">
                                                        {errors[AstroInputTypesEnum.DESIGNATION]?.message}
                                                    </label>
                                                </div>

                                                <div className="mb-4">
                                                    <label htmlFor="lastname" className="form-label fw-semibold">
                                                        Monthly Salary <span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <div className="input-group border rounded-1">
                                                        <input
                                                            name={AstroInputTypesEnum.MONTHLY_SALARY}
                                                            type="text"
                                                            className="form-control ps-2"
                                                            placeholder="Enter Monthly Salary"
                                                            autoComplete='nope'
                                                            {...register(AstroInputTypesEnum.MONTHLY_SALARY, textInputValidation(AstroInputTypesEnum.MONTHLY_SALARY, Language('Enter Monthly Salary')))}
                                                            onChange={(e) => handleInputChange(AstroInputTypesEnum.MONTHLY_SALARY, e.target.value)}
                                                            maxLength={10}
                                                        />
                                                    </div>
                                                    <label className="errorc ps-1 pt-1">
                                                        {errors[AstroInputTypesEnum.MONTHLY_SALARY]?.message}
                                                    </label>
                                                </div>

                                                <div className="row">
                                                    <div className="col-md-6 mb-4">
                                                        <label htmlFor="tax" className="form-label fw-semibold">
                                                            Tax
                                                        </label>
                                                        <div className="input-group border rounded-1">
                                                            <input
                                                                id="tax"
                                                                type="number"
                                                                min="0"
                                                                className="form-control ps-2"
                                                                placeholder="Enter Tax (Optional)"
                                                                autoComplete="nope"
                                                                {...register("tax", {
                                                                    min: { value: 0, message: "Tax cannot be negative" }
                                                                })}
                                                            />
                                                        </div>
                                                        <label className="errorc ps-1 pt-1">
                                                            {errors.tax?.message}
                                                        </label>
                                                    </div>

                                                    <div className="col-md-6 mb-4">
                                                        <label htmlFor="tds" className="form-label fw-semibold">
                                                            TDS
                                                        </label>
                                                        <div className="input-group border rounded-1">
                                                            <input
                                                                id="tds"
                                                                type="number"
                                                                min="0"
                                                                className="form-control ps-2"
                                                                placeholder="Enter TDS (Optional)"
                                                                autoComplete="nope"
                                                                {...register("tds", {
                                                                    min: { value: 0, message: "TDS cannot be negative" }
                                                                })}
                                                            />
                                                        </div>
                                                        <label className="errorc ps-1 pt-1">
                                                            {errors.tds?.message}
                                                        </label>
                                                    </div>
                                                </div>
                                                <div className="mb-4">
                                                    <label htmlFor="product_name" className="form-label fw-semibold">
                                                        Address <span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <div className="input-group border rounded-1">
                                                        <textarea
                                                            className="form-control ps-2"
                                                            placeholder="Enter Address"
                                                            autoComplete="off"
                                                            rows="3"
                                                            {...register(
                                                                AstroInputTypesEnum.CURRENT_ADDRESH,
                                                                textInputValidation(
                                                                    AstroInputTypesEnum.CURRENT_ADDRESH,
                                                                    Language('Enter address')
                                                                )
                                                            )}
                                                        />
                                                    </div>
                                                    <label className="errorc ps-1 pt-1">
                                                        {errors[AstroInputTypesEnum.CURRENT_ADDRESH]?.message}
                                                    </label>
                                                </div>
                                            </div>

                                            <div className='col-md-6'>
                                                <div className="mb-4 ">
                                                    <label htmlFor="lastname" className="form-label fw-semibold">
                                                        Password<span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <div className="input-group border rounded-1">
                                                        <input type={"text"} className="form-control ps-2" id="inputPassword" placeholder="Enter password" onChange={handelInputText} {...register(AstroInputTypesEnum.PASSWORD, textValidation(InputTypesEnum.PASSWORD))} />

                                                    </div>
                                                    <label className="errorc pt-1">{errors[AstroInputTypesEnum.PASSWORD]?.message}
                                                    </label>
                                                </div>

                                                <div className="mb-4">
                                                    <label htmlFor="lastname" className="form-label fw-semibold">
                                                        Email Address<span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <div className="input-group border rounded-1">
                                                        <input
                                                            name={AstroInputTypesEnum.EMAIL}
                                                            type="text"
                                                            className="form-control ps-2"
                                                            placeholder="Enter Email Address"
                                                            autoComplete='nope'
                                                            {...register(AstroInputTypesEnum.EMAIL, textValidation(AstroInputTypesEnum.EMAIL, Language('Enter email address')))}
                                                            onChange={(e) => handleInputChange(AstroInputTypesEnum.EMAIL, e.target.value)}
                                                        />
                                                    </div>
                                                    <label className="errorc ps-1 pt-1">
                                                        {errors[AstroInputTypesEnum.EMAIL]?.message}
                                                    </label>
                                                </div>

                                                <div className="row mb-4 g-3">
                                                    <div className="col-12 col-md-6">
                                                        <label htmlFor="gender1" className="form-label fw-semibold">
                                                            Department<span className="text-danger ms-1">*</span>
                                                        </label>
                                                        <div className="input-group border rounded-1">
                                                            <select
                                                                id="gender1"
                                                                className="form-control ps-2 p-2"
                                                                autoComplete="nope"
                                                                {...register(AstroInputTypesEnum.DEPARTMENT, {
                                                                    required: "Select department",
                                                                })}
                                                            >
                                                                <option value="">Select department</option>
                                                                {departnmentlistArray?.map((dept, index) => (
                                                                    <option key={index} value={dept?.id}>
                                                                        {dept?.dept_name}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                        <label className="errorc ps-1 pt-1">
                                                            {errors[AstroInputTypesEnum.DEPARTMENT]?.message}
                                                        </label>
                                                    </div>

                                                    <div className="col-12 col-md-6">
                                                        <label htmlFor="employeeType" className="form-label fw-semibold">
                                                            Employee Type <span className="text-danger ms-1">*</span>
                                                        </label>
                                                        <div className="input-group border rounded-1">
                                                            <select
                                                                className="form-control ps-2"
                                                                autoComplete="nope"
                                                                {...register(AstroInputTypesEnum.IS_INTERN, {
                                                                    required: "Please Select Employee Type",
                                                                })}
                                                            >
                                                                <option value="">Select Employee Type</option>
                                                                <option value="0">Permanent</option>
                                                                <option value="1">Intern</option>
                                                            </select>
                                                        </div>
                                                        <label className="errorc ps-1 pt-1">
                                                            {errors[AstroInputTypesEnum.IS_INTERN]?.message}
                                                        </label>
                                                    </div>
                                                </div>


                                                <div className="row mb-4 g-3">
                                                    <div className="col-12 col-md-6">
                                                        <label htmlFor="dob1" className="form-label fw-semibold">
                                                            Date of Birth <span className="text-danger ms-1">*</span>
                                                        </label>
                                                        <DatePicker
                                                            id="dob1"
                                                            className="form-control custom-datepicker w-100"
                                                            format={DateFormat?.DATE_FORMAT}
                                                            value={selectedBirthDate}
                                                            onChange={(date) => setSelectedBirthDate(date)}
                                                            allowClear={false}
                                                            picker="date"
                                                        />
                                                    </div>

                                                    <div className="col-12 col-md-6">
                                                        <label htmlFor="dob2" className="form-label fw-semibold">
                                                            Joining Date <span className="text-danger ms-1">*</span>
                                                        </label>
                                                        <DatePicker
                                                            id="dob2"
                                                            className="form-control custom-datepicker w-100"
                                                            format={DateFormat?.DATE_FORMAT}
                                                            value={selectedJoiningDate}
                                                            onChange={(date) => setSelectedJoiningDate(date)}
                                                            allowClear={false}
                                                            picker="date"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="mb-4">
                                                    <label htmlFor="lastname" className="form-label fw-semibold">
                                                        Senior Name <span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <div className="input-group border rounded-1">
                                                        <input
                                                            type="text"
                                                            className="form-control ps-2"
                                                            placeholder="Enter senior name"
                                                            // onKeyPress={allowLettersAndSpaces}
                                                            autoComplete='nope'
                                                            {...register(AstroInputTypesEnum.SENIOR_NAME, textInputValidation(AstroInputTypesEnum.SENIOR_NAME, Language('Enter senior name')))}
                                                        />
                                                    </div>
                                                    <label className="errorc ps-1 pt-1">
                                                        {errors[AstroInputTypesEnum.SENIOR_NAME]?.message}
                                                    </label>
                                                </div>
                                                <div className="mb-4">
                                                    <label className="form-label fw-semibold">Attendance Access</label>
                                                    <div className="border rounded-2 px-3 py-2 d-flex align-items-center justify-content-between shadow-sm" style={{ backgroundColor: '#f5f9fb', borderColor: '#1F7494' }}>
                                                        <style>
                                                            {`
                                                                #panelAttendanceSwitch:checked {
                                                                    background-color: #1F7494 !important;
                                                                    border-color: #1F7494 !important;
                                                                }
                                                                #panelAttendanceSwitch:focus {
                                                                    box-shadow: none !important;
                                                                    outline: none !important;
                                                                    border-color: #1F7494 !important;
                                                                }
                                                            `}
                                                        </style>
                                                        <div>
                                                            <h6 className="mb-0 fw-bold" style={{ color: '#1F7494', fontSize: '15px' }}>Panel Attendance</h6>
                                                            <small className="text-muted" style={{ fontSize: '12px' }}>Turn on to allow user to mark attendance via panel</small>
                                                        </div>
                                                        <div className="form-check form-switch mb-0">
                                                            <input 
                                                                className="form-check-input shadow-sm" 
                                                                type="checkbox" 
                                                                role="switch" 
                                                                id="panelAttendanceSwitch"
                                                                style={{ cursor: 'pointer', transform: 'scale(1.5)', marginTop: '0', marginRight: '5px' }}
                                                                {...register("is_panel_attendance")}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>


                                            <div className="d-flex justify-content-center pt-3 mt-2">
                                                <button type='submit' className="btn btn-primary px-4 py-2">Submit</button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </form>

                            {/* Salary Increment History Card (Only in Edit mode) */}
                            {userData && (
                                <div className="card shadow-sm mt-4 w-100">
                                    <div className="card-body p-4">
                                        <div className="pb-3 border-bottom d-flex align-items-center justify-content-between mb-4">
                                            <h5 className="text-secondary mb-0 fw-semibold fs-6">Salary Increment History</h5>
                                            <button 
                                                type="button" 
                                                className="btn btn-primary d-flex align-items-center gap-1 px-3 shadow-sm"
                                                style={{ height: '38px', fontSize: '14px' }}
                                                onClick={handleAddClick}
                                            >
                                                <i className="ti ti-plus fs-5"></i> Add Increment
                                            </button>
                                        </div>

                                        <div className="table-responsive">
                                            <table className="table table-bordered table-striped mb-0">
                                                <thead style={{ backgroundColor: '#ebf1f6', color: '#1f7494' }}>
                                                    <tr>
                                                        <th className="p-3">Sr No.</th>
                                                        <th className="p-3">Increment Date</th>
                                                        <th className="p-3">Old Salary</th>
                                                        <th className="p-3">Increment Amount</th>
                                                        <th className="p-3">New Salary</th>
                                                        <th className="p-3 text-center">Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {userDetails?.salary_history?.length > 0 ? (
                                                        userDetails?.salary_history.map((history, index) => (
                                                            <tr key={index}>
                                                                <td className="p-3">{index + 1}</td>
                                                                <td className="p-3">{formatDate(history?.increment_date, DateFormat?.DATE_FORMAT) || 'N/A'}</td>
                                                                <td className="p-3">₹ {history?.old_salary || '0'}</td>
                                                                <td className="p-3">
                                                                    <span className={history?.increment_amount > 0 ? "text-success fw-semibold" : history?.increment_amount < 0 ? "text-danger fw-semibold" : "fw-semibold"}>
                                                                        {history?.increment_amount > 0 ? "+" : ""}₹ {history?.increment_amount || '0'}
                                                                    </span>
                                                                </td>
                                                                <td className="p-3 fw-bold">₹ {history?.new_salary || '0'}</td>
                                                                <td className="p-3 text-center">
                                                                    <a className="text-custom-theam edit cursor_pointer me-2" onClick={(e) => handleEditClick(e, history)} title="Edit">
                                                                        <i className="ti ti-edit fs-5"></i>
                                                                    </a>
                                                                    <a className="text-dark delete cursor_pointer" onClick={(e) => handleDeleteClick(e, history)} title="Delete">
                                                                        <i className="ti ti-trash fs-5 text-danger" />
                                                                    </a>
                                                                </td>
                                                            </tr>
                                                        ))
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
                                </div>
                            )}

                        </div>
                    </div>
                </div>
            </div >

            {/* Delete Modal */}
            {
                customModel?.isOpen && customModel?.modalType === ModelName.DELETE_MODEL && (
                    <Model>
                        <DeleteComponent onConfirm={handleConfirmDelete} />
                    </Model>
                )
            }

            {/* Add / Edit Salary Modal */}
            {
                customModel?.isOpen && customModel?.modalType === ModelName.EDIT_SALARY_MODEL && (
                    <Model title={isAddMode ? "Add Salary Increment" : "Edit Salary History"}>
                        <div className="p-2">
                            <div className="text-start">
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Monthly Salary <span className="text-danger">*</span></label>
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
                                    {formErrors.salary && <div className="text-danger mt-1" style={{ fontSize: '13px' }}>{formErrors.salary}</div>}
                                </div>
                                <div className="mb-4">
                                    <label className="form-label fw-semibold">Increment Date <span className="text-danger">*</span></label>
                                    <DatePicker
                                        className="form-control w-100"
                                        format={DateFormat?.DATE_FORMAT || 'DD-MM-YYYY'}
                                        value={editDate}
                                        onChange={(date) => {
                                            setEditDate(date);
                                            setFormErrors({ ...formErrors, date: null });
                                        }}
                                        allowClear={false}
                                    />
                                    {formErrors.date && <div className="text-danger mt-1" style={{ fontSize: '13px' }}>{formErrors.date}</div>}
                                </div>
                            </div>
                            <div className="modal-footer justify-content-center border-0 mt-3 pt-2">
                                <button type="button" className="btn bg-white fw-bold px-4" style={{ border: '1.5px solid #1f7494', color: '#000', borderRadius: '5px' }} onClick={() => closeModel(dispatch)}>Cancel</button>
                                <button type="button" className="btn btn-primary fw-bold px-4" style={{ borderRadius: '5px' }} onClick={handleEditSubmit}>
                                    {isAddMode ? 'Add' : 'Save Changes'}
                                </button>
                            </div>
                        </div>
                    </Model>
                )
            }
        </>
    )
}
