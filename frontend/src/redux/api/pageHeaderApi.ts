import { baseApi } from "../baseApi";
import type { PageHeaderRow, UpdatePageHeaderPayload } from "../types/pageHeader";

/** Header text of the About, Products, News and Contact pages. Headers are edited, never created or deleted here. */
export const pageHeaderApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getPageHeaders: builder.query<PageHeaderRow[], void>({
            query: () => "/page-headers",
            transformResponse: (response: { data?: PageHeaderRow[] }) => response.data ?? [],
            providesTags: ["PageHeader"],
        }),

        updatePageHeader: builder.mutation<PageHeaderRow, { key: string; data: UpdatePageHeaderPayload }>({
            query: ({ key, data }) => ({ url: `/page-headers/${key}`, method: "PUT", body: data }),
            transformResponse: (response: { data: PageHeaderRow }) => response.data,
            invalidatesTags: ["PageHeader"],
        }),
    }),
});

export const { useGetPageHeadersQuery, useUpdatePageHeaderMutation } = pageHeaderApi;
