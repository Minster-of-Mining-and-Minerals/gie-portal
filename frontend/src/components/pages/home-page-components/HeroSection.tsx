"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { ArrowRight, Pause, Play } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useGetSlidersQuery } from "@/redux/api/sliderApi";
import { getImageUrl } from "@/utils/fileUrl";
import { HeroSectionSkeleton } from "@/components/skeletons";

/** How long each slide stays before the next one, in milliseconds. */
const DURATION = 7000;

type HeroSlide = {
    id: string;
    title: string;
    description: string;
    image: string;
    buttons: { label: string; href: string }[];
};

const LABELS = {
    en: { topics: "Featured topics", pause: "Pause the slides", play: "Play the slides", show: "Show" },
    am: { topics: "ተለይተው የቀረቡ ርዕሶች", pause: "ስላይዶቹን አቁም", play: "ስላይዶቹን አጫውት", show: "አሳይ" },
};

const isExternal = (href: string) => /^https?:\/\//.test(href);

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const readReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
const subscribeReducedMotion = (onChange: () => void) => {
    const mq = window.matchMedia(REDUCED_MOTION);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
};

/**
 * Home hero: the slide photo fills the hero with no dark wash; a white caption card holds the
 * title, text and the slide's own buttons; thumbnails with progress bars switch slides.
 * Slides change every 7 s, with a pause button; visitors who ask for reduced motion get no autoplay.
 */
export default function HeroSection() {
    const { data: apiSliders, isLoading } = useGetSlidersQuery();
    const l = LABELS[useLocale() === "am" ? "am" : "en"];

    const slides: HeroSlide[] = (apiSliders ?? [])
        .map((s) => ({
            id: s.slider_id,
            title: s.title,
            description: s.description ?? "",
            image: s.attachment?.file_path ? getImageUrl(s.attachment, "large") : "",
            buttons: [
                { label: s.button_name?.trim() ?? "", href: s.button_url?.trim() || "/about" },
                { label: s.button2_name?.trim() ?? "", href: s.button2_url?.trim() || "/services" },
            ].filter((b) => b.label),
        }))
        .filter((s) => s.image);

    const [current, setCurrent] = useState(0);
    // Visitors who ask for reduced motion start paused; the pause button overrides either way
    const reducedMotion = useSyncExternalStore(subscribeReducedMotion, readReducedMotion, () => false);
    const [userPaused, setUserPaused] = useState<boolean | null>(null);
    const paused = userPaused ?? reducedMotion;
    const bars = useRef<(HTMLSpanElement | null)[]>([]);
    const elapsed = useRef(0);

    const go = useCallback((i: number) => {
        elapsed.current = 0;
        setCurrent(i);
    }, []);

    // Progress bar and autoplay, drawn straight onto the bar so the page doesn't re-render every frame
    useEffect(() => {
        if (slides.length < 2) return;
        bars.current.forEach((b, k) => b && (b.style.width = k === current ? `${(elapsed.current / DURATION) * 100}%` : "0%"));
        if (paused) return;
        let raf = 0;
        let last = performance.now();
        const tick = (now: number) => {
            elapsed.current += now - last;
            last = now;
            const bar = bars.current[current];
            if (bar) bar.style.width = `${Math.min(100, (elapsed.current / DURATION) * 100)}%`;
            if (elapsed.current >= DURATION) go((current + 1) % slides.length);
            else raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [current, paused, slides.length, go]);

    if (isLoading) return <HeroSectionSkeleton />;
    if (slides.length === 0) return null;

    const slide = slides[Math.min(current, slides.length - 1)];

    return (
        <section aria-labelledby="hero-title" className="relative h-[80vh] min-h-[620px] w-full overflow-hidden bg-[#1C120A]">
            {/* Photos, cross-fading; no dark overlay */}
            {slides.map((s, i) => (
                <Image
                    key={s.id}
                    src={s.image}
                    alt=""
                    fill
                    unoptimized
                    priority={i === 0}
                    sizes="100vw"
                    className={`object-cover transition-[opacity,transform] duration-[1200ms,8000ms] ease-out motion-reduce:transition-none ${
                        i === current ? "scale-[1.04] opacity-100" : "scale-100 opacity-0"
                    }`}
                />
            ))}

            <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end gap-5 px-4 pb-8 sm:px-6 md:flex-row md:items-end md:justify-between md:gap-8 md:pb-10 lg:px-8">
                {/* Caption card */}
                <div className="order-2 w-full max-w-[620px] rounded-[4px_28px_28px_28px] bg-white p-6 text-earth-dark shadow-[0_30px_60px_-25px_rgba(0,0,0,0.55)] md:order-1 md:p-8">
                    <span aria-hidden className="block h-1 w-12 rounded bg-golden-classic" />
                    <div key={slide.id} className="animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none">
                        <h1 id="hero-title" className="mt-4 text-[28px] font-bold leading-[1.1] text-earth-dark sm:text-4xl md:text-[42px]">
                            {slide.title}
                        </h1>
                        {slide.description && (
                            <p className="mt-4 text-base leading-relaxed text-slate-700 md:text-[17px]">{slide.description}</p>
                        )}
                        {slide.buttons.length > 0 && (
                            <div className="mt-6 flex flex-wrap gap-3">
                                {slide.buttons.map((b, k) => (
                                    <Link
                                        key={b.href + k}
                                        href={b.href}
                                        target={isExternal(b.href) ? "_blank" : undefined}
                                        rel={isExternal(b.href) ? "noopener noreferrer" : undefined}
                                        className={
                                            k === 0
                                                ? "inline-flex min-h-12 items-center gap-2.5 rounded-full bg-golden-dark px-6 text-[15px] font-semibold text-white transition hover:bg-earth-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-dark focus-visible:ring-offset-2"
                                                : "inline-flex min-h-12 items-center rounded-full border border-slate-300 bg-white px-6 text-[15px] font-semibold text-earth-dark transition hover:border-golden-dark hover:text-golden-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-dark focus-visible:ring-offset-2"
                                        }
                                    >
                                        {b.label}
                                        {k === 0 && <ArrowRight className="h-[18px] w-[18px]" />}
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Thumbnails and pause */}
                {slides.length > 1 && (
                    <div className="order-1 flex items-end gap-2.5 md:order-2">
                        <div role="group" aria-label={l.topics} className="flex gap-2.5">
                            {slides.map((s, i) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => go(i)}
                                    aria-pressed={i === current}
                                    aria-label={`${l.show}: ${s.title}`}
                                    className={`relative h-[60px] w-[88px] overflow-hidden rounded-[14px] border-2 bg-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-classic md:h-[88px] md:w-[132px] ${
                                        i === current ? "border-white" : "border-white/35 hover:border-white/70"
                                    }`}
                                >
                                    <Image src={s.image} alt="" fill unoptimized sizes="132px" className="object-cover opacity-90" />
                                    <span className="absolute inset-x-0 bottom-0 h-1 bg-black/35">
                                        <span ref={(el) => { bars.current[i] = el; }} className="block h-full w-0 bg-golden-classic" />
                                    </span>
                                </button>
                            ))}
                        </div>
                        <button
                            type="button"
                            onClick={() => setUserPaused(!paused)}
                            aria-label={paused ? l.play : l.pause}
                            className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full border border-white/40 bg-black/20 text-white backdrop-blur-sm transition hover:bg-black/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-classic"
                        >
                            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                        </button>
                    </div>
                )}
            </div>
        </section>
    );
}
