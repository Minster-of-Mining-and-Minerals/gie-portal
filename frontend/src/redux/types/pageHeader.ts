import type { Bilingual } from "./servicePage";

/** Admin-edited title and description in the header of one public page. */
export type PageHeaderRow = {
    page_key: string;
    title: Bilingual;
    summary: Bilingual;
    sort_order: number;
    updated_at: string;
    editor?: { full_name: string } | null;
};

export type UpdatePageHeaderPayload = { title: Bilingual; summary: Bilingual };
