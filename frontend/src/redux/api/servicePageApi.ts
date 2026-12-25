import { baseApi } from "../baseApi";
import type { ServicePage, UpdateServicePagePayload } from "../types/servicePage";

/** Content of the Services section pages (/services/<slug>). Pages are edited, never created or deleted here. */
export const servicePageApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getServicePages: builder.query<ServicePage[], string | void>({
            query: (section = "services") => ({ url: "/service-pages", params: { section } }),
            transformResponse: (response: { data?: ServicePage[] }) => response.data ?? [],
            providesTags: ["ServicePage"],
        }),

        getServicePage: builder.query<ServicePage, { section: string; slug: string }>({
            query: ({ section, slug }) => `/service-pages/${section}/${slug}`,
            transformResponse: (response: { data: ServicePage }) => response.data,
            providesTags: (_r, _e, { section, slug }) => [{ type: "ServicePage", id: `${section}/${slug}` }],
        }),

        updateServicePage: builder.mutation<
            ServicePage,
            { section: string; slug: string; data: UpdateServicePagePayload }
        >({
            query: ({ section, slug, data }) => ({
                url: `/service-pages/${section}/${slug}`,
                method: "PUT",
                body: data,
            }),
            transformResponse: (response: { data: ServicePage }) => response.data,
            invalidatesTags: (_r, _e, { section, slug }) => [
                { type: "ServicePage", id: `${section}/${slug}` },
                "ServicePage",
            ],
        }),
    }),
});

export const { useGetServicePagesQuery, useGetServicePageQuery, useUpdateServicePageMutation } = servicePageApi;
