"use client";

import Image from "next/image";
import * as LucideIcons from "lucide-react";
import { useGetBackgroundsQuery } from "@/redux/api/backgroundApi";
import { useGetLeadershipsQuery } from "@/redux/api/leadershipApi";
import { useGetStrategiesQuery } from "@/redux/api/strategyApi";
import type { Leadership } from "@/redux/types/leadership";
import type { Locale } from "@/lib/gie-sections";
import { getImageUrl } from "@/utils/fileUrl";
import { parseCoreValue } from "@/utils/coreValue";
import { ABOUT_FIGURES, ABOUT_HISTORY, ABOUT_TEXT } from "./aboutContent";

/**
 * The About page (one page, no tabs):
 * who we are and history, the leadership band, then mission, vision and values.
 * Background, leaders and mission/vision/values come from the admin; figures and history are fixed facts.
 */
export default function AboutPageView({ lang }: { lang: Locale }) {
    const t = ABOUT_TEXT[lang];
    return (
        <>
            <div className="mx-auto flex max-w-7xl flex-col gap-20 px-4 py-14 md:gap-24 md:px-8 md:py-[72px]">
                <WhoWeAre lang={lang} />
                <section aria-labelledby="about-history" className="flex flex-col gap-7">
                    <h2 id="about-history" className="text-2xl font-bold text-earth-dark md:text-[28px]">{t.history}</h2>
                    <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                        {ABOUT_HISTORY.map((h, i) => (
                            <li
                                key={h.year}
                                className={`flex flex-col gap-1.5 border-t-[3px] pb-6 pr-5 pt-5 ${i === ABOUT_HISTORY.length - 1 ? "border-golden-classic" : "border-[#EADCC4]"}`}
                            >
                                <span className="text-[26px] font-bold text-golden-dark">{h.year}</span>
                                <span className="font-bold text-earth-dark">{h.name[lang]}</span>
                                <span className="text-sm leading-relaxed text-slate-600">{h.text[lang]}</span>
                            </li>
                        ))}
                    </ol>
                </section>
            </div>
            <LeadershipBand lang={lang} />
            <div className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24">
                <MissionVisionValues lang={lang} />
            </div>
        </>
    );
}

/* ------------------------------------------------------------------ who we are */
function WhoWeAre({ lang }: { lang: Locale }) {
    const t = ABOUT_TEXT[lang];
    const { data: backgrounds, isLoading } = useGetBackgroundsQuery();
    const bg = backgrounds?.[0];
    const image = getImageUrl(bg?.attachments?.[0]?.attachment, "large");

    if (isLoading) return <div className="h-[420px] animate-pulse rounded-3xl bg-slate-100" />;

    return (
        <section aria-labelledby="about-who" className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="flex flex-col gap-5">
                <h2 id="about-who" className="text-3xl font-bold text-earth-dark md:text-4xl">{bg?.title || t.who}</h2>
                {bg?.content && <p className="whitespace-pre-line text-lg leading-[1.75] text-slate-700">{bg.content}</p>}
                {bg?.description && <p className="leading-relaxed text-slate-600">{bg.description}</p>}
                <ul className="mt-3 grid grid-cols-2 gap-5 border-t border-slate-200 pt-6 sm:grid-cols-4">
                    {ABOUT_FIGURES.map((f) => (
                        <li key={f.value} className="flex flex-col gap-1">
                            <span className="text-[34px] font-bold leading-tight text-golden-dark">{f.value}</span>
                            <span className="text-sm text-slate-600">{f.label[lang]}</span>
                        </li>
                    ))}
                </ul>
            </div>
            {image && (
                <div className="relative aspect-[720/571] w-full overflow-hidden rounded-3xl bg-white">
                    <Image src={image} alt={t.imageAlt} fill unoptimized sizes="(min-width: 1024px) 600px, 100vw" className="object-contain" />
                </div>
            )}
        </section>
    );
}

/* ------------------------------------------------------------------ leadership band */
/** Up to two initials, shown until a photo is uploaded (a leading "H.E.", "Dr." and so on is skipped). */
function initialsOf(full: string): string {
    const name = full.trim().replace(/^(H\.?\s?E\.?|Dr\.?|Prof\.?|Eng\.?)\s+/i, "");
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]!.toUpperCase())
        .join("");
}

/** One leader, MIDI style: rounded photo with a deep shadow, bold name, muted title, bio below. */
function LeaderCard({ person, size }: { person: Leadership; size: "lg" | "sm" }) {
    const src = getImageUrl(person.attachments?.attachment, size === "lg" ? "large" : "medium");
    const width = size === "lg" ? 300 : 200;
    return (
        <div className={`flex flex-col items-center text-center ${size === "lg" ? "max-w-[500px]" : "max-w-[320px]"}`}>
            {src ? (
                <Image
                    src={src}
                    alt={person.name}
                    width={width}
                    height={Math.round(width * 1.12)}
                    unoptimized
                    className="h-auto rounded-2xl object-cover shadow-2xl"
                    style={{ width }}
                />
            ) : (
                <span
                    role="img"
                    aria-label={person.name}
                    className="flex aspect-[300/335] items-center justify-center rounded-2xl bg-secondary font-bold text-golden-dark shadow-2xl"
                    style={{ width, fontSize: width * 0.3 }}
                >
                    {initialsOf(person.name)}
                </span>
            )}
            <p className={`mt-5 font-bold text-earth-dark ${size === "lg" ? "text-xl" : "text-base"}`}>{person.name}</p>
            <p className="mt-1 text-[15px] font-semibold text-slate-500">{person.title}</p>
            {person.description && (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-500">{person.description}</p>
            )}
        </div>
    );
}

function LeadershipBand({ lang }: { lang: Locale }) {
    const t = ABOUT_TEXT[lang];
    const { data: leaders = [], isLoading } = useGetLeadershipsQuery();
    const active = leaders.filter((l) => l.is_active !== false);

    if (isLoading) return <div className="h-[620px] animate-pulse bg-white" />;
    if (active.length === 0) return null;

    // The head is the entry with no parent (else the lowest level); everyone else follows by level, in API order
    const head = active.find((l) => !l.parent_id) ?? [...active].sort((a, b) => a.level - b.level)[0];
    const others = active.filter((l) => l !== head).sort((a, b) => a.level - b.level);

    return (
        <section aria-labelledby="about-leadership" className="bg-white">
            <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-20 text-center md:px-8 md:py-24">
                <h2 id="about-leadership" className="text-3xl font-bold text-earth-dark md:text-4xl">
                    {t.leadershipLead} <span className="text-golden-dark">{t.leadership}</span>
                </h2>
                <p className="mt-2.5 text-slate-500">{t.org}</p>

                <div className="mt-12">
                    <LeaderCard person={head} size="lg" />
                </div>

                {others.length > 0 && (
                    <>
                        <span aria-hidden className="mt-10 h-10 w-px bg-slate-300" />
                        <ul className="flex flex-col items-center gap-12 md:flex-row md:items-start md:justify-center md:gap-20">
                            {others.map((p) => (
                                <li key={p.leadership_id}>
                                    <LeaderCard person={p} size="sm" />
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ mission, vision and values */
const ICONS = LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>>;

function MissionVisionValues({ lang }: { lang: Locale }) {
    const t = ABOUT_TEXT[lang];
    const { data: strategies, isLoading } = useGetStrategiesQuery();
    const strategy = strategies?.[0];

    if (isLoading) return <div className="h-[420px] animate-pulse rounded-3xl bg-slate-100" />;
    if (!strategy) return null;

    const section = (type: string) => strategy.sections?.find((s) => s.type === type);
    const mission = section("mission");
    const vision = section("vision");
    const valuesSection = section("core_values");
    const values = (valuesSection?.core_values ?? []).map((v) => ({ ...parseCoreValue(v), icon: v.icon ?? "" }));

    return (
        <section aria-labelledby="about-mvv" className="flex flex-col gap-10">
            <div className="flex flex-col items-center gap-3 text-center">
                <h2 id="about-mvv" className="text-3xl font-bold text-earth-dark md:text-[32px]">{strategy.title || t.mvv}</h2>
                {strategy.description && <p className="max-w-2xl text-slate-600">{strategy.description}</p>}
            </div>

            {(mission?.content || vision?.content) && (
                <div className="grid grid-cols-1 gap-10 text-center md:grid-cols-[1fr_1px_1fr] md:gap-12">
                    {mission?.content && (
                        <div className="flex flex-col gap-3">
                            <h3 className="text-xl font-bold text-golden-dark">{t.mission}</h3>
                            <p className="whitespace-pre-line text-[17px] leading-[1.7] text-slate-700">{mission.content}</p>
                        </div>
                    )}
                    {mission?.content && vision?.content && <span aria-hidden className="hidden bg-slate-200 md:block" />}
                    {vision?.content && (
                        <div className="flex flex-col gap-3">
                            <h3 className="text-xl font-bold text-golden-dark">{t.vision}</h3>
                            <p className="whitespace-pre-line text-[17px] leading-[1.7] text-slate-700">{vision.content}</p>
                        </div>
                    )}
                </div>
            )}

            {values.length > 0 && (
                <div className="mt-6 flex flex-col gap-6">
                    <div className="flex flex-col items-center gap-2 text-center">
                        <h3 className="text-2xl font-bold text-earth-dark md:text-[26px]">{valuesSection?.title || t.values}</h3>
                        {valuesSection?.content && <p className="max-w-2xl text-slate-600">{valuesSection.content}</p>}
                    </div>
                    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {values.map((v, i) => {
                            const Icon = v.icon ? ICONS[v.icon] : undefined;
                            return (
                                <li key={i} className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-6">
                                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-golden-dark">
                                        {Icon ? <Icon className="h-[22px] w-[22px]" strokeWidth={1.7} /> : <span className="h-2 w-2 rounded-full bg-golden-dark" />}
                                    </span>
                                    <p className="mt-1.5 text-[17px] font-bold text-earth-dark">{v.name}</p>
                                    {v.text && <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{v.text}</p>}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </section>
    );
}
