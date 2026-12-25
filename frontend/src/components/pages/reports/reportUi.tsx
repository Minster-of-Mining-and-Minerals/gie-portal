import Image from "next/image";
import { getFileUrl } from "@/utils/fileUrl";
import type { Locale } from "@/lib/gie-sections";
import type { ReportColor, ReportType } from "@/redux/types/report";

/** Tag colours, from the portal palette. */
export const REPORT_COLORS: Record<ReportColor, string> = {
    gold: "#996A1F",
    indigo: "#2E367A",
    earth: "#78542F",
    dark: "#392314",
    slate: "#475569",
};

export const typeName = (ty: ReportType | null | undefined, lang: Locale) => (ty ? (lang === "am" && ty.name_am) || ty.name : "");

/** The report type as a small coloured tag. */
export function TypeTag({ type, lang }: { type: ReportType | null; lang: Locale }) {
    if (!type) return null;
    const color = REPORT_COLORS[type.color] ?? REPORT_COLORS.gold;
    return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color }}>
            <span aria-hidden className="h-2 w-2 rounded-[2px]" style={{ background: color }} />
            {typeName(type, lang)}
        </span>
    );
}

const LINES = [92, 100, 96, 88, 100, 70, 0, 92, 100, 96, 85, 100, 70, 0, 92, 100, 96, 88, 100, 62];

/**
 * The report's first page: the uploaded cover image, or a drawn page with the Institute's name,
 * the title and the report number, so every report has a cover.
 */
export function ReportCover({
    title,
    number,
    year,
    coverPath,
    lang,
}: {
    title: string;
    number: string | null;
    year: number | null;
    coverPath: string | null;
    lang: Locale;
}) {
    return (
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-white shadow-[0_18px_30px_-16px_rgba(57,35,20,.45)]">
            {coverPath ? (
                <Image src={getFileUrl(coverPath)} alt="" fill sizes="(min-width: 1024px) 300px, 80vw" className="object-cover" />
            ) : (
                <div aria-hidden className="flex h-full flex-col px-[10%] py-[9%]">
                    <p className="text-[10px] font-bold tracking-wide text-golden-dark">
                        {lang === "am" ? "የኢትዮጵያ ጂኦሎጂካል ኢንስቲትዩት" : "Geological Institute of Ethiopia"}
                    </p>
                    <p className="mt-[14%] line-clamp-4 text-base font-bold leading-snug text-slate-900">{title}</p>
                    {number || year ? (
                        <p className="mt-1.5 text-[10px] text-slate-500">
                            {[number ? `${lang === "am" ? "ሪፖርት ቁ." : "Report no."} ${number}` : null, year].filter(Boolean).join(" · ")}
                        </p>
                    ) : null}
                    <div className="mt-[12%] flex flex-col gap-[7px]">
                        {LINES.map((w, i) => (w ? <span key={i} className="h-[3px] rounded-full bg-slate-200" style={{ width: `${w}%` }} /> : <span key={i} className="h-1" />))}
                    </div>
                </div>
            )}
        </div>
    );
}

export const sizeText = (n: number | null | undefined) =>
    n == null ? "" : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
