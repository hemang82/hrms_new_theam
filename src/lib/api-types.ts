export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiErrorMeta {
  errors?: Record<string, string[] | string>;
  code?: string;
}

export interface ApiResponse<T, M = PaginationMeta | ApiErrorMeta | undefined> {
  success: boolean;
  message: string;
  data: T;
  meta?: M;
}

export interface NormalizedApiError {
  status: number | null;
  message: string;
  errors?: Record<string, string[] | string>;
}
