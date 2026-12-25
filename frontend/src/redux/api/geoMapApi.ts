import { baseApi } from "../baseApi";
import type { AdminGeoMap, GeoMap, GeoMapPayload, MapType, MapTypeList, MapTypePayload } from "../types/geoMap";

/** Geological maps catalogue: public browsing, and the admin's maps, PDFs and map types. */
export const geoMapApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getMaps: builder.query<GeoMap[], { type?: string; search?: string }>({
            query: (params) => ({ url: "/maps", params }),
            transformResponse: (r: { data?: GeoMap[] }) => r.data ?? [],
            providesTags: ["GeoMap"],
        }),

        getMapTypes: builder.query<MapTypeList, void>({
            query: () => "/maps/types",
            providesTags: ["MapType", "GeoMap"],
        }),

        getAdminMaps: builder.query<AdminGeoMap[], void>({
            query: () => "/maps/admin/all",
            transformResponse: (r: { data?: AdminGeoMap[] }) => r.data ?? [],
            providesTags: ["GeoMap"],
        }),

        getAdminMap: builder.query<AdminGeoMap, string>({
            query: (id) => `/maps/admin/${id}`,
            transformResponse: (r: { data: AdminGeoMap }) => r.data,
            providesTags: (_r, _e, id) => [{ type: "GeoMap", id }],
        }),

        createMap: builder.mutation<AdminGeoMap, GeoMapPayload>({
            query: (body) => ({ url: "/maps", method: "POST", body }),
            transformResponse: (r: { data: AdminGeoMap }) => r.data,
            invalidatesTags: ["GeoMap"],
        }),

        updateMap: builder.mutation<AdminGeoMap, { id: string; data: GeoMapPayload }>({
            query: ({ id, data }) => ({ url: `/maps/${id}`, method: "PUT", body: data }),
            transformResponse: (r: { data: AdminGeoMap }) => r.data,
            invalidatesTags: (_r, _e, { id }) => ["GeoMap", { type: "GeoMap", id }],
        }),

        deleteMap: builder.mutation<void, string>({
            query: (id) => ({ url: `/maps/${id}`, method: "DELETE" }),
            invalidatesTags: ["GeoMap"],
        }),

        uploadMapPdf: builder.mutation<{ file: { pdf_file: string; pdf_name: string; pdf_size: number } }, File>({
            query: (file) => {
                const body = new FormData();
                body.append("file", file);
                return { url: "/maps/upload-pdf", method: "POST", body };
            },
        }),

        discardMapPdf: builder.mutation<void, string>({
            query: (file) => ({ url: `/maps/upload-pdf/${file}`, method: "DELETE" }),
        }),

        createMapType: builder.mutation<MapType, MapTypePayload>({
            query: (body) => ({ url: "/maps/types", method: "POST", body }),
            invalidatesTags: ["MapType"],
        }),

        updateMapType: builder.mutation<MapType, { id: string; data: MapTypePayload }>({
            query: ({ id, data }) => ({ url: `/maps/types/${id}`, method: "PUT", body: data }),
            invalidatesTags: ["MapType", "GeoMap"],
        }),

        deleteMapType: builder.mutation<void, string>({
            query: (id) => ({ url: `/maps/types/${id}`, method: "DELETE" }),
            invalidatesTags: ["MapType", "GeoMap"],
        }),
    }),
});

export const {
    useGetMapsQuery,
    useGetMapTypesQuery,
    useGetAdminMapsQuery,
    useGetAdminMapQuery,
    useCreateMapMutation,
    useUpdateMapMutation,
    useDeleteMapMutation,
    useUploadMapPdfMutation,
    useDiscardMapPdfMutation,
    useCreateMapTypeMutation,
    useUpdateMapTypeMutation,
    useDeleteMapTypeMutation,
} = geoMapApi;

const apiBase = () => process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:4000/api";
/** Opens the map PDF in the browser's own reader. */
export const mapViewUrl = (slug: string) => `${apiBase()}/maps/item/${slug}/view`;
/** Downloads the map PDF (open-access maps only). */
export const mapDownloadUrl = (slug: string) => `${apiBase()}/maps/item/${slug}/download`;
