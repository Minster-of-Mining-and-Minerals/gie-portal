"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Download, Eye, Mail, Map as MapIcon, Search, X } from "lucide-react";
import { mapDownloadUrl, useGetMapTypesQuery, useGetMapsQuery } from "@/redux/api/geoMapApi";
import type { GeoMap, MapType } from "@/redux/types/geoMap";
import type { Locale } from "@/lib/gie-sections";
import MapThumb, { DrawnSheet, hashSeed } from "./MapThumb";
import MapViewer, { type ViewedMap } from "./MapViewer";

const T = {
    intro: {
        en: "The Institute's maps cover the whole of Ethiopia, from the national geological map on one sheet to detailed sheets for selected areas. Maps are available in print and as PDF.",
        am: "የኢንስቲትዩቱ ካርታዎች መላ ኢትዮጵያን ይሸፍናሉ፤ በአንድ ሉህ ከተዘጋጀው ብሔራዊ የጂኦሎጂ ካርታ እስከ ተመረጡ አካባቢዎች ዝርዝር ሉሆች ድረስ። ካርታዎቹ በህትመትና በPDF ይገኛሉ።",
    },
    search: { en: "Search maps by title, scale or area", am: "ካርታዎችን በርዕስ፣ በስኬል ወይም በአካባቢ ይፈልጉ" },
    searchShort: { en: "Search maps", am: "ካርታ ይፈልጉ" },
    clearSearch: { en: "Clear search", am: "ፍለጋ አጽዳ" },
    types: { en: "Map types", am: "የካርታ ዓይነቶች" },
    map: { en: "map", am: "ካርታ" },
    maps: { en: "maps", am: "ካርታዎች" },
    coverage: { en: "Coverage", am: "ሽፋን" },
    published: { en: "Published", am: "የታተመ" },
    view: { en: "View map", am: "ካርታውን ይመልከቱ" },
    download: { en: "Download PDF", am: "PDF አውርድ" },
    request: { en: "Not online yet. Ask the Institute for a printed copy.", am: "እስካሁን በመስመር ላይ የለም። የታተመ ቅጂ ከኢንስቲትዩቱ ይጠይቁ።" },
    results: { en: "Results for", am: "ውጤቶች ለ" },
    noMatch: { en: "No maps match your search. Try a scale such as 1:250,000 or a map name.", am: "ከፍለጋዎ ጋር የሚስማማ ካርታ የለም። እንደ 1:250,000 ያለ ስኬል ወይም የካርታ ስም ይሞክሩ።" },
    empty: { en: "No maps have been added yet.", am: "እስካሁን ካርታ አልተጨመረም።" },
    loadError: { en: "The maps could not be loaded. Refresh the page to try again.", am: "ካርታዎቹ ሊጫኑ አልቻሉም። ገጹን እንደገና ይጫኑ።" },
    indexTitle: { en: "Sheet index", am: "የሉህ ማውጫ" },
    indexText: {
        en: "Find the name and number of the sheet that covers your area before you download or order.",
        am: "ከማውረድዎ ወይም ከማዘዝዎ በፊት አካባቢዎን የሚሸፍነውን ሉህ ስምና ቁጥር ይፈልጉ።",
    },
    indexOpen: { en: "Open the index map (PDF)", am: "የማውጫ ካርታውን ይክፈቱ (PDF)" },
} as const;

const card = "rounded-[14px] border border-slate-200 bg-white";
const btnDark =
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-earth-dark px-4 text-sm font-semibold text-white transition-colors hover:bg-earth focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-golden-dark";
const btnLine =
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-900 transition-colors hover:border-golden-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-golden-dark";

export default function MapCatalogue({ lang }: { lang: Locale }) {
    const t = (k: keyof typeof T) => T[k][lang];
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [chosen, setChosen] = useState<string | null>(null);
    const [viewing, setViewing] = useState<ViewedMap | null>(null);

    useEffect(() => {
        const id = setTimeout(() => setSearch(searchInput.trim()), 350);
        return () => clearTimeout(id);
    }, [searchInput]);

    const { data: typeData, isLoading: typesLoading, isError: typesError } = useGetMapTypesQuery();
    // Only types with published maps get a tab.
    const types = useMemo(() => (typeData?.data ?? []).filter((ty) => (ty.map_count ?? 0) > 0), [typeData]);
    const active = types.find((ty) => ty.slug === chosen) ?? types[0];

    const { data: maps = [], isFetching, isError } = useGetMapsQuery(search ? { search } : { type: active?.slug }, {
        skip: !search && !active,
    });

    const name = (ty: MapType) => (lang === "am" && ty.name_am) || ty.name;
    const about = (ty: MapType) => (lang === "am" && ty.description_am) || ty.description;
    const countText = (n: number) => `${n} ${n === 1 ? t("map") : t("maps")}`;
    const scalesOf = (list: GeoMap[]) => [...new Set(list.map((m) => m.scale).filter(Boolean))].join(", ");

    const loading = typesLoading || (isFetching && maps.length === 0);

    return (
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-10 md:py-12">
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
                <p className="max-w-[680px] flex-[1_1_420px] text-[17px] leading-relaxed text-slate-600">{t("intro")}</p>
                <div className="relative w-full flex-[0_1_320px]">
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
            </div>

            {typesError ? (
                <p className={`${card} px-6 py-12 text-center text-slate-600`}>{t("loadError")}</p>
            ) : typesLoading ? (
                <div className="flex gap-2.5 overflow-hidden" aria-hidden>
                    {Array.from({ length: 5 }, (_, i) => (
                        <div key={i} className="h-[54px] w-44 flex-none animate-pulse rounded-xl bg-slate-200/70" />
                    ))}
                </div>
            ) : types.length === 0 ? (
                <p className={`${card} px-6 py-14 text-center text-[15px] text-slate-600`}>{t("empty")}</p>
            ) : (
                <>
                    <div role="group" aria-label={t("types")} className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
                        {types.map((ty) => {
                            const on = !search && ty.slug === active?.slug;
                            return (
                                <button
                                    key={ty.type_id}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={() => {
                                        setChosen(ty.slug);
                                        setSearchInput("");
                                        setSearch("");
                                    }}
                                    className={`flex flex-none items-center gap-2.5 rounded-xl py-2.5 pl-2.5 pr-3.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-golden-dark ${
                                        on ? "bg-earth-dark text-white" : "border border-slate-200 bg-white text-slate-700 hover:border-golden-dark"
                                    }`}
                                >
                                    <span className="h-8 w-11 flex-none overflow-hidden rounded-md">
                                        <DrawnSheet style={ty.style} seed={hashSeed(ty.slug)} id={`tab-${ty.slug}`} />
                                    </span>
                                    <span className="flex flex-col">
                                        <span className="whitespace-nowrap text-sm font-semibold">{name(ty).replace(/ maps$/i, "")}</span>
                                        <span className={`text-xs ${on ? "text-golden-soft" : "text-slate-500"}`}>{countText(ty.map_count ?? 0)}</span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <section aria-labelledby="maps-heading" aria-busy={isFetching} className="flex flex-col gap-6">
                        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-slate-200 pb-4">
                            <div className="flex flex-col gap-1.5">
                                <h2 id="maps-heading" className="text-[26px] font-bold text-earth-dark">
                                    {search ? `${t("results")} “${search}”` : active ? name(active) : null}
                                </h2>
                                {!search && active && about(active) ? <p className="text-[15px] text-slate-600">{about(active)}</p> : null}
                            </div>
                            <span className="text-sm text-slate-500" aria-live="polite">
                                {countText(maps.length)}
                                {!search && scalesOf(maps) ? ` · ${scalesOf(maps)}` : ""}
                            </span>
                        </div>

                        {isError ? (
                            <p className={`${card} px-6 py-12 text-center text-slate-600`}>{t("loadError")}</p>
                        ) : loading ? (
                            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-6" aria-hidden>
                                {Array.from({ length: 3 }, (_, i) => (
                                    <div key={i} className={`${card} h-[420px] animate-pulse bg-slate-100`} />
                                ))}
                            </div>
                        ) : maps.length === 0 ? (
                            <p className={`${card} px-6 py-12 text-center text-[15px] text-slate-600`}>{search ? t("noMatch") : t("empty")}</p>
                        ) : (
                            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-6">
                                {maps.map((m) => (
                                    <MapCard key={m.map_id} map={m} lang={lang} showType={!!search} t={t} onView={setViewing} />
                                ))}
                            </div>
                        )}
                    </section>
                </>
            )}

            {typeData?.sheet_index ? (
                <section aria-labelledby="sheet-index" className={`flex flex-wrap items-center gap-x-8 gap-y-5 ${card} rounded-2xl px-7 py-5`}>
                    <Image src="/services/geoscience-data/terrain-map.png" alt="" width={120} height={95} className="h-auto w-[120px] flex-none" />
                    <div className="flex flex-[1_1_320px] flex-col gap-1">
                        <h2 id="sheet-index" className="text-lg font-bold text-earth-dark">
                            {t("indexTitle")}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">{t("indexText")}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            const ix = typeData.sheet_index!;
                            setViewing({ slug: ix.slug, title: (lang === "am" && ix.title_am) || ix.title, canDownload: ix.access_mode === "open_access" });
                        }}
                        className={btnLine}
                    >
                        <MapIcon className="h-4 w-4 text-golden-dark" aria-hidden />
                        {t("indexOpen")}
                    </button>
                </section>
            ) : null}

            <MapViewer map={viewing} lang={lang} onClose={() => setViewing(null)} />
        </div>
    );
}

function MapCard({
    map: m,
    lang,
    showType,
    t,
    onView,
}: {
    map: GeoMap;
    lang: Locale;
    showType: boolean;
    t: (k: keyof typeof T) => string;
    onView: (map: ViewedMap) => void;
}) {
    const title = (lang === "am" && m.title_am) || m.title;
    const coverage = (lang === "am" && m.coverage_am) || m.coverage;
    const typeName = m.type ? (lang === "am" && m.type.name_am) || m.type.name : null;
    const facts = [
        coverage ? [t("coverage"), coverage] : null,
        m.edition ? [t("published"), m.edition] : null,
    ].filter(Boolean) as [string, string][];

    return (
        <article className={`flex flex-col overflow-hidden ${card}`}>
            <MapThumb slug={m.slug} style={m.type?.style ?? "geology"} thumbPath={m.thumb_path} />
            <div className="flex flex-1 flex-col gap-2.5 px-5 pb-5 pt-[18px]">
                <div className="flex flex-wrap items-center gap-2">
                    {m.scale ? <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-bold text-golden-dark">{m.scale}</span> : null}
                    {showType && typeName ? <span className="text-xs font-semibold text-slate-500">{typeName}</span> : null}
                </div>
                <h3 className="text-lg font-semibold leading-snug text-slate-900">{title}</h3>
                {facts.length ? (
                    <dl className="grid grid-cols-2 gap-x-5 gap-y-3">
                        {facts.map(([k, v]) => (
                            <div key={k}>
                                <dt className="text-xs text-slate-500">{k}</dt>
                                <dd className="mt-0.5 text-sm font-semibold text-slate-900">{v}</dd>
                            </div>
                        ))}
                    </dl>
                ) : null}
                <div className="mt-auto flex flex-wrap gap-2 pt-2.5">
                    {m.has_pdf ? (
                        <>
                            <button
                                type="button"
                                onClick={() => onView({ slug: m.slug, title, scale: m.scale, canDownload: m.access_mode === "open_access" })}
                                className={btnDark}
                            >
                                <Eye className="h-4 w-4" aria-hidden />
                                {t("view")}
                            </button>
                            {m.access_mode === "open_access" ? (
                                <a href={mapDownloadUrl(m.slug)} className={btnLine}>
                                    <Download className="h-4 w-4 text-golden-dark" aria-hidden />
                                    {t("download")}
                                </a>
                            ) : null}
                        </>
                    ) : (
                        <p className="flex items-start gap-2 text-[13px] leading-snug text-slate-500">
                            <Mail className="mt-0.5 h-4 w-4 flex-none text-golden-dark" aria-hidden />
                            {t("request")}
                        </p>
                    )}
                </div>
            </div>
        </article>
    );
}
