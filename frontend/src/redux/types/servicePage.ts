import type { HeaderImage } from "./pageHeader";
import type { ResearchDetails, SectionDetails, SectionImage } from "@/lib/gie-sections";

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

/** A map image on a research page, with its size in pixels (needed to lay it out without a jump). */
export type ResearchPageImage = ServicePageImage & { width: number; height: number };

export type ResearchPageDetails = Omit<ResearchDetails, "mapFeature" | "coverage"> & {
    mapFeature?: Omit<NonNullable<ResearchDetails["mapFeature"]>, "image"> & { image: ResearchPageImage };
    coverage?: Omit<NonNullable<ResearchDetails["coverage"]>, "image"> & { image: ResearchPageImage };
};

export type ServicePageBody = {
    /** Uploaded photo shown through the page title; without one, a photo is chosen from the page. */
    headerImage?: HeaderImage;
    intro: string[];
    highlightsTitle: string;
    highlights: { title: string; text: string }[];
    /** Service pages. */
    details?: ServicePageDetails;
    /** Geological Research pages (section "research"). */
    research?: ResearchPageDetails;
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
