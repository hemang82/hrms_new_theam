/**
 * Centralized route constants — avoid hardcoded internal paths across components.
 */
export const ROUTES = {
  HOME: '/',
  AUTH: {
    LOGIN: '/login',
    REGISTER: '/register',
    FORGOT_PASSWORD: '/forgot-password',
    OTP_VERIFICATION: '/otp-verification',
  },
  DASHBOARD: {
    ROOT: '/dashboard',
    PROFILE: '/profile',
    EMPLOYEES: '/employees',
    DEPARTMENTS: '/departments',
    BANK_DETAILS: '/bank-details',
    ATTENDANCE: '/attendance',
    LEAVE: '/leave',
    LEAVE_BALANCE: '/leave-balance',
    SALARY: '/salary',
    HOLIDAYS: '/holidays',
    SATURDAY: '/saturday',
    BIRTHDAYS: '/birthdays',
    PROJECTS: '/projects',
    WORK_UPDATES: '/work-updates',
    NOTIFICATIONS: '/notifications',
    ADMIN_LOGS: '/admin-logs',
    SUB_ADMINS: '/sub-admins',
    FAQ: '/faq',
    CONTACT_US: '/contact-us',
    CONTENT: '/application-content',
    SETTINGS: '/settings',
  },
} as const;
