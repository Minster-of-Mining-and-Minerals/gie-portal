import Image from "next/image";
import { getFileUrl } from "@/utils/fileUrl";

/** One colour per series, in the series' order (earth, navy, warm brown, gold-brown, ...). */
const SERIES_COLOURS = ["#392314", "#2E367A", "#78542F", "#7A5418", "#4B5563", "#1F4E5F"];
export const seriesColour = (sortOrder: number | null | undefined) =>
    SERIES_COLOURS[Math.max(0, (sortOrder ?? 1) - 1) % SERIES_COLOURS.length];

/** Gold contour lines, a slightly different set per title, as a geology mark. */
function Contours({ seed }: { seed: number }) {
    const lines = Array.from({ length: 5 }, (_, k) => {
        const y = 86 + k * 7 + (seed % 3) * 2;
        const a = 4 + ((seed * 7 + k * 3) % 6);
        return `M-5 ${y} C 20 ${y - a}, 40 ${y + a}, 60 ${y - a / 2} S 95 ${y + a}, 110 ${y - 2}`;
    });
    return (
        <svg aria-hidden viewBox="0 0 100 133" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <g fill="none" stroke="#E4B453" strokeWidth=".7" opacity=".55">
                {lines.map((d) => (
                    <path key={d} d={d} />
                ))}
            </g>
        </svg>
    );
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * A 3:4 cover on a light mat. Shows the uploaded cover image; without one, a GIE cover in the
 * series colour is drawn (with the title when large, colour and pattern only as a thumbnail).
 */
export default function PublicationCover({
    title,
    seriesName,
    seriesOrder,
    coverPath,
    variant = "full",
    priority,
}: {
    title: string;
    seriesName?: string | null;
    seriesOrder?: number | null;
    coverPath?: string | null;
    variant?: "full" | "thumb";
    priority?: boolean;
}) {
    const thumb = variant === "thumb";
    return (
        <div className={`relative aspect-[3/4] w-full bg-[#EEF1F5] ${thumb ? "p-[5%]" : ""}`}>
            <div
                className={`relative h-full w-full overflow-hidden ${thumb ? "shadow-[0_4px_8px_-3px_rgba(57,35,20,.45)]" : "shadow-[0_10px_18px_-6px_rgba(57,35,20,.45)]"}`}
                style={{ background: seriesColour(seriesOrder) }}
            >
                {coverPath ? (
                    <Image
                        src={getFileUrl(coverPath)}
                        alt=""
                        fill
                        priority={priority}
                        sizes={thumb ? "60px" : "(min-width: 1100px) 220px, 60vw"}
                        className="object-cover"
                    />
                ) : (
                    <>
                        <Contours seed={hash(title)} />
                        <span aria-hidden className="absolute inset-y-0 left-0 w-[6%] bg-gradient-to-r from-black/30 to-transparent" />
                        {thumb ? (
                            <span aria-hidden className="absolute left-[14%] right-[14%] top-[14%] h-px bg-[#F0C060]/70" />
                        ) : (
                            <div className="relative flex h-full flex-col p-[9%] text-white">
                                <span className="flex items-center gap-1.5 text-[10px] font-bold tracking-[.08em] text-[#F0C060]">
                                    <span className="h-px flex-1 bg-[#F0C060]/60" />
                                    GIE
                                </span>
                                <span className="mt-[14%] flex flex-col gap-1.5">
                                    {seriesName ? <span className="text-[11px] text-[#F0C060]">{seriesName}</span> : null}
                                    <span className="line-clamp-5 text-[15px] font-semibold leading-snug">{title}</span>
                                </span>
                                <span className="mt-auto text-[10px] text-white/75">Geological Institute of Ethiopia</span>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
