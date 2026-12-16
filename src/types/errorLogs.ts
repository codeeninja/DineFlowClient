export interface ServerErrorLogEntry {
  id: string
  restaurantId: string | null
  method: string
  path: string
  statusCode: number
  errorType: string
  message: string
  stack: string | null
  createdAt: string
  updatedAt: string
}

export interface ErrorLogPagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface ErrorLogListResponse {
  errorLogs: ServerErrorLogEntry[]
  pagination: ErrorLogPagination
}

export interface ErrorLogStats {
  errorsLast24h: number
  lastErrorAt: string | null
  mostCommonErrorType: string | null
}
