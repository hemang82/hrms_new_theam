'use client';

import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { Toaster } from 'sonner';
import { I18nextProvider } from 'react-i18next';
import '@/index.css';
import '@/assets/main.css';
import store from '@/Store/index';
import i18n from '@/i18n';
import Router from '@/Router/index';
import PwaRegister from './PwaRegister';

export default function HrmsClientApp() {
  return (
    <Provider store={store}>
      <Toaster
        position="top-right"
        offset={20}
        gap={10}
        duration={3600}
        closeButton
        visibleToasts={4}
        toastOptions={{
          classNames: {
            toast: 'hrms-toast',
            title: 'hrms-toast-title',
            description: 'hrms-toast-desc',
            closeButton: 'hrms-toast-close',
            success: 'hrms-toast--success',
            error: 'hrms-toast--error',
            warning: 'hrms-toast--warning',
            info: 'hrms-toast--info',
          },
        }}
      />
      <I18nextProvider i18n={i18n}>
        <PwaRegister />
        <BrowserRouter basename="/">
          <Router />
        </BrowserRouter>
      </I18nextProvider>
    </Provider>
  );
}
