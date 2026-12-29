import type { Bilingual } from "./servicePage";

/** Uploaded photo shown through a page title. */
export type HeaderImage = { src: string; attachment_id: string };

/** Admin-edited title, description and title photo in the header of one public page. */
export type PageHeaderRow = {
    page_key: string;
    title: Bilingual;
    summary: Bilingual;
    /** null: the website's built-in photo. */
    image: HeaderImage | null;
    sort_order: number;
    updated_at: string;
    editor?: { full_name: string } | null;
};

export type UpdatePageHeaderPayload = { title: Bilingual; summary: Bilingual; image: HeaderImage | null };
