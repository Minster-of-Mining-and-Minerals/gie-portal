import { baseApi } from "../baseApi";
import type {
    AdminReport,
    ReportFilters,
    ReportPage,
    ReportPayload,
    ReportQuery,
    ReportType,
    ReportTypePayload,
} from "../types/report";

/** Reports: public list and filters, and the admin's reports, PDFs and report types. */
export const reportApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getReports: builder.query<ReportPage, ReportQuery>({
            query: (params) => ({ url: "/reports", params }),
            transformResponse: (r: Partial<ReportPage>) => ({ data: r.data ?? [], total: r.total ?? 0, page: r.page ?? 1, pages: r.pages ?? 1 }),
            providesTags: ["Report"],
        }),

        getReportFilters: builder.query<ReportFilters, void>({
            query: () => "/reports/filters",
            providesTags: ["ReportType", "Report"],
        }),

        getAdminReports: builder.query<AdminReport[], void>({
            query: () => "/reports/admin/all",
            transformResponse: (r: { data?: AdminReport[] }) => r.data ?? [],
            providesTags: ["Report"],
        }),

        getAdminReport: builder.query<AdminReport, string>({
            query: (id) => `/reports/admin/${id}`,
            transformResponse: (r: { data: AdminReport }) => r.data,
            providesTags: (_r, _e, id) => [{ type: "Report", id }],
        }),

        createReport: builder.mutation<AdminReport, ReportPayload>({
            query: (body) => ({ url: "/reports", method: "POST", body }),
            transformResponse: (r: { data: AdminReport }) => r.data,
            invalidatesTags: ["Report"],
        }),

        updateReport: builder.mutation<AdminReport, { id: string; data: ReportPayload }>({
            query: ({ id, data }) => ({ url: `/reports/${id}`, method: "PUT", body: data }),
            transformResponse: (r: { data: AdminReport }) => r.data,
            invalidatesTags: (_r, _e, { id }) => ["Report", { type: "Report", id }],
        }),

        deleteReport: builder.mutation<void, string>({
            query: (id) => ({ url: `/reports/${id}`, method: "DELETE" }),
            invalidatesTags: ["Report"],
        }),

        uploadReportPdf: builder.mutation<{ file: { pdf_file: string; pdf_name: string; pdf_size: number } }, File>({
            query: (file) => {
                const body = new FormData();
                body.append("file", file);
                return { url: "/reports/upload-pdf", method: "POST", body };
            },
        }),

        discardReportPdf: builder.mutation<void, string>({
            query: (file) => ({ url: `/reports/upload-pdf/${file}`, method: "DELETE" }),
        }),

        createReportType: builder.mutation<ReportType, ReportTypePayload>({
            query: (body) => ({ url: "/reports/types", method: "POST", body }),
            invalidatesTags: ["ReportType"],
        }),

        updateReportType: builder.mutation<ReportType, { id: string; data: ReportTypePayload }>({
            query: ({ id, data }) => ({ url: `/reports/types/${id}`, method: "PUT", body: data }),
            invalidatesTags: ["ReportType", "Report"],
        }),

        deleteReportType: builder.mutation<void, string>({
            query: (id) => ({ url: `/reports/types/${id}`, method: "DELETE" }),
            invalidatesTags: ["ReportType", "Report"],
        }),
    }),
});

export const {
    useGetReportsQuery,
    useGetReportFiltersQuery,
    useGetAdminReportsQuery,
    useGetAdminReportQuery,
    useCreateReportMutation,
    useUpdateReportMutation,
    useDeleteReportMutation,
    useUploadReportPdfMutation,
    useDiscardReportPdfMutation,
    useCreateReportTypeMutation,
    useUpdateReportTypeMutation,
    useDeleteReportTypeMutation,
} = reportApi;

const apiBase = () => process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:4000/api";
/** Opens the report PDF in the browser's own reader. */
export const reportViewUrl = (slug: string) => `${apiBase()}/reports/item/${slug}/view`;
/** Downloads the report PDF (open-access reports only). */
export const reportDownloadUrl = (slug: string) => `${apiBase()}/reports/item/${slug}/download`;
