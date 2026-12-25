export type PublicationLanguage = "en" | "am" | "en/am";
export type PublicationAccess = "open_access" | "online_only";

export type PublicationCategory = {
    category_id: string;
    slug: string;
    name: string;
    name_am: string | null;
    sort_order: number;
    publication_count?: number;
};

/** A published title as the public API returns it. */
export type Publication = {
    publication_id: string;
    slug: string;
    title: string;
    title_am: string | null;
    summary: string | null;
    summary_am: string | null;
    category_id: string | null;
    category: Pick<PublicationCategory, "category_id" | "slug" | "name" | "name_am" | "sort_order"> | null;
    year: number | null;
    page_count: number | null;
    language: PublicationLanguage;
    authors: string | null;
    reference_number: string | null;
    access_mode: PublicationAccess;
    cover_path: string | null;
    has_pdf: boolean;
    published_at: string | null;
};

/** A title as the admin API returns it, drafts included. */
export type AdminPublication = Omit<Publication, "has_pdf"> & {
    cover_attachment_id: string | null;
    pdf_file: string | null;
    pdf_name: string | null;
    pdf_size: number | null;
    is_published: boolean;
    views_count: number;
    downloads_count: number;
    updated_at: string;
    editor?: { full_name: string | null } | null;
};

export type PublicationPayload = {
    title: string;
    title_am: string;
    slug: string;
    summary: string;
    summary_am: string;
    category_id: string;
    year: number | null;
    page_count: number | null;
    language: PublicationLanguage;
    authors: string;
    reference_number: string;
    access_mode: PublicationAccess;
    cover_attachment_id: string;
    pdf_file: string;
    pdf_name: string;
    pdf_size: number | null;
    is_published: boolean;
};

export type PublicationQuery = {
    search?: string;
    category?: string;
    access?: PublicationAccess;
    language?: "en" | "am";
    sort?: "newest" | "oldest" | "title";
    page?: number;
    limit?: number;
};

export type PublicationList = {
    data: Publication[];
    meta: { total: number; page: number; limit: number; totalPages: number };
};
