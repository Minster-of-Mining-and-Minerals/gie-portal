import Image from "next/image";
import { getFileUrl } from "@/utils/fileUrl";
import type { MapStyle } from "@/redux/types/geoMap";

/** Legend colours per map type: geology pastels, groundwater blues, hazard oranges, and so on. */
const PALETTES: Record<MapStyle, string[]> = {
    geology: ["#E8B4B8", "#F3D98B", "#B9D7A8", "#A9C8E8", "#D8B4E2", "#F2B880", "#C9C1A8"],
    hydro: ["#DCEBF7", "#B9D6EE", "#8EBCE3", "#5E9BD0", "#E8F1F8", "#A3C9E8", "#CFE3F3"],
    hazard: ["#FBE3C4", "#F7C98E", "#EFA15E", "#E07A44", "#F9EDD9", "#F3B57A", "#D9643A"],
    geophys: ["#3B5BA9", "#5FA3D6", "#8ED0B8", "#E9E38A", "#F2B05E", "#E0663F", "#B8344A"],
    geochem: ["#F6F0E2", "#EFDDB4", "#E4C27E", "#D49A4A", "#B9702E", "#8E4A1C", "#F1E6CC"],
    mineral: ["#EFE7D6", "#E2D5B9", "#D7C7A3", "#C9B88E", "#F4EEE1", "#DACBAA", "#E9DEC6"],
};
const SYMBOLS = ["#996A1F", "#2E367A", "#7A2E14", "#392314"];

export const hashSeed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 97;

/** The map body inside the neatline, different per seed. */
function Body({ style, seed }: { style: MapStyle; seed: number }) {
    const p = PALETTES[style];
    const s = seed * 37;
    if (style === "geophys") {
        return (
            <>
                <rect width="160" height="110" fill={p[1]} />
                {Array.from({ length: 8 }, (_, k) => (
                    <path
                        key={k}
                        d={`M0 ${12 + k * 14 + (s % 7)} C ${40 + ((s + k * 13) % 30)} ${k * 14 - 6}, ${90 + ((s * k) % 25)} ${k * 14 + 30}, 160 ${6 + k * 15}`}
                        stroke={p[k % 7]}
                        strokeWidth="13"
                        fill="none"
                        opacity=".9"
                    />
                ))}
            </>
        );
    }
    if (style === "geochem") {
        return (
            <>
                <rect width="160" height="110" fill={p[0]} />
                {Array.from({ length: 26 }, (_, i) => (
                    <circle key={i} cx={((i * 23 + s) % 150) + 5} cy={((i * 41 + s * 3) % 96) + 7} r={3 + ((i * 7 + s) % 9)} fill={p[(i + seed) % 6]} opacity=".85" />
                ))}
            </>
        );
    }
    return (
        <>
            <rect width="160" height="110" fill={p[4]} />
            {Array.from({ length: 7 }, (_, i) => {
                const x = ((i * 29 + s) % 140) - 10;
                const y = ((i * 17 + s * 2) % 70) - 10;
                const w = 50 + ((i * 13 + s) % 40);
                const h = 35 + ((i * 11 + s) % 35);
                return (
                    <path
                        key={i}
                        d={`M${x} ${y + h * 0.4} Q ${x + w * 0.3} ${y - 6}, ${x + w * 0.7} ${y + 4} T ${x + w} ${y + h * 0.6} Q ${x + w * 0.6} ${y + h + 8}, ${x + w * 0.2} ${y + h} Z`}
                        fill={p[i]}
                        stroke="rgba(57,35,20,.25)"
                        strokeWidth=".6"
                    />
                );
            })}
            {style === "geology" ? <path d={`M${30 + (s % 40)} 0 L ${70 + (s % 30)} 110`} stroke="#392314" strokeWidth="1" fill="none" /> : null}
            {style === "hazard"
                ? Array.from({ length: 4 }, (_, k) => (
                      <path key={k} d={`M${20 + k * 38 + (s % 9)} 8 l -8 94`} stroke="#7A2E14" strokeWidth="1.2" strokeDasharray="4 3" fill="none" />
                  ))
                : null}
            {style === "mineral"
                ? Array.from({ length: 12 }, (_, k) => {
                      const x = ((k * 31 + s) % 140) + 6;
                      const y = ((k * 23 + s) % 86) + 8;
                      return <rect key={k} x={x} y={y} width="7" height="7" transform={`rotate(45 ${x + 3.5} ${y + 3.5})`} fill={SYMBOLS[k % 4]} />;
                  })
                : null}
        </>
    );
}

/** A drawn map sheet (neatline, legend boxes, title block) for maps with no uploaded preview. */
export function DrawnSheet({ style, seed, id }: { style: MapStyle; seed: number; id: string }) {
    const p = PALETTES[style] ?? PALETTES.geology;
    const clip = `clip-${id}`;
    return (
        <svg aria-hidden viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" className="block h-full w-full">
            <defs>
                <clipPath id={clip}>
                    <rect x="8" y="8" width="112" height="94" />
                </clipPath>
            </defs>
            <rect width="160" height="110" fill="#FBF7EF" />
            <g clipPath={`url(#${clip})`}>
                <Body style={PALETTES[style] ? style : "geology"} seed={seed} />
            </g>
            <rect x="8" y="8" width="112" height="94" fill="none" stroke="#392314" strokeWidth=".8" />
            {Array.from({ length: 5 }, (_, k) => (
                <g key={k}>
                    <rect x="128" y={12 + k * 9} width="7" height="5" fill={p[k]} stroke="rgba(57,35,20,.3)" strokeWidth=".4" />
                    <rect x="138" y={13.5 + k * 9} width="14" height="2" fill="#C9BBA4" />
                </g>
            ))}
            <rect x="126" y="82" width="28" height="20" fill="none" stroke="#392314" strokeWidth=".5" />
            <rect x="129" y="86" width="22" height="2" fill="#392314" />
            <rect x="129" y="91" width="16" height="1.5" fill="#B9A98E" />
            <rect x="129" y="95" width="19" height="1.5" fill="#B9A98E" />
        </svg>
    );
}

/** A map preview on a light mat: the uploaded image, or a drawn sheet in the map type's style. */
export default function MapThumb({
    slug,
    style,
    thumbPath,
    ratio = "aspect-[4/3]",
    sizes = "(min-width: 1024px) 400px, 90vw",
}: {
    slug: string;
    style: MapStyle;
    thumbPath?: string | null;
    ratio?: string;
    sizes?: string;
}) {
    return (
        <div className={`${ratio} w-full bg-[#EEF1F5] p-[6%]`}>
            <div className="relative h-full w-full overflow-hidden shadow-[0_6px_12px_-6px_rgba(57,35,20,.45)]">
                {thumbPath ? (
                    <Image src={getFileUrl(thumbPath)} alt="" fill sizes={sizes} className="object-cover" />
                ) : (
                    <DrawnSheet style={style} seed={hashSeed(slug)} id={slug} />
                )}
            </div>
        </div>
    );
}
