export const SITE_CONFIG = {
  name: 'HRMS Admin Panel',
  shortName: 'HRMS',
  description: 'Human Resource Management System for employees, attendance, leave, payroll, and projects.',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  defaultOgImage: '/og-default.png',
} as const;
