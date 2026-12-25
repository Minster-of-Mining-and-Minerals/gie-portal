export type MapAccess = "open_access" | "online_only";
export type MapStyle = "geology" | "hydro" | "hazard" | "geophys" | "geochem" | "mineral";

export type MapType = {
    type_id: string;
    slug: string;
    name: string;
    name_am: string | null;
    description: string | null;
    description_am: string | null;
    style: MapStyle;
    sort_order: number;
    map_count?: number;
};

/** A published map as the public API returns it. */
export type GeoMap = {
    map_id: string;
    slug: string;
    title: string;
    title_am: string | null;
    type_id: string | null;
    type: MapType | null;
    scale: string | null;
    coverage: string | null;
    coverage_am: string | null;
    edition: string | null;
    access_mode: MapAccess;
    thumb_path: string | null;
    sort_order: number;
    has_pdf: boolean;
    published_at: string | null;
};

/** A map as the admin API returns it, drafts included. */
export type AdminGeoMap = Omit<GeoMap, "has_pdf"> & {
    thumb_attachment_id: string | null;
    pdf_file: string | null;
    pdf_name: string | null;
    pdf_size: number | null;
    is_sheet_index: boolean;
    is_published: boolean;
    views_count: number;
    downloads_count: number;
    updated_at: string;
    editor?: { full_name: string | null } | null;
};

export type GeoMapPayload = {
    title: string;
    title_am: string;
    slug: string;
    type_id: string;
    scale: string;
    coverage: string;
    coverage_am: string;
    edition: string;
    access_mode: MapAccess;
    thumb_attachment_id: string;
    pdf_file: string;
    pdf_name: string;
    pdf_size: number | null;
    is_sheet_index: boolean;
    is_published: boolean;
    sort_order: number;
};

export type MapTypePayload = {
    name: string;
    name_am: string;
    description: string;
    description_am: string;
    style: MapStyle;
    sort_order: number;
};

export type MapTypeList = {
    data: MapType[];
    total: number;
    sheet_index: { slug: string; title: string; title_am: string | null; access_mode: MapAccess } | null;
};
