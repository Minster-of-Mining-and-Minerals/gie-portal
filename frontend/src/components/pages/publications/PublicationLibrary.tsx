"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Download, Lock, Search, X } from "lucide-react";
import {
    publicationDownloadUrl,
    useGetPublicationCategoriesQuery,
    useGetPublicationsQuery,
} from "@/redux/api/publicationApi";
import type { Publication, PublicationQuery } from "@/redux/types/publication";
import type { Locale } from "@/lib/gie-sections";
import { Link } from "@/i18n/navigation";
import PublicationCover from "./PublicationCover";

const PAGE_SIZE = 12;

const T = {
    search: { en: "Search title, author or reference", am: "በርዕስ፣ በደራሲ ወይም በማጣቀሻ ይፈልጉ" },
    searchShort: { en: "Search titles", am: "ርዕስ ይፈልጉ" },
    series: { en: "Series", am: "ተከታታይ" },
    openAccess: { en: "Open access (PDF)", am: "ክፍት (PDF)" },
    onlineOnly: { en: "Read online only", am: "በመስመር ላይ ብቻ" },
    language: { en: "Language", am: "ቋንቋ" },
    english: { en: "English", am: "እንግሊዝኛ" },
    amharic: { en: "Amharic", am: "አማርኛ" },
    bilingual: { en: "English and Amharic", am: "እንግሊዝኛና አማርኛ" },
    publications: { en: "publications", am: "ህትመቶች" },
    publication: { en: "publication", am: "ህትመት" },
    sort: { en: "Sort", am: "ደርድር" },
    newest: { en: "Newest first", am: "አዲስ መጀመሪያ" },
    oldest: { en: "Oldest first", am: "የቆየ መጀመሪያ" },
    titleAz: { en: "Title A–Z", am: "በርዕስ" },
    year: { en: "Year", am: "ዓመት" },
    pages: { en: "Pages", am: "ገጾች" },
    reference: { en: "Reference", am: "ማጣቀሻ" },
    authors: { en: "Authors", am: "ደራሲዎች" },
    readOnline: { en: "Read online", am: "በመስመር ላይ አንብብ" },
    download: { en: "Download PDF", am: "PDF አውርድ" },
    noPdf: { en: "Read online only: this title has no PDF download.", am: "በመስመር ላይ ብቻ የሚነበብ፤ ለማውረድ አይቻልም።" },
    selected: { en: "Selected publication", am: "የተመረጠ ህትመት" },
    empty: { en: "No publications have been added yet.", am: "እስካሁን ህትመት አልተጨመረም።" },
    noMatch: { en: "No publications match these filters.", am: "ከማጣሪያዎቹ ጋር የሚስማማ ህትመት የለም።" },
    clear: { en: "Clear filters", am: "ማጣሪያዎችን አጽዳ" },
    loadError: { en: "The publications could not be loaded. Refresh the page to try again.", am: "ህትመቶቹ ሊጫኑ አልቻሉም። ገጹን እንደገና ይጫኑ።" },
    prev: { en: "Previous page", am: "ቀዳሚ ገጽ" },
    next: { en: "Next page", am: "ቀጣይ ገጽ" },
    pagesNav: { en: "Pages", am: "ገጾች" },
    clearSearch: { en: "Clear search", am: "ፍለጋ አጽዳ" },
} as const;

const NONE = "none"; // a series slug that never exists: every series unticked shows no results

export default function PublicationLibrary({ lang }: { lang: Locale }) {
    const t = (k: keyof typeof T) => T[k][lang];
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [hidden, setHidden] = useState<string[]>([]); // unticked series
    const [sort, setSort] = useState<NonNullable<PublicationQuery["sort"]>>("newest");
    const [page, setPage] = useState(1);
    const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
    const detailRef = useRef<HTMLElement>(null);

    useEffect(() => {
        const id = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 350);
        return () => clearTimeout(id);
    }, [searchInput]);

    const { data: catData } = useGetPublicationCategoriesQuery();
    const categories = useMemo(() => catData?.data ?? [], [catData]);

    const query: PublicationQuery = {
        sort,
        page,
        limit: PAGE_SIZE,
        ...(search ? { search } : {}),
    };
    if (hidden.length) {
        const shown = categories.filter((c) => !hidden.includes(c.slug)).map((c) => c.slug);
        query.category = shown.length ? shown.join(",") : NONE;
    }
    const { data, isLoading, isFetching, isError } = useGetPublicationsQuery(query);
    const items = data?.data ?? [];
    const total = data?.meta.total ?? 0;
    const totalPages = data?.meta.totalPages ?? 1;
    const filtered = !!search || hidden.length > 0;
    const selected = items.find((p) => p.slug === selectedSlug) ?? items[0];

    const reset = <V,>(set: (v: V) => void) => (v: V) => {
        set(v);
        setPage(1);
    };
    const clearAll = () => {
        setSearchInput("");
        setSearch("");
        setHidden([]);
        setPage(1);
    };
    const choose = (p: Publication) => {
        setSelectedSlug(p.slug);
        // Below the list on narrow screens: bring the details into view.
        if (typeof window !== "undefined" && window.matchMedia("(max-width: 1099px)").matches) {
            requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        }
    };

    const title = (p: Publication) => (lang === "am" && p.title_am) || p.title;
    const summary = (p: Publication) => (lang === "am" && p.summary_am) || p.summary;
    const seriesName = (p: Publication) => (p.category ? (lang === "am" && p.category.name_am) || p.category.name : null);
    const languageName = (l: Publication["language"]) => (l === "am" ? t("amharic") : l === "en/am" ? t("bilingual") : t("english"));

    const legend = "pb-1.5 text-sm font-bold text-earth-dark";
    const check = "h-4 w-4 flex-none accent-golden-dark";

    return (
        <div className="mx-auto max-w-7xl px-6 py-11 md:py-12">
            <div className="grid items-start gap-6 min-[1100px]:grid-cols-[260px_minmax(0,1fr)_340px]">
                {/* Filters */}
                <aside className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" aria-hidden />
                        <input
                            type="search"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder={t("searchShort")}
                            aria-label={t("search")}
                            className="h-12 w-full rounded-[10px] border border-slate-200 bg-white pl-11 pr-10 text-[15px] text-slate-900 outline-none focus:border-golden-dark focus:ring-2 focus:ring-golden-dark/20"
                        />
                        {searchInput ? (
                            <button
                                type="button"
                                onClick={() => setSearchInput("")}
                                aria-label={t("clearSearch")}
                                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        ) : null}
                    </div>

                    {categories.length ? (
                        <fieldset>
                            <legend className={legend}>{t("series")}</legend>
                            {categories.map((c) => (
                                <label key={c.category_id} className="flex cursor-pointer items-center gap-2.5 py-1.5 text-sm text-slate-700">
                                    <input
                                        type="checkbox"
                                        className={check}
                                        checked={!hidden.includes(c.slug)}
                                        onChange={(e) =>
                                            reset(setHidden)(e.target.checked ? hidden.filter((s) => s !== c.slug) : [...hidden, c.slug])
                                        }
                                    />
                                    <span className="flex-1">{(lang === "am" && c.name_am) || c.name}</span>
                                    <span className="text-xs tabular-nums text-slate-400">{c.publication_count ?? 0}</span>
                                </label>
                            ))}
                        </fieldset>
                    ) : null}

                    {filtered ? (
                        <button type="button" onClick={clearAll} className="self-start text-sm font-semibold text-golden-dark hover:underline">
                            {t("clear")}
                        </button>
                    ) : null}
                </aside>

                {/* Index */}
                <section aria-labelledby="pub-count" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3">
                    <div className="mb-1.5 flex items-center justify-between gap-3 border-b border-slate-100 px-3.5 pb-3.5 pt-2">
                        <h2 id="pub-count" className="text-base font-bold text-earth-dark" aria-live="polite">
                            {isLoading ? "…" : `${total} ${total === 1 ? t("publication") : t("publications")}`}
                        </h2>
                        <label className="flex items-center gap-2 text-sm text-slate-500">
                            <span className="sr-only">{t("sort")}</span>
                            <select
                                value={sort}
                                onChange={(e) => reset(setSort)(e.target.value as typeof sort)}
                                className="h-[38px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-golden-dark"
                            >
                                <option value="newest">{t("newest")}</option>
                                <option value="oldest">{t("oldest")}</option>
                                <option value="title">{t("titleAz")}</option>
                            </select>
                        </label>
                    </div>

                    {isError ? (
                        <p className="px-4 py-12 text-center text-[15px] text-slate-600">{t("loadError")}</p>
                    ) : isLoading ? (
                        <ul aria-hidden className="space-y-1">
                            {Array.from({ length: 6 }, (_, i) => (
                                <li key={i} className="flex animate-pulse items-center gap-3.5 px-3.5 py-3">
                                    <span className="h-[59px] w-11 flex-none rounded bg-slate-100" />
                                    <span className="flex-1 space-y-2">
                                        <span className="block h-4 w-4/5 rounded bg-slate-100" />
                                        <span className="block h-3 w-1/3 rounded bg-slate-100" />
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : items.length === 0 ? (
                        <div className="px-4 py-14 text-center">
                            <BookOpen className="mx-auto h-9 w-9 text-golden-dark/70" aria-hidden />
                            <p className="mt-3 text-[15px] text-slate-600">{filtered ? t("noMatch") : t("empty")}</p>
                            {filtered ? (
                                <button type="button" onClick={clearAll} className="mt-4 text-sm font-semibold text-golden-dark hover:underline">
                                    {t("clear")}
                                </button>
                            ) : null}
                        </div>
                    ) : (
                        <ul className={`flex flex-col gap-0.5 transition-opacity ${isFetching ? "opacity-60" : ""}`}>
                            {items.map((p) => {
                                const on = p.slug === selected?.slug;
                                return (
                                    <li key={p.publication_id}>
                                        <button
                                            type="button"
                                            onClick={() => choose(p)}
                                            aria-pressed={on}
                                            className={`flex w-full items-center gap-3.5 rounded-[10px] px-3.5 py-3 text-left transition-colors ${
                                                on ? "bg-secondary shadow-[inset_3px_0_0_#996A1F]" : "hover:bg-slate-50"
                                            }`}
                                        >
                                            <span className="w-11 flex-none">
                                                <PublicationCover
                                                    variant="thumb"
                                                    title={p.title}
                                                    seriesOrder={p.category?.sort_order}
                                                    coverPath={p.cover_path}
                                                />
                                            </span>
                                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                                <span className="text-[15px] font-semibold leading-snug text-slate-900">{title(p)}</span>
                                                <span className="text-xs text-slate-500">
                                                    {[seriesName(p), p.year].filter(Boolean).join(" · ")}
                                                </span>
                                            </span>
                                            {p.access_mode === "open_access" ? (
                                                <Download className="h-4 w-4 flex-none text-golden-dark" aria-label={t("openAccess")} />
                                            ) : (
                                                <BookOpen className="h-4 w-4 flex-none text-slate-400" aria-label={t("onlineOnly")} />
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    {totalPages > 1 ? (
                        <nav aria-label={t("pagesNav")} className="flex items-center justify-center gap-1 pb-1.5 pt-3.5">
                            <button
                                type="button"
                                disabled={page <= 1 || isFetching}
                                onClick={() => setPage(page - 1)}
                                aria-label={t("prev")}
                                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
                            >
                                <ChevronLeft className="h-[18px] w-[18px]" />
                            </button>
                            {Array.from({ length: totalPages }, (_, i) => i + 1)
                                .filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 1)
                                .map((n, i, all) => (
                                    <span key={n} className="flex items-center">
                                        {i > 0 && n - all[i - 1] > 1 ? <span className="px-1.5 text-sm text-slate-400">…</span> : null}
                                        <button
                                            type="button"
                                            onClick={() => setPage(n)}
                                            aria-current={n === page ? "page" : undefined}
                                            className={`h-[38px] min-w-[38px] rounded-lg px-2 text-sm font-semibold ${
                                                n === page ? "bg-earth-dark text-white" : "text-slate-700 hover:bg-slate-100"
                                            }`}
                                        >
                                            {n}
                                        </button>
                                    </span>
                                ))}
                            <button
                                type="button"
                                disabled={page >= totalPages || isFetching}
                                onClick={() => setPage(page + 1)}
                                aria-label={t("next")}
                                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
                            >
                                <ChevronRight className="h-[18px] w-[18px]" />
                            </button>
                        </nav>
                    ) : null}
                </section>

                {/* Details of the selected title */}
                {selected ? (
                    <article
                        ref={detailRef}
                        aria-label={t("selected")}
                        className="flex scroll-mt-24 flex-col gap-[18px] rounded-2xl border border-slate-200 bg-white p-6 min-[1100px]:sticky min-[1100px]:top-24"
                    >
                        <div className="mx-auto w-[62%] max-w-[220px]">
                            <PublicationCover
                                title={title(selected)}
                                seriesName={seriesName(selected)}
                                seriesOrder={selected.category?.sort_order}
                                coverPath={selected.cover_path}
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            {seriesName(selected) ? <span className="text-xs font-semibold text-golden-dark">{seriesName(selected)}</span> : null}
                            <h2 className="text-xl font-bold leading-snug text-earth-dark">{title(selected)}</h2>
                            {summary(selected) ? (
                                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{summary(selected)}</p>
                            ) : null}
                        </div>
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-y border-slate-200 py-3.5">
                            {(
                                [
                                    [t("year"), selected.year],
                                    [t("pages"), selected.page_count],
                                    [t("language"), languageName(selected.language)],
                                    [t("reference"), selected.reference_number],
                                    [t("authors"), selected.authors],
                                ] as const
                            )
                                .filter(([, v]) => v !== null && v !== "")
                                .map(([k, v]) => (
                                    <div key={k} className={k === t("authors") ? "col-span-2" : ""}>
                                        <dt className="text-xs text-slate-500">{k}</dt>
                                        <dd className="mt-0.5 text-sm font-semibold text-slate-900">{v}</dd>
                                    </div>
                                ))}
                        </dl>
                        {selected.access_mode === "online_only" ? (
                            <p className="flex items-start gap-2 text-[13px] text-slate-600">
                                <Lock className="mt-0.5 h-[15px] w-[15px] flex-none text-slate-500" aria-hidden />
                                {t("noPdf")}
                            </p>
                        ) : null}
                        {selected.has_pdf ? (
                            <div className="flex flex-col gap-2">
                                {/* Opens the publication's own page, with the reader */}
                                <Link
                                    href={`/products/publications/${selected.slug}#reader`}
                                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-earth-dark px-4 text-sm font-semibold text-white hover:bg-earth"
                                >
                                    <BookOpen className="h-4 w-4" aria-hidden />
                                    {t("readOnline")}
                                </Link>
                                {selected.access_mode === "open_access" ? (
                                    <a
                                        href={publicationDownloadUrl(selected.slug)}
                                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-900 hover:border-golden-dark"
                                    >
                                        <Download className="h-4 w-4 text-golden-dark" aria-hidden />
                                        {t("download")}
                                    </a>
                                ) : null}
                            </div>
                        ) : null}
                    </article>
                ) : null}
            </div>
        </div>
    );
}
