/**
 * Section pages with the admin-managed content applied.
 *
 * Pages edited in the admin (Services and Geological Research) live in the `service_pages` table. This reads them
 * from the API and lays them over the built-in content in gie-sections.ts, page by page. If the
 * API is unreachable, or a page has no row yet, the built-in content is shown as before.
 */
import { GIE_SECTIONS, type Section, type SectionImage, type SectionPageContent } from "@/lib/gie-sections";
import { sectionHeaderImage } from "@/lib/page-header-images";
import type { ServicePage } from "@/redux/types/servicePage";
import { resolveSiteImage } from "@/utils/fileUrl";

const resolveImage = <T extends SectionImage | null | undefined>(img: T): T =>
    (img ? { ...img, src: resolveSiteImage(img.src) } : img) as T;

async function fetchSectionRows(sectionKey: Section["key"]): Promise<ServicePage[]> {
    // Server-side: in Docker, INTERNAL_API_URL reaches the backend directly.
    const base = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_BASE_URL;
    if (!base) return [];
    try {
        const res = await fetch(`${base}/service-pages?section=${sectionKey}`, {
            // Not cached, so a saved edit shows on the next page load.
            cache: "no-store",
            signal: AbortSignal.timeout(4000),
        });
        if (!res.ok) return [];
        const json = (await res.json()) as { data?: ServicePage[] };
        return json.data ?? [];
    } catch {
        return [];
    }
}

const withFallback = (value: string | undefined, fallback: string) => (value && value.trim() ? value : fallback);

/** A page with saved (or, in the admin preview, unsaved) content laid over it. */
export function applyServicePage(
    page: SectionPageContent,
    row: Pick<ServicePage, "title" | "summary" | "content">,
): SectionPageContent {
    const c = row.content;
    const d = c.details;
    return {
        slug: page.slug,
        headerImage: c.headerImage?.src ? resolveSiteImage(c.headerImage.src) : undefined,
        title: { en: row.title.en, am: withFallback(row.title.am, row.title.en) },
        summary: { en: row.summary.en, am: withFallback(row.summary.am, row.summary.en) },
        intro: c.intro,
        highlightsTitle: c.highlightsTitle,
        highlights: c.highlights,
        research: c.research
            ? {
                  ...c.research,
                  mapFeature: c.research.mapFeature
                      ? { ...c.research.mapFeature, image: resolveImage(c.research.mapFeature.image) }
                      : undefined,
                  coverage: c.research.coverage
                      ? { ...c.research.coverage, image: resolveImage(c.research.coverage.image) }
                      : undefined,
              }
            : undefined,
        details: d
            ? {
                  ...d,
                  gallery: d.gallery?.map(resolveImage),
                  sideList: d.sideList
                      ? { ...d.sideList, image: resolveImage(d.sideList.image ?? undefined) }
                      : undefined,
                  introFigure: d.introFigure?.src ? resolveImage(d.introFigure) : undefined,
                  callout: d.callout ? { ...d.callout, image: resolveImage(d.callout.image) } : undefined,
                  band: d.band ? { image: resolveImage(d.band.image) } : undefined,
              }
            : undefined,
    };
}

/** The photo a page's title shows when none is uploaded for it (for the admin editors). */
export function defaultSectionHeaderImage(
    sectionKey: Section["key"],
    slug: string,
    row: Pick<ServicePage, "title" | "summary" | "content">,
): string {
    const section = GIE_SECTIONS[sectionKey];
    const withoutUpload = { ...row, content: { ...row.content, headerImage: undefined } };
    const pages = section.pages.map((p) => (p.slug === slug ? applyServicePage(p, withoutUpload) : p));
    return sectionHeaderImage({ ...section, pages }, slug);
}

/** The section, with every page that has a saved row replaced by that row. */
export async function getLiveSection(sectionKey: Section["key"]): Promise<Section> {
    const section = GIE_SECTIONS[sectionKey];
    // Services and Geological Research are managed from the admin; Products pages are not.
    if (sectionKey !== "services" && sectionKey !== "research") return section;
    const rows = await fetchSectionRows(sectionKey);
    if (!rows.length) return section;
    const bySlug = new Map(rows.map((r) => [r.slug, r]));
    return {
        ...section,
        pages: section.pages.map((p) => {
            const row = bySlug.get(p.slug);
            return row ? applyServicePage(p, row) : p;
        }),
    };
}

export async function getLiveSectionPage(sectionKey: Section["key"], slug: string) {
    const section = await getLiveSection(sectionKey);
    const page = section.pages.find((p) => p.slug === slug);
    return page ? { section, page } : null;
}
