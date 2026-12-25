import { baseApi } from "../baseApi";
import type {
    AdminPublication,
    PublicationCategory,
    PublicationList,
    PublicationPayload,
    PublicationQuery,
} from "../types/publication";

/** Publications library: public browsing, and the admin's titles, PDFs and series. */
export const publicationApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getPublications: builder.query<PublicationList, PublicationQuery>({
            query: (params) => ({ url: "/publications", params }),
            providesTags: ["Publication"],
        }),

        getPublicationCategories: builder.query<{ data: PublicationCategory[]; total: number }, void>({
            query: () => "/publications/categories",
            providesTags: ["PublicationCategory"],
        }),

        getAdminPublications: builder.query<AdminPublication[], void>({
            query: () => "/publications/admin/all",
            transformResponse: (r: { data?: AdminPublication[] }) => r.data ?? [],
            providesTags: ["Publication"],
        }),

        getAdminPublication: builder.query<AdminPublication, string>({
            query: (id) => `/publications/admin/${id}`,
            transformResponse: (r: { data: AdminPublication }) => r.data,
            providesTags: (_r, _e, id) => [{ type: "Publication", id }],
        }),

        createPublication: builder.mutation<AdminPublication, PublicationPayload>({
            query: (body) => ({ url: "/publications", method: "POST", body }),
            transformResponse: (r: { data: AdminPublication }) => r.data,
            invalidatesTags: ["Publication", "PublicationCategory"],
        }),

        updatePublication: builder.mutation<AdminPublication, { id: string; data: PublicationPayload }>({
            query: ({ id, data }) => ({ url: `/publications/${id}`, method: "PUT", body: data }),
            transformResponse: (r: { data: AdminPublication }) => r.data,
            invalidatesTags: (_r, _e, { id }) => ["Publication", "PublicationCategory", { type: "Publication", id }],
        }),

        deletePublication: builder.mutation<void, string>({
            query: (id) => ({ url: `/publications/${id}`, method: "DELETE" }),
            invalidatesTags: ["Publication", "PublicationCategory"],
        }),

        uploadPublicationPdf: builder.mutation<{ file: { pdf_file: string; pdf_name: string; pdf_size: number } }, File>({
            query: (file) => {
                const body = new FormData();
                body.append("file", file);
                return { url: "/publications/upload-pdf", method: "POST", body };
            },
        }),

        discardPublicationPdf: builder.mutation<void, string>({
            query: (file) => ({ url: `/publications/upload-pdf/${file}`, method: "DELETE" }),
        }),

        createPublicationCategory: builder.mutation<PublicationCategory, { name: string; name_am: string; sort_order: number }>({
            query: (body) => ({ url: "/publications/categories", method: "POST", body }),
            invalidatesTags: ["PublicationCategory"],
        }),

        updatePublicationCategory: builder.mutation<
            PublicationCategory,
            { id: string; data: { name: string; name_am: string; sort_order: number } }
        >({
            query: ({ id, data }) => ({ url: `/publications/categories/${id}`, method: "PUT", body: data }),
            invalidatesTags: ["PublicationCategory", "Publication"],
        }),

        deletePublicationCategory: builder.mutation<void, string>({
            query: (id) => ({ url: `/publications/categories/${id}`, method: "DELETE" }),
            invalidatesTags: ["PublicationCategory", "Publication"],
        }),
    }),
});

export const {
    useGetPublicationsQuery,
    useGetPublicationCategoriesQuery,
    useGetAdminPublicationsQuery,
    useGetAdminPublicationQuery,
    useCreatePublicationMutation,
    useUpdatePublicationMutation,
    useDeletePublicationMutation,
    useUploadPublicationPdfMutation,
    useDiscardPublicationPdfMutation,
    useCreatePublicationCategoryMutation,
    useUpdatePublicationCategoryMutation,
    useDeletePublicationCategoryMutation,
} = publicationApi;

const apiBase = () => process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:4000/api";
/** Opens the PDF in the browser's own reader. */
export const publicationViewUrl = (slug: string) => `${apiBase()}/publications/item/${slug}/view`;
/** Downloads the PDF (open-access titles only). */
export const publicationDownloadUrl = (slug: string) => `${apiBase()}/publications/item/${slug}/download`;
