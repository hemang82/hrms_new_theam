import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { FiMail, FiLock, FiCheck, FiClock, FiFileText, FiArrowRight } from 'react-icons/fi';
import * as API from '../../../utils/api.services';
import { loginRedirection, textValidation } from '../../../config/commonFunction';
import Constatnt, { Codes } from '../../../config/constant';
import BrandLogo from '../../../components/ui/BrandLogo';
import { InputTypesEnum } from '../../../config/commonVariable';
import { Language, TOAST_ERROR } from '../../../config/common';

const Login = () => {
    const navigate = useNavigate();
    const { register, handleSubmit, formState: { errors }, reset } = useForm();
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const [focusedField, setFocusedField] = useState('email');

    const onSubmit = async (submitData) => {
        if (submitting) return;
        setSubmitting(true);
        const requestBody = {
            email: submitData?.email,
            password: submitData?.password,
        };
        try {
            const response = await API.login(requestBody);
            if (response?.code === Codes.SUCCESS) {
                loginRedirection(response?.data);
                navigate('/dashboard');
                reset();
            } else {
                TOAST_ERROR(response?.message);
            }
        } finally {
            setSubmitting(false);
        }
    };

    const getInputShellStyle = (fieldName, hasError) => {
        if (hasError) {
            return {
                height: '46px',
                borderRadius: '10px',
                border: '1.5px solid #DC2626',
                boxShadow: '0px 0px 0px 3px rgba(220, 38, 38, 0.14)',
                backgroundColor: '#FFFFFF',
                padding: '0 14px',
            };
        }
        if (focusedField === fieldName) {
            return {
                height: '46px',
                borderRadius: '10px',
                border: '1.5px solid #1F7494',
                boxShadow: '0px 0px 0px 3px rgba(31, 116, 148, 0.14)',
                backgroundColor: '#FFFFFF',
                padding: '0 14px',
            };
        }
        return {
            height: '46px',
            borderRadius: '10px',
            border: '1px solid #E2E8F0',
            boxShadow: 'none',
            backgroundColor: '#FFFFFF',
            padding: '0 14px',
        };
    };

    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'row',
                backgroundColor: '#F6F8FA',
                fontFamily: 'var(--font-sans), "Manrope", sans-serif',
            }}
            className="flex-column flex-lg-row"
        >
            {/* Desktop Hero Panel (Figma 01: 680px) */}
            <aside
                className="d-none d-lg-flex flex-column justify-content-between"
                style={{
                    width: '47.2%',
                    maxWidth: '680px',
                    minWidth: '460px',
                    minHeight: '100vh',
                    padding: '64px',
                    backgroundImage: 'linear-gradient(120deg, rgb(31, 116, 148) 0%, rgb(19, 78, 101) 71.43%)',
                    color: '#FFFFFF',
                    position: 'relative',
                    overflow: 'hidden',
                    flexShrink: 0,
                }}
            >
                <div
                    style={{
                        position: 'absolute',
                        top: '-120px',
                        right: '-160px',
                        width: '420px',
                        height: '420px',
                        borderRadius: '9999px',
                        background: 'rgba(255, 255, 255, 0.06)',
                        pointerEvents: 'none',
                    }}
                />
                <div
                    style={{
                        position: 'absolute',
                        bottom: '-80px',
                        left: '-120px',
                        width: '360px',
                        height: '360px',
                        borderRadius: '9999px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        pointerEvents: 'none',
                    }}
                />

                {/* Brand Logo (Original Website Logo) */}
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            backgroundColor: 'rgba(255, 255, 255, 0.96)',
                            padding: '10px 18px',
                            borderRadius: '12px',
                            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
                        }}
                    >
                        <BrandLogo size="md" />
                    </div>
                </div>

                {/* Hero Mid Copy */}
                <div className="d-flex flex-column align-items-start" style={{ gap: '20px', position: 'relative', zIndex: 1 }}>
                    <h1
                        style={{
                            fontSize: '42px',
                            lineHeight: '50px',
                            fontWeight: 600,
                            letterSpacing: '-0.02em',
                            color: '#FFFFFF',
                            margin: 0,
                        }}
                    >
                        Manage people, payroll
                        <br />
                        &amp; attendance effortlessly.
                    </h1>

                    <p
                        style={{
                            fontSize: '15px',
                            lineHeight: '24px',
                            fontWeight: 500,
                            color: '#D9EDF5',
                            maxWidth: '520px',
                            margin: 0,
                        }}
                    >
                        One clean workspace to track daily attendance, run monthly payroll with Tax &amp; TDS, approve leaves, and manage teams.
                    </p>

                    <div className="d-flex w-100" style={{ gap: '16px', marginTop: '4px' }}>
                        <div
                            style={{
                                flex: 1,
                                padding: '18px',
                                borderRadius: '14px',
                                backgroundColor: 'rgba(255, 255, 255, 0.11)',
                                border: '1px solid rgba(255, 255, 255, 0.22)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px',
                            }}
                        >
                            <span
                                style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '10px',
                                    backgroundColor: 'rgba(255, 255, 255, 0.16)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#FFFFFF',
                                }}
                            >
                                <FiClock size={18} />
                            </span>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <span style={{ fontSize: '15px', fontWeight: 600, color: '#FFFFFF', letterSpacing: '-0.01em' }}>
                                    Attendance &amp; Leave
                                </span>
                                <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#D9EDF5', lineHeight: '19px' }}>
                                    Track daily check-ins, work hours, settlements, and leave approvals seamlessly.
                                </span>
                            </div>
                        </div>

                        <div
                            style={{
                                flex: 1,
                                padding: '18px',
                                borderRadius: '14px',
                                backgroundColor: 'rgba(255, 255, 255, 0.11)',
                                border: '1px solid rgba(255, 255, 255, 0.22)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px',
                            }}
                        >
                            <span
                                style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '10px',
                                    backgroundColor: 'rgba(255, 255, 255, 0.16)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#FFFFFF',
                                }}
                            >
                                <FiFileText size={18} />
                            </span>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <span style={{ fontSize: '15px', fontWeight: 600, color: '#FFFFFF', letterSpacing: '-0.01em' }}>
                                    Payroll &amp; Tax Suite
                                </span>
                                <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#D9EDF5', lineHeight: '19px' }}>
                                    Generate monthly salary slips with Tax, TDS, and employee bank records.
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div
                    className="d-flex align-items-center justify-content-between"
                    style={{ fontSize: '12px', color: '#C7E3ED', position: 'relative', zIndex: 1 }}
                >
                    <span style={{ fontWeight: 500 }}>&copy; 2026 Tracewave Transparency</span>
                    {/* <span style={{ fontWeight: 600 }}>ISO 27001 &nbsp;·&nbsp; 256-bit SSL</span> */}
                </div>
            </aside>

            {/* Mobile Hero Header (Figma 01m: 390×844) */}
            <header
                className="d-lg-none"
                style={{
                    width: '100%',
                    padding: '44px 24px 68px',
                    backgroundImage: 'linear-gradient(125deg, rgb(31, 116, 148) 0%, rgb(19, 78, 101) 80%)',
                    color: '#FFFFFF',
                }}
            >
                <div className="mb-3">
                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            backgroundColor: 'rgba(255, 255, 255, 0.96)',
                            padding: '8px 14px',
                            borderRadius: '10px',
                            boxShadow: '0 4px 14px rgba(0, 0, 0, 0.12)',
                        }}
                    >
                        <BrandLogo size="sm" />
                    </div>
                </div>
                <h1 style={{ fontSize: '26px', fontWeight: 600, color: '#FFFFFF', marginBottom: '6px', letterSpacing: '-0.02em' }}>
                    Welcome back
                </h1>
                <p style={{ fontSize: '13.5px', fontWeight: 500, color: '#D9EDF5', margin: 0 }}>
                    Sign in to manage attendance &amp; payroll.
                </p>
            </header>

            {/* Right Form Panel (Figma 01 + 01m) */}
            <main
                className="flex-grow-1 d-flex flex-column align-items-center justify-content-lg-center"
                style={{
                    backgroundColor: '#F6F8FA',
                    padding: '0 20px 32px',
                }}
            >
                <div
                    className="hrms-auth-card"
                    style={{
                        width: '100%',
                        maxWidth: '460px',
                        backgroundColor: '#FFFFFF',
                        borderRadius: '20px',
                        border: '1px solid #EEF2F6',
                        boxShadow: '0px 6px 20px -2px rgba(15, 23, 42, 0.08)',
                    }}
                >
                    <div style={{ marginBottom: '22px' }}>
                        <h2
                            className="d-none d-lg-block"
                            style={{
                                fontSize: '26px',
                                fontWeight: 600,
                                color: '#0F172A',
                                letterSpacing: '-0.02em',
                                marginBottom: '6px',
                            }}
                        >
                            Sign in to your account
                        </h2>
                        <p
                            className="d-none d-lg-block"
                            style={{ fontSize: '14px', fontWeight: 500, color: '#334155', margin: 0 }}
                        >
                            Welcome back! Enter your admin credentials to continue.
                        </p>
                    </div>

                    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
                        {/* Email Field */}
                        <div style={{ marginBottom: '16px' }}>
                            <label
                                htmlFor="exampleInputEmail1"
                                style={{
                                    display: 'block',
                                    fontSize: '13px',
                                    fontWeight: 600,
                                    color: '#0F172A',
                                    marginBottom: '6px',
                                }}
                            >
                                {Language('emailAddress')}
                            </label>
                            <div
                                className="d-flex align-items-center"
                                style={{
                                    ...getInputShellStyle('email', Boolean(errors.email)),
                                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                                }}
                            >
                                <FiMail
                                    size={16}
                                    color={focusedField === 'email' ? '#1F7494' : '#475569'}
                                    style={{ flexShrink: 0, marginRight: '10px' }}
                                />
                                <input
                                    type="email"
                                    id="exampleInputEmail1"
                                    aria-describedby="emailHelp"
                                    placeholder={Language('enterEmailAddress') || 'admin@tracewave.com'}
                                    {...register(InputTypesEnum.EMAIL, textValidation(InputTypesEnum.EMAIL))}
                                    onFocus={() => setFocusedField('email')}
                                    onBlur={() => setFocusedField('')}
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
                            {errors.email?.message && (
                                <p style={{ fontSize: '12px', fontWeight: 500, color: '#DC2626', marginTop: '6px', marginBottom: 0 }}>
                                    {errors.email.message}
                                </p>
                            )}
                        </div>

                        {/* Password Field */}
                        <div style={{ marginBottom: '20px' }}>
                            <div className="d-flex align-items-center justify-content-between" style={{ marginBottom: '6px' }}>
                                <label
                                    htmlFor="inputPassword"
                                    style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A', margin: 0 }}
                                >
                                    Password
                                </label>
                            </div>
                            <div
                                className="d-flex align-items-center justify-content-between"
                                style={{
                                    ...getInputShellStyle('password', Boolean(errors.password)),
                                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                                }}
                            >
                                <div className="d-flex align-items-center flex-grow-1" style={{ height: '100%' }}>
                                    <FiLock
                                        size={16}
                                        color={focusedField === 'password' ? '#1F7494' : '#475569'}
                                        style={{ flexShrink: 0, marginRight: '10px' }}
                                    />
                                    <input
                                        type={passwordVisible ? 'text' : 'password'}
                                        id="inputPassword"
                                        placeholder={Language('enterPassword') || 'Enter your password'}
                                        {...register(InputTypesEnum.PASSWORD, textValidation(InputTypesEnum.PASSWORD))}
                                        onFocus={() => setFocusedField('password')}
                                        onBlur={() => setFocusedField('')}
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
                                <button
                                    type="button"
                                    onClick={() => setPasswordVisible((prev) => !prev)}
                                    style={{
                                        border: 'none',
                                        background: 'transparent',
                                        padding: '4px 0 4px 10px',
                                        fontSize: '13px',
                                        fontWeight: 600,
                                        color: '#334155',
                                        cursor: 'pointer',
                                        flexShrink: 0,
                                    }}
                                >
                                    {passwordVisible ? 'Hide' : 'Show'}
                                </button>
                            </div>
                            {errors.password?.message && (
                                <p style={{ fontSize: '12px', fontWeight: 500, color: '#DC2626', marginTop: '6px', marginBottom: 0 }}>
                                    {errors.password.message}
                                </p>
                            )}
                        </div>

                        {/* Keep me signed in */}
                        <div className="d-none d-lg-flex align-items-center" style={{ gap: '8px', marginBottom: '22px' }}>
                            <button
                                type="button"
                                role="checkbox"
                                aria-checked={rememberMe}
                                onClick={() => setRememberMe((prev) => !prev)}
                                style={{
                                    width: '16px',
                                    height: '16px',
                                    borderRadius: '4px',
                                    border: rememberMe ? 'none' : '1.5px solid #CBD5E1',
                                    backgroundColor: rememberMe ? '#1F7494' : '#FFFFFF',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: 0,
                                    cursor: 'pointer',
                                    flexShrink: 0,
                                }}
                            >
                                {rememberMe && <FiCheck size={11} color="#FFFFFF" strokeWidth={3} />}
                            </button>
                            <span
                                onClick={() => setRememberMe((prev) => !prev)}
                                style={{ fontSize: '13px', fontWeight: 500, color: '#334155', cursor: 'pointer' }}
                            >
                                Keep me signed in 
                            </span>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={submitting}
                            className="d-inline-flex align-items-center justify-content-center"
                            style={{
                                gap: '8px',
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
                                transition: 'background-color 0.15s ease',
                            }}
                        >
                            {submitting ? 'Signing In...' : (
                                <>
                                    <span>Sign in to Dashboard</span>
                                    <FiArrowRight size={16} aria-hidden="true" />
                                </>
                            )}
                        </button>

                        {/* Divider (Desktop) */}
                        <div
                            className="d-none d-lg-flex align-items-center"
                            style={{ gap: '12px', marginTop: '22px', marginBottom: '18px' }}
                        >
                            <div style={{ flex: 1, height: '1px', backgroundColor: '#E2E8F0' }} />
                            <span style={{ fontSize: '10px', fontWeight: 600, color: '#334155', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                                SECURE ACCESS
                            </span>
                            <div style={{ flex: 1, height: '1px', backgroundColor: '#E2E8F0' }} />
                        </div>

                        {/* <p
                            className="d-none d-lg-block text-center mb-0"
                            style={{ fontSize: '12px', fontWeight: 500, color: '#334155' }}
                        >
                            Protected by Tracewave Workspace SSO &amp; role-based access control.
                        </p>

                        <p
                            className="d-lg-none text-center mb-0 mt-3"
                            style={{ fontSize: '11.5px', fontWeight: 500, color: '#475569' }}
                        >
                            Protected by 256-bit SSL encryption
                        </p> */}
                    </form>
                </div>
            </main>
        </div>
    );
};

export default Login;
