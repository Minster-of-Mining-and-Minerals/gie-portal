/**
 * Photos that show through the page title in PageHeader.
 * A photo uploaded for the header in the admin always wins. Without one, section pages use their own
 * first photo from the admin when they have one; otherwise the photo listed here for the page, then the section, then the default.
 */
import type { Section, SectionImage, SectionPageContent } from "@/lib/gie-sections";

export const HEADER_IMAGES = {
    default: "/services/geoscience-data/canyon-field.jpg",
    about: "/services/geoscience-data/canyon-field.jpg",
    services: "/services/drilling/rig-hillside.jpg",
    news: "/services/drilling/crew.jpg",
    contact: "/services/drilling/core-boxes.jpg",
} as const;

const BY_PAGE: Record<string, string> = {
    // Products
    publications: "/services/drilling/core-logging.jpg",
    "geological-maps": "/services/geoscience-data/canyon-field.jpg",
    reports: "/services/drilling/core-boxes.jpg",
    // Research departments
    "mineral-exploration": "/services/drilling/core-boxes.jpg",
    geophysics: "/services/drilling/truck-rig.jpg",
    geochemistry: "/services/laboratory/mineral-samples.jpg",
    "engineering-geology-geohazards": "/services/consultancy/volcanic-field.jpg",
};

const BY_SECTION: Record<Section["key"], string> = {
    services: HEADER_IMAGES.services,
    products: "/services/drilling/core-logging.jpg",
    research: HEADER_IMAGES.default,
};

/** The built-in photo for a header edited under Page headers, by its page_key. */
export function defaultHeaderImage(pageKey: string): string {
    if (BY_PAGE[pageKey]) return BY_PAGE[pageKey];
    if (pageKey.startsWith("contact")) return HEADER_IMAGES.contact;
    return HEADER_IMAGES[pageKey as keyof typeof HEADER_IMAGES] ?? HEADER_IMAGES.default;
}

/** CSS background for a photo title (class gie-photo-title): the photo under a brown wash of the given strength (0-1). */
export function photoTitleBackground(image: string, tint = 0.22): string {
    const wash = `rgba(57,35,20,${tint})`;
    return `linear-gradient(${wash}, ${wash}), url("${image.replace(/"/g, "%22")}")`;
}

/** The first photo a section page has: its gallery, then the other image blocks. */
export function coverOf(page: SectionPageContent): SectionImage | undefined {
    const d = page.details;
    if (!d) return undefined;
    return [d.gallery?.[0], d.band?.image, d.introFigure, d.sideList?.image ?? undefined, d.callout?.image].find(
        (img): img is SectionImage => !!img?.src,
    );
}

/** Photo for a section page's header. Maps (PNG on white) are skipped: they don't read inside letters. */
export function sectionHeaderImage(section: Section, slug: string): string {
    const page = section.pages.find((p) => p.slug === slug);
    if (page?.headerImage) return page.headerImage;
    const cover = page ? coverOf(page) : undefined;
    if (cover && !/\.png($|\?)/i.test(cover.src)) return cover.src;
    return BY_PAGE[slug] ?? BY_SECTION[section.key] ?? HEADER_IMAGES.default;
}
