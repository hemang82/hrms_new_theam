import axios, { AxiosError } from 'axios';
import { ROUTES } from '@/config/routes';
import type { ApiErrorMeta, ApiResponse, NormalizedApiError } from '@/lib/api-types';

const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

/**
 * Single shared Axios instance for client & server API calls.
 * Defaults to HTTP-only cookie auth (`withCredentials: true`).
 * Do NOT store auth tokens in localStorage when using HTTP-only cookies.
 */
export const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiResponse<null, ApiErrorMeta>>;
    const status = axiosError.response?.status ?? null;
    const payload = axiosError.response?.data;

    return {
      status,
      message: payload?.message || axiosError.message || 'Something went wrong.',
      errors: payload?.meta?.errors,
    };
  }

  if (error instanceof Error) {
    return { status: null, message: error.message };
  }

  return { status: null, message: 'Unexpected error occurred.' };
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error);

    if (
      normalized.status === 401 &&
      typeof window !== 'undefined' &&
      window.location.pathname !== ROUTES.AUTH.LOGIN
    ) {
      window.location.assign(ROUTES.AUTH.LOGIN);
    }

    return Promise.reject(normalized);
  }
);
