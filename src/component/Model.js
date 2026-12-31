import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { closeModel } from '../config/commonFunction';
import { ModelName } from '../config/commonVariable';

const Model = ({ children, title, subtitle }) => {
    const dispatch = useDispatch();
    const { customModel: { isOpen, modalType } } = useSelector((state) => state.masterslice);
    const isBareConfirm = ModelName.DELETE_MODEL === modalType || ModelName.LOGOUT_MODEL === modalType;
    const isSalaryModal = ModelName.EDIT_SALARY_MODEL === modalType;

    return (
        <div>
            <div
                className={`modal custom_model ${isOpen ? 'fade show d-flex align-items-center justify-content-center' : 'd-none'}`}
                id="delete-account"
                tabIndex={-1}
                aria-labelledby="exampleModalLabel"
                aria-hidden="true"
                style={isOpen ? { padding: '16px' } : undefined}
            >
                <form style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
                    <div
                        className={
                            isBareConfirm
                                ? 'modal-dialog modal-dialog-centered'
                                : isSalaryModal
                                ? 'modal-dialog modal-dialog-centered'
                                : 'modal-dialog modal-lg modal-dialog-centered'
                        }
                        style={
                            isBareConfirm
                                ? { width: '460px', maxWidth: '94vw', margin: 'auto' }
                                : isSalaryModal
                                ? { width: '500px', maxWidth: '94vw', margin: 'auto' }
                                : { maxWidth: '94vw' }
                        }
                    >
                        <div className="modal-content hrms-modal-flex border-0" style={{ borderRadius: '16px' }}>
                            {!isBareConfirm && (
                                <div className="modal-header border-0 d-flex align-items-start justify-content-between" style={{ backgroundColor: '#1F7494', padding: '18px 22px' }}>
                                    <div>
                                        <h5
                                            className="modal-title mb-0"
                                            id="myLargeModalLabel"
                                            style={{ fontSize: '16px', fontWeight: 600, color: '#FFFFFF' }}
                                        >
                                            {title}
                                        </h5>
                                        {(subtitle || isSalaryModal) && (
                                            <p className="mb-0 mt-1" style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px', fontWeight: 400 }}>
                                                {subtitle || 'Update monthly salary amount and effective increment date'}
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        className="btn-close btn-close-white mt-1"
                                        data-bs-dismiss="modal"
                                        aria-label="Close"
                                        onClick={() => closeModel(dispatch)}
                                    />
                                </div>
                            )}
                            <div className={isBareConfirm ? 'p-0' : 'modal-body'} style={!isBareConfirm ? { padding: '20px 22px' } : undefined}>
                                {children}
                            </div>
                        </div>
                    </div>
                </form>
            </div>

            {isOpen && <div className="modal-backdrop fade show" />}
        </div>
    );
};

export default Model;
