import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { FiPhone, FiKey } from 'react-icons/fi';
import { forgotPassword } from '../../../utils/api.services';
import { SWIT_SUCCESS } from '../../../config/common';
import Constatnt from '../../../config/constant';
import BrandLogo from '../../../components/ui/BrandLogo';

const ForgotPassword = () => {
    const navigate = useNavigate();
    const { register, handleSubmit, formState: { errors } } = useForm();
    const [submitting, setSubmitting] = useState(false);
    const [focused, setFocused] = useState(false);

    const allowMobileNumbers = (event) => {
        const input = event.key;
        const mobileNumber = event.target.value.replace(/\D/g, '');
        if (mobileNumber.length >= 10 || !/^\d$/.test(input)) {
            event.preventDefault();
        }
    };

    const forgotSubmit = async (data) => {
        if (submitting) return;
        setSubmitting(true);
        const insertData = {
            role: 'production_facility_manager',
            country_code: data.country_code,
            mobile_number: data.mobile_number,
        };
        try {
            const response = await forgotPassword(insertData);
            if (response?.code === '1') {
                navigate('/varification', {
                    state: { otp: response.data.otp, userDetials: response.data.userDetials },
                });
                SWIT_SUCCESS('otp sent success');
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '24px',
                backgroundColor: '#F6F8FA',
                padding: '24px 16px',
                fontFamily: 'var(--font-sans), "Manrope", sans-serif',
            }}
        >
            {/* Brand Logo above card (Original Website Logo) */}
            <div>
                <BrandLogo size="md" />
            </div>

            {/* Reset Card (Figma 02: 460px, p:44px, rounded:20px) */}
            <div
                className="hrms-reset-card"
                style={{
                    width: '100%',
                    maxWidth: '460px',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '20px',
                    border: '1px solid #EEF2F6',
                    boxShadow: '0px 6px 20px -2px rgba(15, 23, 42, 0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '20px',
                }}
            >
                <div
                    className="d-flex align-items-center justify-content-center"
                    style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '14px',
                        backgroundColor: '#EAF4F8',
                        color: '#1F7494',
                    }}
                >
                    <FiKey size={22} />
                </div>

                <div>
                    <h1
                        style={{
                            fontSize: '24px',
                            fontWeight: 600,
                            color: '#0F172A',
                            letterSpacing: '-0.02em',
                            marginBottom: '6px',
                        }}
                    >
                        Forgot your password?
                    </h1>
                    <p
                        style={{
                            fontSize: '14px',
                            lineHeight: '21px',
                            fontWeight: 500,
                            color: '#334155',
                            margin: 0,
                        }}
                    >
                        No worries! Enter your registered mobile number and we&apos;ll send you a verification OTP.
                    </p>
                </div>

                <form method="post" onSubmit={handleSubmit(forgotSubmit)} noValidate>
                    <div style={{ marginBottom: '20px' }}>
                        <label
                            htmlFor="exampleInputmobile_number1"
                            style={{
                                display: 'block',
                                fontSize: '13px',
                                fontWeight: 600,
                                color: '#0F172A',
                                marginBottom: '6px',
                            }}
                        >
                            Mobile Number
                        </label>
                        <div
                            className="d-flex align-items-center"
                            style={{
                                height: '46px',
                                borderRadius: '10px',
                                border: errors.mobile_number
                                    ? '1.5px solid #DC2626'
                                    : focused
                                    ? '1.5px solid #1F7494'
                                    : '1px solid #E2E8F0',
                                boxShadow: errors.mobile_number
                                    ? '0px 0px 0px 3px rgba(220, 38, 38, 0.14)'
                                    : focused
                                    ? '0px 0px 0px 3px rgba(31, 116, 148, 0.14)'
                                    : 'none',
                                backgroundColor: '#FFFFFF',
                                padding: '0 14px',
                                transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                            }}
                        >
                            <FiPhone size={16} color={focused ? '#1F7494' : '#475569'} style={{ flexShrink: 0, marginRight: '10px' }} />
                            <input
                                type="text"
                                id="exampleInputmobile_number1"
                                aria-describedby="mobile_numberHelp"
                                placeholder="Enter mobile number"
                                onKeyPress={allowMobileNumbers}
                                {...register('mobile_number', {
                                    required: 'Please Enter mobile_number',
                                    pattern: {
                                        value: /^([+]?[\s0-9]+)?(\d{3}|[(]?[0-9]+[)])?([-]?[\s]?[0-9])+$/i,
                                        message: 'Please enter valid mobile number',
                                    },
                                    maxLength: { value: 10, message: 'Mobile number should not exceed 10 characters' },
                                    minLength: { value: 8, message: 'Please enter atleast 8 digits for mobile number' },
                                })}
                                onFocus={() => setFocused(true)}
                                onBlur={() => setFocused(false)}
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
                        </div>
                        {errors.mobile_number && (
                            <p style={{ fontSize: '12px', fontWeight: 500, color: '#DC2626', marginTop: '6px', marginBottom: 0 }}>
                                {errors.mobile_number.message}
                            </p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        style={{
                            width: '100%',
                            height: '48px',
                            borderRadius: '10px',
                            border: 'none',
                            backgroundColor: submitting ? '#134E65' : '#1F7494',
                            color: '#FFFFFF',
                            fontSize: '14px',
                            fontWeight: 600,
                            cursor: submitting ? 'not-allowed' : 'pointer',
                            opacity: submitting ? 0.85 : 1,
                            boxShadow: '0px 4px 12px 0px rgba(31, 116, 148, 0.24)',
                        }}
                    >
                        {submitting ? 'Sending OTP...' : 'Send Verification OTP'}
                    </button>

                    <div className="text-center" style={{ marginTop: '20px' }}>
                        <Link
                            to="/"
                            className="text-decoration-none"
                            style={{ fontSize: '13px', fontWeight: 600, color: '#1F7494' }}
                        >
                            ← &nbsp;Back to Sign in
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ForgotPassword;
