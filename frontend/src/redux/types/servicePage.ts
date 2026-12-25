import type { SectionDetails, SectionImage } from "@/lib/gie-sections";

export type Bilingual = { en: string; am: string };

/** An image on a service page. `src` is a site path ("/services/...") or an upload ("uploads/..."). */
export type ServicePageImage = SectionImage & { attachment_id?: string };

export type ServicePageDetails = Omit<SectionDetails, "gallery" | "sideList" | "introFigure" | "callout" | "band"> & {
    gallery?: ServicePageImage[];
    sideList?: { title: string; items: string[]; image?: ServicePageImage | null };
    introFigure?: ServicePageImage & { caption?: string };
    callout?: Omit<NonNullable<SectionDetails["callout"]>, "image"> & { image: ServicePageImage };
    band?: { image: ServicePageImage };
};

export type ServicePageBody = {
    intro: string[];
    highlightsTitle: string;
    highlights: { title: string; text: string }[];
    details?: ServicePageDetails;
};

export type ServicePage = {
    service_page_id: string;
    section: string;
    slug: string;
    title: Bilingual;
    summary: Bilingual;
    content: ServicePageBody;
    sort_order: number;
    updated_at: string;
    editor?: { full_name: string | null } | null;
};

export type UpdateServicePagePayload = {
    title: Bilingual;
    summary: Bilingual;
    content: ServicePageBody;
};
