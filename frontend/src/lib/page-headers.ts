/**
 * Header text and title photo of the About, Products, News and Contact pages.
 *
 * Edited in the admin under Website pages → Page headers and stored in the `page_headers` table.
 * Each page passes its built-in wording as the fallback, which is shown if the API is unreachable,
 * the header has no row, or a field is empty (an empty Amharic field shows the English text).
 */
import { GIE_SECTIONS, type Locale, type Section } from "@/lib/gie-sections";
import type { PageHeaderRow } from "@/redux/types/pageHeader";
import { resolveSiteImage } from "@/utils/fileUrl";

export type PageHeaderKey =
    | "about"
    | "publications"
    | "geological-maps"
    | "reports"
    | "news"
    | "contact"
    | "contact-regional-offices"
    | "contact-tenders-and-vacancies";

/** `image` is the uploaded title photo; without one the page shows its built-in photo. */
export type HeaderText = { title: string; description: string; image?: string };

/** All saved headers, keyed by page. Server-side only; not cached, so a saved edit shows on the next page load. */
export async function getPageHeaders(): Promise<Partial<Record<PageHeaderKey, PageHeaderRow>>> {
    // In Docker, INTERNAL_API_URL reaches the backend directly.
    const base = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_BASE_URL;
    if (!base) return {};
    try {
        const res = await fetch(`${base}/page-headers`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
        if (!res.ok) return {};
        const json = (await res.json()) as { data?: PageHeaderRow[] };
        return Object.fromEntries((json.data ?? []).map((row) => [row.page_key, row]));
    } catch {
        return {};
    }
}

const pick = (value: { en?: string; am?: string } | undefined, lang: Locale, fallback: string) =>
    value?.[lang]?.trim() || value?.en?.trim() || fallback;

/** The text to show: saved text in the page's language, else the saved English, else the built-in wording. */
export function headerText(row: PageHeaderRow | undefined, lang: Locale, fallback: HeaderText): HeaderText {
    return {
        title: pick(row?.title, lang, fallback.title),
        description: pick(row?.summary, lang, fallback.description),
        image: row?.image?.src ? resolveSiteImage(row.image.src) : fallback.image,
    };
}

/** Saved header for one page, merged with its built-in wording. */
export async function getPageHeader(key: PageHeaderKey, lang: Locale, fallback: HeaderText): Promise<HeaderText> {
    const rows = await getPageHeaders();
    return headerText(rows[key], lang, fallback);
}

/**
 * The Products section with each page's saved header title, description and photo applied, so the
 * section tabs and the breadcrumb use the same wording as the page headers.
 */
export async function getProductsSection(): Promise<Section> {
    const rows = await getPageHeaders();
    const section = GIE_SECTIONS.products;
    return {
        ...section,
        pages: section.pages.map((page) => {
            const row = rows[page.slug as PageHeaderKey];
            if (!row) return page;
            const text = (lang: Locale) => headerText(row, lang, { title: page.title[lang], description: page.summary[lang] });
            const en = text("en");
            const am = text("am");
            return { ...page, title: { en: en.title, am: am.title }, summary: { en: en.description, am: am.description }, headerImage: en.image };
        }),
    };
}
