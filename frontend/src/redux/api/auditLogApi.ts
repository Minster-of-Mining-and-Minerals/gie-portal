import { baseApi } from "../baseApi";

export type AuditUser = { user_id: string; full_name: string | null; email: string | null };

export type AuditEntry = {
  audit_id: string;
  user_id: string | null;
  action: string;
  model_name: string;
  record_id: string;
  record_label: string | null;
  summary: string | null;
  status: "success" | "failed" | "denied";
  ip_address: string | null;
  user_agent: string | null;
  method: string | null;
  path: string | null;
  created_at: string;
  user?: AuditUser | null;
  /** Only in the detail (GET /audit-logs/:id). */
  old_values?: Record<string, unknown> | null;
  new_values?: Record<string, unknown> | null;
};

export type AuditFilters = {
  search?: string;
  action?: string;
  model?: string;
  status?: string;
  user_id?: string;
  from?: string;
  to?: string;
};

export type AuditSummary = {
  changesToday: number;
  failedSignInsWeek: number;
  deniedWeek: number;
  mostActive: { user_id: string; full_name: string; count: number }[];
  retentionDays: number;
};

/** Drops empty filters so they aren't sent. */
const params = (f: object) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== "" && v != null));

export const auditLogApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAuditLogs: builder.query<{ totalCount: number; data: AuditEntry[] }, AuditFilters & { page: number; limit: number }>({
      query: (p) => ({ url: "/audit-logs", method: "GET", params: params(p) }),
      providesTags: ["AuditLogs"],
    }),
    getAuditLog: builder.query<{ data: AuditEntry }, string>({
      query: (id) => ({ url: `/audit-logs/${id}`, method: "GET" }),
      providesTags: ["AuditLogs"],
    }),
    getAuditSummary: builder.query<{ data: AuditSummary }, void>({
      query: () => ({ url: "/audit-logs/summary", method: "GET" }),
      providesTags: ["AuditLogs"],
    }),
    getAuditFilterOptions: builder.query<{ data: { models: string[]; actions: string[]; users: AuditUser[] } }, void>({
      query: () => ({ url: "/audit-logs/filters", method: "GET" }),
      providesTags: ["AuditLogs"],
    }),
    exportAuditLogs: builder.query<string, AuditFilters>({
      query: (f) => ({ url: "/audit-logs/export", method: "GET", params: params(f), responseHandler: (r: Response) => r.text() }),
      keepUnusedDataFor: 0,
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetAuditLogsQuery,
  useGetAuditLogQuery,
  useGetAuditSummaryQuery,
  useGetAuditFilterOptionsQuery,
  useLazyExportAuditLogsQuery,
} = auditLogApi;
