"use client";

import { useState } from "react";
import { Check, ChevronLeft, Copy, Download, Eye } from "lucide-react";
import { Link } from "@/i18n/navigation";
import PdfViewer from "@/components/common/PdfViewer";
import { reportDownloadUrl, reportViewUrl } from "@/redux/api/reportApi";
import type { ReportDetail, ReportListItem } from "@/redux/types/report";
import type { Locale } from "@/lib/gie-sections";
import { ReportCover, TypeTag, sizeText, typeName } from "./reportUi";

const T = {
    back: { en: "All reports", am: "ሁሉም ሪፖርቶች" },
    read: { en: "Read report", am: "ሪፖርቱን ያንብቡ" },
    download: { en: "Download PDF", am: "PDF አውርድ" },
    readOnly: { en: "This report can be read online but not downloaded.", am: "ይህ ሪፖርት በመስመር ላይ ይነበባል፤ ማውረድ ግን አይቻልም።" },
    notOnline: { en: "This report isn't online yet.", am: "ይህ ሪፖርት እስካሁን በመስመር ላይ የለም።" },
    type: { en: "Type", am: "ዓይነት" },
    area: { en: "Area", am: "አካባቢ" },
    region: { en: "Region", am: "ክልል" },
    year: { en: "Year", am: "ዓመት" },
    number: { en: "Report no.", am: "ሪፖርት ቁ." },
    authors: { en: "Authors", am: "ጸሐፊዎች" },
    pages: { en: "Pages", am: "ገጾች" },
    details: { en: "Report details", am: "የሪፖርቱ ዝርዝር" },
    abstract: { en: "Abstract", am: "አጭር መግለጫ" },
    contents: { en: "Contents", am: "ማውጫ" },
    cite: { en: "How to cite", am: "እንዴት እንደሚጠቀስ" },
    copy: { en: "Copy", am: "ቅዳ" },
    copied: { en: "Copied", am: "ተቀድቷል" },
    copyFailed: { en: "Select the text to copy it", am: "ለመቅዳት ጽሑፉን ይምረጡ" },
    related: { en: "More reports like this", am: "ተመሳሳይ ሪፖርቶች" },
} as const;

const INSTITUTE = "Geological Institute of Ethiopia";
const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-golden-dark";
const btnBase = `inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${focus}`;

/** A citation built from the report's own fields; parts that are missing are left out. */
function citation(r: ReportDetail, title: string) {
    const year = r.year ? `(${r.year})` : "(n.d.)";
    const lead = r.authors ? `${r.authors} ${year}.` : `${INSTITUTE} ${year}.`;
    const publisher = r.authors ? INSTITUTE : "";
    const number = r.report_number ? `Report no. ${r.report_number}` : "";
    const tail = [publisher, number].filter(Boolean).join(", ");
    return `${lead} ${title.replace(/\.$/, "")}.${tail ? ` ${tail}.` : ""} Addis Ababa.`;
}

/** Report page (Detail 3): the first page as a cover with read and download, then details, abstract, contents and citation. */
export default function ReportDetailView({ report: r, related, lang }: { report: ReportDetail; related: ReportListItem[]; lang: Locale }) {
    const t = (k: keyof typeof T) => T[k][lang];
    const [reading, setReading] = useState(false);
    const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");

    const title = (lang === "am" && r.title_am) || r.title;
    const area = (lang === "am" && r.area_am) || r.area;
    const abstract = (lang === "am" && r.abstract_am) || r.abstract;
    const paragraphs = abstract ? abstract.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) : [];
    const chapters = r.contents ? r.contents.split("\n").map((c) => c.trim()).filter(Boolean) : [];
    const cite = citation(r, r.title);
    const canDownload = r.has_pdf && r.access_mode === "open_access";

    const facts: [string, string][] = (
        [
            [t("type"), typeName(r.type, lang)],
            [t("area"), [area, r.region && r.region !== area ? r.region : null].filter(Boolean).join(", ")],
            [t("year"), r.year ? String(r.year) : ""],
            [t("number"), r.report_number ?? ""],
            [t("authors"), r.authors ?? ""],
            [t("pages"), r.pages ? String(r.pages) : ""],
        ] as [string, string][]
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
        <div className="mx-auto flex max-w-7xl flex-col gap-12 px-6 pb-20 pt-8 md:pt-10">
            <div className="flex flex-col gap-8">
                <Link href="/products/reports" className={`inline-flex w-fit items-center gap-1 rounded text-sm font-semibold text-slate-700 hover:text-golden-dark ${focus}`}>
                    <ChevronLeft className="h-4 w-4" aria-hidden />
                    {t("back")}
                </Link>

                <div className="grid items-start gap-10 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-14">
                    <div className="mx-auto flex w-full max-w-[340px] flex-col gap-2 lg:sticky lg:top-28">
                        <div className="rounded-2xl bg-slate-100 p-6">
                            <ReportCover title={title} number={r.report_number} year={r.year} coverPath={r.cover_path} lang={lang} />
                        </div>
                        {r.has_pdf ? (
                            <>
                                <button type="button" onClick={() => setReading(true)} className={`${btnBase} mt-2 bg-earth-dark text-white hover:bg-earth`}>
                                    <Eye className="h-4 w-4" aria-hidden />
                                    {t("read")}
                                </button>
                                {canDownload ? (
                                    <a href={reportDownloadUrl(r.slug)} className={`${btnBase} border border-slate-200 bg-white text-slate-900 hover:border-golden-dark`}>
                                        <Download className="h-4 w-4 text-golden-dark" aria-hidden />
                                        {t("download")}
                                        {r.pdf_size ? <span className="font-normal text-slate-500">· {sizeText(r.pdf_size)}</span> : null}
                                    </a>
                                ) : (
                                    <p className="px-1 pt-1 text-center text-[13px] text-slate-500">{t("readOnly")}</p>
                                )}
                            </>
                        ) : (
                            <p className="mt-2 rounded-lg border border-dashed border-slate-300 px-4 py-3 text-center text-sm text-slate-600">{t("notOnline")}</p>
                        )}
                    </div>

                    <div className="flex min-w-0 flex-col gap-8">
                        {facts.length ? (
                            <dl className="flex flex-wrap gap-x-9 gap-y-4 border-b border-slate-200 pb-6" aria-label={t("details")}>
                                {facts.map(([k, v]) => (
                                    <div key={k} className="min-w-0">
                                        <dt className="text-xs text-slate-500">{k}</dt>
                                        <dd className="mt-0.5 text-base font-semibold text-slate-900">{v}</dd>
                                    </div>
                                ))}
                            </dl>
                        ) : null}

                        {paragraphs.length ? (
                            <section aria-labelledby="abstract" className="flex max-w-[760px] flex-col gap-4">
                                <h2 id="abstract" className="text-2xl font-bold text-earth-dark">
                                    {t("abstract")}
                                </h2>
                                {paragraphs.map((p, i) => (
                                    <p key={i} className="whitespace-pre-line text-[17px] leading-[1.75] text-slate-700">
                                        {p}
                                    </p>
                                ))}
                            </section>
                        ) : null}

                        {chapters.length ? (
                            <section aria-labelledby="contents" className="max-w-[760px] rounded-2xl border border-[#EADCC4] bg-secondary px-6 py-5">
                                <h2 id="contents" className="text-[15px] font-bold text-earth-dark">
                                    {t("contents")}
                                </h2>
                                <ol className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                                    {chapters.map((c, i) => (
                                        <li key={i} className="text-sm text-slate-700">
                                            {c}
                                        </li>
                                    ))}
                                </ol>
                            </section>
                        ) : null}

                        <section aria-labelledby="cite" className="max-w-[720px] rounded-2xl border border-slate-200 bg-white px-6 py-5">
                            <div className="flex items-center justify-between gap-4">
                                <h2 id="cite" className="text-[15px] font-bold text-earth-dark">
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
                            <p className="mt-3 select-all text-sm leading-relaxed text-slate-600">{cite}</p>
                            <p className="sr-only" aria-live="polite">
                                {copy === "done" ? t("copied") : copy === "failed" ? t("copyFailed") : ""}
                            </p>
                            {copy === "failed" ? <p className="mt-2 text-[13px] text-slate-500">{t("copyFailed")}</p> : null}
                        </section>
                    </div>
                </div>
            </div>

            {related.length ? (
                <section aria-labelledby="related" className="flex flex-col gap-4">
                    <h2 id="related" className="text-2xl font-bold text-earth-dark">
                        {t("related")}
                    </h2>
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {related.map((x) => {
                            const xTitle = (lang === "am" && x.title_am) || x.title;
                            const xArea = (lang === "am" && x.area_am) || x.area;
                            return (
                                <li key={x.report_id}>
                                    <Link
                                        href={`/products/reports/${x.slug}`}
                                        className={`flex h-full flex-col gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-5 transition-colors hover:border-golden-dark ${focus}`}
                                    >
                                        <TypeTag type={x.type} lang={lang} />
                                        <span className="text-base font-semibold leading-snug text-slate-900">{xTitle}</span>
                                        {xArea || x.year ? <span className="text-[13px] text-slate-500">{[xArea, x.year].filter(Boolean).join(" · ")}</span> : null}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ) : null}

            <PdfViewer
                lang={lang}
                onClose={() => setReading(false)}
                doc={
                    reading
                        ? {
                              id: r.slug,
                              title,
                              subtitle: r.report_number ? `${t("number")} ${r.report_number}` : null,
                              viewUrl: reportViewUrl(r.slug),
                              downloadUrl: canDownload ? reportDownloadUrl(r.slug) : null,
                          }
                        : null
                }
            />
        </div>
    );
}
