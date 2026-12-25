export type ReportAccess = "open_access" | "online_only";
export type ReportColor = "gold" | "indigo" | "earth" | "dark" | "slate";

export type ReportType = {
    type_id: string;
    slug: string;
    name: string;
    name_am: string | null;
    description: string | null;
    description_am: string | null;
    color: ReportColor;
    sort_order: number;
    report_count?: number;
};

/** A report in the public list: the abstract is an excerpt. */
export type ReportListItem = {
    report_id: string;
    slug: string;
    title: string;
    title_am: string | null;
    type_id: string | null;
    type: ReportType | null;
    area: string | null;
    area_am: string | null;
    region: string | null;
    year: number | null;
    report_number: string | null;
    abstract: string | null;
    abstract_am: string | null;
};

/** One published report, as the detail page shows it. */
export type ReportDetail = Omit<ReportListItem, "abstract" | "abstract_am"> & {
    abstract: string | null;
    abstract_am: string | null;
    authors: string | null;
    pages: number | null;
    contents: string | null;
    access_mode: ReportAccess;
    cover_path: string | null;
    published_at: string | null;
    has_pdf: boolean;
    pdf_size: number | null;
};

export type ReportPage = { data: ReportListItem[]; total: number; page: number; pages: number };

export type ReportFilters = {
    data: ReportType[];
    regions: { name: string; report_count: number }[];
    total: number;
};

export type ReportQuery = { type?: string; region?: string; search?: string; sort?: "newest" | "oldest"; page?: number };

/** A report as the admin API returns it, drafts included. */
export type AdminReport = ReportListItem & {
    authors: string | null;
    pages: number | null;
    contents: string | null;
    access_mode: ReportAccess;
    cover_attachment_id: string | null;
    cover_path: string | null;
    pdf_file: string | null;
    pdf_name: string | null;
    pdf_size: number | null;
    is_published: boolean;
    published_at: string | null;
    views_count: number;
    downloads_count: number;
    updated_at: string;
    editor?: { full_name: string | null } | null;
};

export type ReportPayload = {
    title: string;
    title_am: string;
    slug: string;
    type_id: string;
    area: string;
    area_am: string;
    region: string;
    year: number | null;
    report_number: string;
    authors: string;
    pages: number | null;
    abstract: string;
    abstract_am: string;
    contents: string;
    access_mode: ReportAccess;
    cover_attachment_id: string;
    pdf_file: string;
    pdf_name: string;
    pdf_size: number | null;
    is_published: boolean;
};

export type ReportTypePayload = {
    name: string;
    name_am: string;
    description: string;
    description_am: string;
    color: ReportColor;
    sort_order: number;
};
