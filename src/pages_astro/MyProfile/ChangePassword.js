import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import { TOAST_ERROR, TOAST_SUCCESS } from '../../config/common';
import * as API from '../../utils/api.services';
import { handelInputText, textValidation } from '../../config/commonFunction';
import { InputTypesEnum } from '../../config/commonVariable';
import { Codes } from '../../config/constant';
import { setLoader } from '../../Store/slices/MasterSlice';

const ChangePassword = () => {
    const navigation = useNavigate();
    const dispatch = useDispatch();
    const { register, handleSubmit, reset, formState: { errors }, watch } = useForm();
    const [oldPassVisible, setOldPassVisible] = useState(false);
    const [newPassVisible, setNewPassVisible] = useState(false);
    const [confPassVisible, setConfPassVisible] = useState(false);

    const onSubmitData = async (data) => {
        dispatch(setLoader(true));
        const request = {
            oldpassword: data?.old_password,
            newpassword: data?.new_password,
        };
        try {
            const response = await API.ChangePassword(request);
            if (response?.code === Codes.SUCCESS) {
                TOAST_SUCCESS(response?.message);
                navigation('/');
                reset();
            } else {
                TOAST_ERROR(response?.message);
            }
        } finally {
            dispatch(setLoader(false));
        }
    };

    const fields = [
        {
            id: 'oldPassword',
            label: 'Old Password',
            placeholder: 'Enter old password',
            name: InputTypesEnum.OLDPASSWORD,
            visible: oldPassVisible,
            toggle: () => setOldPassVisible((v) => !v),
            error: errors.old_password?.message,
            rules: textValidation(InputTypesEnum.OLDPASSWORD),
        },
        {
            id: 'newPassword',
            label: 'New Password',
            placeholder: 'Enter new password',
            name: InputTypesEnum.NEWPASSWORD,
            visible: newPassVisible,
            toggle: () => setNewPassVisible((v) => !v),
            error: errors.new_password?.message,
            rules: textValidation(InputTypesEnum.NEWPASSWORD),
        },
        {
            id: 'confirmPassword',
            label: 'Confirm Password',
            placeholder: 'Enter confirm password',
            name: InputTypesEnum.CONFIRM_PASSWORD,
            visible: confPassVisible,
            toggle: () => setConfPassVisible((v) => !v),
            error: errors.confirm_password?.message,
            rules: textValidation(InputTypesEnum.CONFIRM_PASSWORD, watch(InputTypesEnum.NEWPASSWORD)),
        },
    ];

    return (
        <form method="post" onSubmit={handleSubmit(onSubmitData)} noValidate>
            <div className="d-flex flex-column" style={{ gap: '16px' }}>
                {fields.map((field) => (
                    <div key={field.id}>
                        <label
                            htmlFor={field.id}
                            style={{
                                display: 'block',
                                fontSize: '12.5px',
                                fontWeight: 600,
                                color: '#475569',
                                marginBottom: '6px',
                            }}
                        >
                            {field.label}
                            <span style={{ color: '#DC2626' }}> *</span>
                        </label>
                        <div
                            className="d-flex align-items-center"
                            style={{
                                height: '44px',
                                borderRadius: '10px',
                                border: `1px solid ${field.error ? '#DC2626' : '#E2E8F0'}`,
                                backgroundColor: '#FFFFFF',
                                padding: '0 14px',
                                gap: '10px',
                            }}
                        >
                            <FiLock size={16} color="#64748B" style={{ flexShrink: 0 }} />
                            <input
                                type={field.visible ? 'text' : 'password'}
                                id={field.id}
                                placeholder={field.placeholder}
                                onChange={handelInputText}
                                {...register(field.name, field.rules)}
                                style={{
                                    border: 'none',
                                    outline: 'none',
                                    boxShadow: 'none',
                                    width: '100%',
                                    height: '100%',
                                    fontSize: '14px',
                                    fontWeight: 500,
                                    color: '#0F172A',
                                    backgroundColor: 'transparent',
                                }}
                            />
                            <button
                                type="button"
                                onClick={field.toggle}
                                aria-label={field.visible ? 'Hide password' : 'Show password'}
                                style={{
                                    border: 'none',
                                    background: 'transparent',
                                    padding: '4px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    color: '#64748B',
                                    cursor: 'pointer',
                                    flexShrink: 0,
                                }}
                            >
                                {field.visible ? <FiEye size={16} /> : <FiEyeOff size={16} />}
                            </button>
                        </div>
                        {field.error && (
                            <p style={{ fontSize: '12px', fontWeight: 500, color: '#DC2626', marginTop: '6px', marginBottom: 0 }}>
                                {field.error}
                            </p>
                        )}
                    </div>
                ))}

                <div className="d-flex justify-content-end" style={{ gap: '10px', marginTop: '8px' }}>
                    <button
                        type="button"
                        onClick={() => reset()}
                        style={{
                            height: '42px',
                            padding: '0 20px',
                            borderRadius: '10px',
                            border: '1px solid #E2E8F0',
                            backgroundColor: '#FFFFFF',
                            color: '#334155',
                            fontSize: '13.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                        }}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        style={{
                            height: '42px',
                            padding: '0 22px',
                            borderRadius: '10px',
                            border: 'none',
                            backgroundColor: '#1F7494',
                            color: '#FFFFFF',
                            fontSize: '13.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(31, 116, 148, 0.2)',
                        }}
                    >
                        Update Password
                    </button>
                </div>
            </div>
        </form>
    );
};

export default ChangePassword;
