"use client";

import { useState } from "react";
import { BookOpen, Check, ChevronLeft, Copy, Download, FileText, Lock } from "lucide-react";
import { Link } from "@/i18n/navigation";
import EmbeddedPdfReader from "@/components/common/EmbeddedPdfReader";
import { publicationDownloadUrl, publicationViewUrl } from "@/redux/api/publicationApi";
import type { Publication } from "@/redux/types/publication";
import type { Locale } from "@/lib/gie-sections";
import PublicationCover from "./PublicationCover";

export type PublicationDetail = Publication & { pdf_size: number | null };

const T = {
    back: { en: "All publications", am: "ሁሉም ህትመቶች" },
    read: { en: "Read now", am: "አሁን ያንብቡ" },
    download: { en: "Download PDF", am: "PDF አውርድ" },
    readOnly: { en: "Read online only: this title can't be downloaded.", am: "በመስመር ላይ ብቻ የሚነበብ፤ ማውረድ አይቻልም።" },
    notOnline: { en: "Not online yet", am: "እስካሁን በመስመር ላይ የለም" },
    notOnlineText: {
        en: "The digital copy of this publication hasn't been added yet. Check back later.",
        am: "የዚህ ህትመት ዲጂታል ቅጂ እስካሁን አልተጨመረም። ቆይተው ይመልከቱ።",
    },
    reader: { en: "Read the publication", am: "ህትመቱን ያንብቡ" },
    details: { en: "Details", am: "ዝርዝሮች" },
    series: { en: "Series", am: "ተከታታይ" },
    year: { en: "Year", am: "ዓመት" },
    pages: { en: "Pages", am: "ገጾች" },
    pagesShort: { en: "pages", am: "ገጾች" },
    language: { en: "Language", am: "ቋንቋ" },
    reference: { en: "Reference", am: "ማጣቀሻ" },
    authors: { en: "Authors", am: "ደራሲዎች" },
    english: { en: "English", am: "እንግሊዝኛ" },
    amharic: { en: "Amharic", am: "አማርኛ" },
    bilingual: { en: "English and Amharic", am: "እንግሊዝኛና አማርኛ" },
    cite: { en: "How to cite", am: "እንዴት እንደሚጠቀስ" },
    copy: { en: "Copy", am: "ቅዳ" },
    copied: { en: "Copied", am: "ተቀድቷል" },
    copyFailed: { en: "Select the text to copy it", am: "ለመቅዳት ጽሑፉን ይምረጡ" },
    related: { en: "More from this series", am: "ከዚህ ተከታታይ ተጨማሪ" },
} as const;

const INSTITUTE = "Geological Institute of Ethiopia";
const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-golden-dark";
const sizeText = (n: number | null) => (n == null ? "" : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** A citation built from the title's own fields; missing parts are left out. */
function citation(p: Publication) {
    const year = p.year ? `(${p.year})` : "(n.d.)";
    const lead = p.authors ? `${p.authors} ${year}.` : `${INSTITUTE} ${year}.`;
    const tail = [p.authors ? INSTITUTE : "", p.category?.name ?? "", p.reference_number ? `Ref. ${p.reference_number}` : ""].filter(Boolean).join(", ");
    return `${lead} ${p.title.replace(/\.$/, "")}.${tail ? ` ${tail}.` : ""} Addis Ababa.`;
}

/** One publication: cover, summary and actions, the reader inside the page, details, citation and the rest of the series. */
export default function PublicationDetailView({ publication: p, related, lang }: { publication: PublicationDetail; related: Publication[]; lang: Locale }) {
    const t = (k: keyof typeof T) => T[k][lang];
    const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");

    const title = (lang === "am" && p.title_am) || p.title;
    const summary = (lang === "am" && p.summary_am) || p.summary;
    const series = p.category ? (lang === "am" && p.category.name_am) || p.category.name : null;
    const languageName = p.language === "am" ? t("amharic") : p.language === "en/am" ? t("bilingual") : t("english");
    const canDownload = p.has_pdf && p.access_mode === "open_access";
    const cite = citation(p);

    const facts = (
        [
            [t("series"), series],
            [t("year"), p.year],
            [t("pages"), p.page_count],
            [t("language"), languageName],
            [t("reference"), p.reference_number],
            [t("authors"), p.authors],
        ] as [string, string | number | null][]
    ).filter(([, v]) => v);

    const copyCite = async () => {
        try {
            await navigator.clipboard.writeText(cite);
            setCopy("done");
        } catch {
            setCopy("failed");
        }
        setTimeout(() => setCopy("idle"), 2500);
    };

    return (
        <div className="mx-auto flex max-w-7xl flex-col gap-10 px-6 pb-20 pt-8 md:pt-10">
            <Link href="/products/publications" className={`inline-flex w-fit items-center gap-1 rounded text-sm font-semibold text-slate-700 hover:text-golden-dark ${focus}`}>
                <ChevronLeft className="h-4 w-4" aria-hidden />
                {t("back")}
            </Link>

            {/* Cover, summary and actions */}
            <section aria-label={title} className="grid gap-7 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-[170px_minmax(0,1fr)] md:grid-cols-[210px_minmax(0,1fr)] md:gap-10 md:p-8">
                <div className="w-40 sm:w-full">
                    <PublicationCover title={title} seriesName={series} seriesOrder={p.category?.sort_order} coverPath={p.cover_path} priority />
                </div>
                <div className="flex min-w-0 flex-col gap-4">
                    {series ? <span className="text-sm font-semibold text-golden-dark">{series}</span> : null}
                    <p className="text-sm text-slate-500">
                        {[p.authors, p.year, p.page_count ? `${p.page_count} ${t("pagesShort")}` : null, languageName].filter(Boolean).join(" · ")}
                    </p>
                    {summary ? <p className="max-w-[720px] whitespace-pre-line text-[17px] leading-[1.7] text-slate-700">{summary}</p> : null}
                    <div className="mt-1 flex flex-wrap items-center gap-2.5">
                        {p.has_pdf ? (
                            <a
                                href="#reader"
                                className={`inline-flex min-h-11 items-center gap-2 rounded-lg bg-earth-dark px-5 text-sm font-semibold text-white transition-colors hover:bg-earth ${focus}`}
                            >
                                <BookOpen className="h-4 w-4" aria-hidden />
                                {t("read")}
                            </a>
                        ) : null}
                        {canDownload ? (
                            <a
                                href={publicationDownloadUrl(p.slug)}
                                className={`inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-900 transition-colors hover:border-golden-dark ${focus}`}
                            >
                                <Download className="h-4 w-4 text-golden-dark" aria-hidden />
                                {t("download")}
                                {p.pdf_size ? <span className="font-normal text-slate-500">· {sizeText(p.pdf_size)}</span> : null}
                            </a>
                        ) : null}
                    </div>
                    {p.has_pdf && !canDownload ? (
                        <p className="flex items-start gap-2 text-[13px] text-slate-600">
                            <Lock className="mt-0.5 h-[15px] w-[15px] flex-none text-slate-500" aria-hidden />
                            {t("readOnly")}
                        </p>
                    ) : null}
                </div>
            </section>

            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
                <section id="reader" aria-label={t("reader")} className="min-w-0 scroll-mt-28">
                    {p.has_pdf ? (
                        <EmbeddedPdfReader title={title} viewUrl={publicationViewUrl(p.slug)} downloadUrl={canDownload ? publicationDownloadUrl(p.slug) : null} lang={lang} />
                    ) : (
                        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                            <FileText className="h-8 w-8 text-slate-400" aria-hidden />
                            <p className="font-semibold text-slate-900">{t("notOnline")}</p>
                            <p className="max-w-md text-sm text-slate-600">{t("notOnlineText")}</p>
                        </div>
                    )}
                </section>

                <aside className="flex flex-col gap-5 lg:sticky lg:top-28">
                    <section aria-labelledby="pub-details" className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
                        <h2 id="pub-details" className="pb-2 text-[15px] font-bold text-earth-dark">
                            {t("details")}
                        </h2>
                        <dl className="divide-y divide-slate-100 text-sm">
                            {facts.map(([k, v]) => (
                                <div key={k} className="flex items-start justify-between gap-4 py-2.5">
                                    <dt className="flex-none text-slate-500">{k}</dt>
                                    <dd className="text-right font-semibold text-slate-900">{v}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>

                    <section aria-labelledby="pub-cite" className="rounded-2xl border border-[#EADCC4] bg-secondary px-5 py-4">
                        <div className="flex items-center justify-between gap-3">
                            <h2 id="pub-cite" className="text-[15px] font-bold text-earth-dark">
                                {t("cite")}
                            </h2>
                            <button
                                type="button"
                                onClick={copyCite}
                                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700 hover:border-golden-dark ${focus}`}
                            >
                                {copy === "done" ? <Check className="h-3.5 w-3.5 text-golden-dark" aria-hidden /> : <Copy className="h-3.5 w-3.5 text-golden-dark" aria-hidden />}
                                {copy === "done" ? t("copied") : t("copy")}
                            </button>
                        </div>
                        <p className="mt-2.5 select-all text-sm leading-relaxed text-slate-600">{cite}</p>
                        <p className="sr-only" aria-live="polite">
                            {copy === "done" ? t("copied") : copy === "failed" ? t("copyFailed") : ""}
                        </p>
                        {copy === "failed" ? <p className="mt-2 text-[13px] text-slate-500">{t("copyFailed")}</p> : null}
                    </section>
                </aside>
            </div>

            {related.length ? (
                <section aria-labelledby="pub-related" className="flex flex-col gap-4">
                    <h2 id="pub-related" className="text-2xl font-bold text-earth-dark">
                        {t("related")}
                    </h2>
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {related.map((x) => {
                            const xTitle = (lang === "am" && x.title_am) || x.title;
                            return (
                                <li key={x.publication_id}>
                                    <Link
                                        href={`/products/publications/${x.slug}`}
                                        className={`flex h-full items-start gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-golden-dark ${focus}`}
                                    >
                                        <span className="w-16 flex-none">
                                            <PublicationCover title={xTitle} seriesName={series} seriesOrder={x.category?.sort_order} coverPath={x.cover_path} variant="thumb" />
                                        </span>
                                        <span className="flex min-w-0 flex-col gap-1">
                                            <span className="text-[15px] font-semibold leading-snug text-slate-900">{xTitle}</span>
                                            {x.year ? <span className="text-[13px] text-slate-500">{x.year}</span> : null}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ) : null}
        </div>
    );
}
