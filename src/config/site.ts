export const SITE_CONFIG = {
  name: 'HRMS Admin Panel',
  shortName: 'HRMS',
  description: 'Human Resource Management System for employees, attendance, leave, payroll, and projects.',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://hrms-new-theam.vercel.app',
  defaultOgImage: '/og-default.png',
} as const;
