import { baseApi } from "../baseApi";
import {
    Gamestone,
    CreateGamestonePayload,
    UpdateGamestonePayload,
} from "../types/gamestone";

export const gamestoneApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({

        /** ---------------------------
         * GET ALL GAMESTONES
         * --------------------------- */
        getGamestones: builder.query<
            Gamestone[],
            { search?: string; parent_id?: string } | void
        >({
            query: (params) =>
                params
                    ? { url: "/gamestones", params }
                    : { url: "/gamestones" },

            transformResponse: (response: any): Gamestone[] =>
                response.data ?? [],

            providesTags: ["Gamestone"],
        }),

        /** ---------------------------
         * GET GAMESTONE BY ID
         * --------------------------- */
        getGamestoneById: builder.query<Gamestone, string>({
            query: (id) => `/gamestones/${id}`,

            transformResponse: (response: any): Gamestone =>
                response.data,

            providesTags: (_r, _e, id) => [{ type: "Gamestone", id }],
        }),

        /** ---------------------------
         * CREATE GAMESTONE
         * --------------------------- */
        createGamestone: builder.mutation<
            Gamestone,
            CreateGamestonePayload
        >({
            query: (body) => ({
                url: "/gamestones",
                method: "POST",
                body,
            }),

            transformResponse: (response: any): Gamestone =>
                response.data,

            invalidatesTags: ["Gamestone"],
        }),

        /** ---------------------------
         * UPDATE GAMESTONE
         * --------------------------- */
        updateGamestone: builder.mutation<
            Gamestone,
            { id: string; data: UpdateGamestonePayload }
        >({
            query: ({ id, data }) => ({
                url: `/gamestones/${id}`,
                method: "PUT",
                body: data,
            }),

            transformResponse: (response: any): Gamestone =>
                response.data,

            invalidatesTags: (_r, _e, { id }) => [
                { type: "Gamestone", id },
                "Gamestone",
            ],
        }),

        /** ---------------------------
         * REORDER: siblings in their new order.
         * The list updates at once and rolls back if saving fails.
         * --------------------------- */
        reorderGamestones: builder.mutation<{ message: string }, string[]>({
            query: (ids) => ({
                url: "/gamestones/reorder",
                method: "PUT",
                body: { ids },
            }),
            async onQueryStarted(ids, { dispatch, queryFulfilled }) {
                const patch = dispatch(
                    gamestoneApi.util.updateQueryData("getGamestones", undefined, (draft) => {
                        for (const g of draft) {
                            const i = ids.indexOf(g.gamestone_id);
                            if (i >= 0) g.sort_order = i;
                        }
                    })
                );
                try {
                    await queryFulfilled;
                } catch {
                    patch.undo();
                }
            },
            invalidatesTags: ["Gamestone"],
        }),

        /** ---------------------------
         * DELETE GAMESTONE (soft delete)
         * --------------------------- */
        deleteGamestone: builder.mutation<
            { message: string },
            string
        >({
            query: (id) => ({
                url: `/gamestones/${id}`,
                method: "DELETE",
            }),

            transformResponse: (response: any) => response,

            invalidatesTags: ["Gamestone"],
        }),
    }),
});

export const {
    useGetGamestonesQuery,
    useGetGamestoneByIdQuery,
    useCreateGamestoneMutation,
    useUpdateGamestoneMutation,
    useDeleteGamestoneMutation,
    useReorderGamestonesMutation,
} = gamestoneApi;