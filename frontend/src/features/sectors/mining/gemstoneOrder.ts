import type { Gamestone } from "@/redux/types/gamestone";

/** The order the admin chose (sort_order), newest first for ties, as the server sorts. */
export const bySortOrder = (a: Gamestone, b: Gamestone) =>
    (a.sort_order ?? 0) - (b.sort_order ?? 0) || (b.created_at ?? "").localeCompare(a.created_at ?? "");
