"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Archive, ChevronDown, ChevronLeft, ChevronRight, MapPin, Search, X } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useGetReportFiltersQuery, useGetReportsQuery } from "@/redux/api/reportApi";
import type { ReportListItem } from "@/redux/types/report";
import type { Locale } from "@/lib/gie-sections";
import { TypeTag, typeName } from "./reportUi";

const T = {
    intro: {
        en: "Every Institute project produces a technical report recording its methods, data and findings. Reports are held in the national geoscience archive and published here as they are digitized.",
        am: "እያንዳንዱ የኢንስቲትዩቱ ፕሮጀክት ዘዴዎቹን፣ መረጃዎቹንና ግኝቶቹን የሚመዘግብ የቴክኒክ ሪፖርት ያዘጋጃል። ሪፖርቶቹ በብሔራዊ የጂኦሳይንስ መዝገብ ቤት ይቀመጣሉ፤ ዲጂታል ሲደረጉም እዚህ ይወጣሉ።",
    },
    types: { en: "Report type", am: "የሪፖርት ዓይነት" },
    all: { en: "All reports", am: "ሁሉም ሪፖርቶች" },
    archiveTitle: { en: "The national archive", am: "ብሔራዊ መዝገብ ቤት" },
    archiveText: {
        en: "Project reports from mapping and exploration since 1968, added here as they are digitized.",
        am: "ከ1968 ጀምሮ የካርታ ሥራና የፍለጋ ፕሮጀክት ሪፖርቶች፤ ዲጂታል ሲደረጉ እዚህ ይጨመራሉ።",
    },
    search: { en: "Search reports by title, area, author or report number", am: "ሪፖርቶችን በርዕስ፣ በአካባቢ፣ በጸሐፊ ወይም በሪፖርት ቁጥር ይፈልጉ" },
    searchShort: { en: "Search reports", am: "ሪፖርት ይፈልጉ" },
    clearSearch: { en: "Clear search", am: "ፍለጋ አጽዳ" },
    region: { en: "Region", am: "ክልል" },
    allRegions: { en: "All", am: "ሁሉም" },
    sort: { en: "Sort", am: "ቅደም ተከተል" },
    newest: { en: "Newest first", am: "አዲሱ መጀመሪያ" },
    oldest: { en: "Oldest first", am: "የቆየው መጀመሪያ" },
    report: { en: "report", am: "ሪፖርት" },
    reports: { en: "reports", am: "ሪፖርቶች" },
    number: { en: "Report no.", am: "ሪፖርት ቁ." },
    full: { en: "Full report", am: "ሙሉ ሪፖርት" },
    pages: { en: "Pages", am: "ገጾች" },
    prev: { en: "Previous page", am: "ያለፈው ገጽ" },
    next: { en: "Next page", am: "ቀጣዩ ገጽ" },
    page: { en: "Page", am: "ገጽ" },
    noMatch: { en: "No reports match these filters. Clear the search or choose All reports.", am: "ከእነዚህ ምርጫዎች ጋር የሚስማማ ሪፖርት የለም። ፍለጋውን ያጽዱ ወይም ሁሉም ሪፖርቶችን ይምረጡ።" },
    showAll: { en: "Show all reports", am: "ሁሉንም ሪፖርቶች አሳይ" },
    empty: { en: "No reports have been added yet.", am: "እስካሁን ሪፖርት አልተጨመረም።" },
    loadError: { en: "The reports could not be loaded. Refresh the page to try again.", am: "ሪፖርቶቹ ሊጫኑ አልቻሉም። ገጹን እንደገና ይጫኑ።" },
} as const;

const card = "rounded-2xl border border-slate-200 bg-white";
const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-golden-dark";
const selectBox =
    "relative inline-flex h-[46px] items-center gap-2.5 rounded-[10px] border border-slate-200 bg-white pl-3.5 pr-9 text-sm text-slate-900 focus-within:border-golden-dark focus-within:ring-2 focus-within:ring-golden-dark/20";

/** Reports page (Option 1): type rail, search and filters, then the reports as abstracts that open the report page. */
export default function ReportList({ lang }: { lang: Locale }) {
    const t = (k: keyof typeof T) => T[k][lang];
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    const listTop = useRef<HTMLDivElement>(null);

    const type = params.get("type") ?? "";
    const region = params.get("region") ?? "";
    const sort = params.get("sort") === "oldest" ? "oldest" : "newest";
    const search = params.get("q") ?? "";
    const page = Math.max(1, Number(params.get("page")) || 1);

    /** Changes the URL; any change other than the page number goes back to page 1. */
    const setParams = (next: Record<string, string | number | null>, scroll = false) => {
        const q = new URLSearchParams(params.toString());
        for (const [k, v] of Object.entries(next)) {
            if (v === null || v === "" || (k === "page" && v === 1) || (k === "sort" && v === "newest")) q.delete(k);
            else q.set(k, String(v));
        }
        if (!("page" in next)) q.delete("page");
        const qs = q.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        if (scroll) listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const [searchInput, setSearchInput] = useState(search);
    const [lastSearch, setLastSearch] = useState(search);
    // Back/forward changes the query in the URL: show it in the box.
    if (search !== lastSearch) {
        setLastSearch(search);
        setSearchInput(search);
    }
    useEffect(() => {
        const value = searchInput.trim();
        if (value === search) return;
        const id = setTimeout(() => setParams({ q: value }), 350);
        return () => clearTimeout(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only the typed text starts a search
    }, [searchInput]);

    const { data: filters, isError: filtersError } = useGetReportFiltersQuery();
    const { data, isFetching, isError } = useGetReportsQuery({
        type: type || undefined,
        region: region || undefined,
        search: search || undefined,
        sort,
        page,
    });

    const types = (filters?.data ?? []).filter((ty) => (ty.report_count ?? 0) > 0);
    const regions = filters?.regions ?? [];
    const total = filters?.total ?? 0;
    const items = data?.data ?? [];
    const filtered = !!(type || region || search);

    if (filtersError || isError) {
        return (
            <div className="mx-auto max-w-7xl px-6 py-12">
                <p className={`${card} px-6 py-12 text-center text-slate-600`}>{t("loadError")}</p>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-7xl px-6 pb-20 pt-10 md:pt-11">
            <div className="grid items-start gap-11 lg:grid-cols-[270px_minmax(0,1fr)]">
                <aside className="flex flex-col gap-5 lg:sticky lg:top-28">
                    {types.length ? (
                        <nav aria-label={t("types")} className={`${card} p-4`}>
                            <p className="mb-2.5 border-b border-slate-100 px-1 pb-2.5 text-sm font-bold text-earth-dark">{t("types")}</p>
                            <ul className="flex flex-col gap-0.5">
                                {[null, ...types].map((ty) => {
                                    const on = ty ? ty.slug === type : !type;
                                    return (
                                        <li key={ty?.type_id ?? "all"}>
                                            <button
                                                type="button"
                                                aria-pressed={on}
                                                onClick={() => setParams({ type: ty?.slug ?? null })}
                                                className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm ${focus} ${
                                                    on ? "bg-secondary font-semibold text-golden-dark shadow-[inset_3px_0_0_#996A1F]" : "text-slate-700 hover:bg-slate-50"
                                                }`}
                                            >
                                                <span>{ty ? typeName(ty, lang) : t("all")}</span>
                                                <span className="text-xs tabular-nums text-slate-400">{ty ? ty.report_count : total}</span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </nav>
                    ) : null}
                    <div className="flex flex-col gap-2.5 rounded-2xl border border-[#EADCC4] bg-secondary p-5 max-lg:hidden">
                        <Archive className="h-[22px] w-[22px] text-golden-dark" aria-hidden />
                        <p className="text-[15px] font-bold text-earth-dark">{t("archiveTitle")}</p>
                        <p className="text-sm leading-relaxed text-slate-600">{t("archiveText")}</p>
                    </div>
                </aside>

                <div className="flex min-w-0 flex-col gap-5">
                    <p className="max-w-[720px] text-[17px] leading-relaxed text-slate-600">{t("intro")}</p>

                    <div className="flex flex-wrap gap-2.5">
                        <div className="relative min-w-0 flex-[1_1_320px]">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" aria-hidden />
                            <input
                                type="search"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder={t("searchShort")}
                                aria-label={t("search")}
                                className="h-[46px] w-full rounded-[10px] border border-slate-200 bg-white pl-11 pr-10 text-[15px] text-slate-900 outline-none focus:border-golden-dark focus:ring-2 focus:ring-golden-dark/20"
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
                        {regions.length ? (
                            <label className={selectBox}>
                                <span className="text-slate-500">{t("region")}</span>
                                <select
                                    value={region}
                                    onChange={(e) => setParams({ region: e.target.value || null })}
                                    className="appearance-none bg-transparent font-medium outline-none"
                                >
                                    <option value="">{t("allRegions")}</option>
                                    {regions.map((r) => (
                                        <option key={r.name} value={r.name}>
                                            {r.name}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-slate-500" aria-hidden />
                            </label>
                        ) : null}
                        <label className={selectBox}>
                            <span className="text-slate-500">{t("sort")}</span>
                            <select value={sort} onChange={(e) => setParams({ sort: e.target.value })} className="appearance-none bg-transparent font-medium outline-none">
                                <option value="newest">{t("newest")}</option>
                                <option value="oldest">{t("oldest")}</option>
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-slate-500" aria-hidden />
                        </label>
                    </div>

                    <div ref={listTop} className="scroll-mt-28">
                        <p className="mt-2 text-sm text-slate-500" aria-live="polite">
                            {data ? <b className="text-slate-900">{data.total}</b> : null} {data ? (data.total === 1 ? t("report") : t("reports")) : null}
                        </p>
                    </div>

                    {!data && isFetching ? (
                        <div aria-hidden className="flex flex-col">
                            {Array.from({ length: 3 }, (_, i) => (
                                <div key={i} className="flex flex-col gap-3 border-t border-slate-200 py-6">
                                    <div className="h-3 w-32 animate-pulse rounded bg-slate-200/80" />
                                    <div className="h-6 w-3/4 animate-pulse rounded bg-slate-200/80" />
                                    <div className="h-4 w-full max-w-[640px] animate-pulse rounded bg-slate-200/60" />
                                </div>
                            ))}
                        </div>
                    ) : items.length === 0 ? (
                        <div className={`${card} flex flex-col items-center gap-3 px-6 py-14 text-center`}>
                            <p className="text-[15px] text-slate-600">{filtered ? t("noMatch") : t("empty")}</p>
                            {filtered ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchInput("");
                                        router.replace(pathname, { scroll: false });
                                    }}
                                    className={`rounded-lg px-3 py-1.5 text-sm font-semibold text-golden-dark hover:bg-secondary ${focus}`}
                                >
                                    {t("showAll")}
                                </button>
                            ) : null}
                        </div>
                    ) : (
                        <ul className={`flex flex-col transition-opacity ${isFetching ? "opacity-60" : ""}`}>
                            {items.map((r) => (
                                <ReportItem key={r.report_id} report={r} lang={lang} />
                            ))}
                        </ul>
                    )}

                    {data && data.pages > 1 ? (
                        <nav aria-label={t("pages")} className="mt-2 flex items-center justify-center gap-1">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setParams({ page: page - 1 }, true)}
                                aria-label={t("prev")}
                                className={`inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg text-slate-700 hover:bg-white disabled:opacity-30 ${focus}`}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>
                            {pageList(page, data.pages).map((n, i) =>
                                n === null ? (
                                    <span key={`gap-${i}`} className="px-1 text-slate-400" aria-hidden>
                                        …
                                    </span>
                                ) : (
                                    <button
                                        key={n}
                                        type="button"
                                        aria-current={n === page ? "page" : undefined}
                                        aria-label={`${t("page")} ${n}`}
                                        onClick={() => setParams({ page: n }, true)}
                                        className={`inline-flex h-[38px] min-w-[38px] items-center justify-center rounded-lg px-2 text-sm font-semibold ${focus} ${
                                            n === page ? "bg-earth-dark text-white" : "text-slate-700 hover:bg-white"
                                        }`}
                                    >
                                        {n}
                                    </button>
                                ),
                            )}
                            <button
                                type="button"
                                disabled={page >= data.pages}
                                onClick={() => setParams({ page: page + 1 }, true)}
                                aria-label={t("next")}
                                className={`inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg text-slate-700 hover:bg-white disabled:opacity-30 ${focus}`}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </nav>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

/** Page numbers with gaps: 1 … 4 5 6 … 12 */
function pageList(current: number, last: number): (number | null)[] {
    const keep = new Set([1, last, current - 1, current, current + 1].filter((n) => n >= 1 && n <= last));
    const out: (number | null)[] = [];
    let prev = 0;
    for (const n of [...keep].sort((a, b) => a - b)) {
        if (n - prev > 1) out.push(null);
        out.push(n);
        prev = n;
    }
    return out;
}

function ReportItem({ report: r, lang }: { report: ReportListItem; lang: Locale }) {
    const t = (k: keyof typeof T) => T[k][lang];
    const href = `/products/reports/${r.slug}`;
    const title = (lang === "am" && r.title_am) || r.title;
    const area = (lang === "am" && r.area_am) || r.area;
    const abstract = (lang === "am" && r.abstract_am) || r.abstract;
    return (
        <li className="flex flex-col gap-2.5 border-t border-slate-200 py-6">
            <TypeTag type={r.type} lang={lang} />
            <h2 className="text-[21px] font-bold leading-snug">
                <Link href={href} className={`rounded text-earth-dark hover:text-golden-dark hover:underline hover:decoration-1 hover:underline-offset-4 ${focus}`}>
                    {title}
                </Link>
            </h2>
            {area || r.year || r.report_number ? (
                <p className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-slate-500">
                    {area ? (
                        <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                            {area}
                        </span>
                    ) : null}
                    {r.year ? <span>{r.year}</span> : null}
                    {r.report_number ? (
                        <span>
                            {t("number")} {r.report_number}
                        </span>
                    ) : null}
                </p>
            ) : null}
            {abstract ? <p className="max-w-[760px] text-[15px] leading-relaxed text-slate-600">{abstract}</p> : null}
            {/* Same destination as the title, so it is skipped by keyboard and screen readers */}
            <Link href={href} tabIndex={-1} aria-hidden className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-golden-dark hover:underline hover:underline-offset-4">
                {t("full")}
                <ChevronRight className="h-4 w-4" />
            </Link>
        </li>
    );
}
