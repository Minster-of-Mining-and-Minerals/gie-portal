"use client";

import { useEffect, useRef, useState } from "react";
import type { ResearchIcon } from "@/lib/gie-sections";
import { ICONS } from "@/components/pages/research/icons";

type Step = { title: string; text: string; icon: ResearchIcon };

/** A sample bag, drawn small. */
function Bag() {
  return (
    <svg viewBox="0 0 34 30" width="34" height="30" aria-hidden>
      <path d="M6 8h22l-2 20H8z" fill="#E9D3AE" stroke="#392314" strokeWidth="1.6" />
      <path d="M10 8c0-4 14-4 14 0" fill="none" stroke="#392314" strokeWidth="1.6" />
      <rect x="11" y="14" width="12" height="6" rx="1" fill="#fff" stroke="#392314" strokeWidth="1" />
    </svg>
  );
}

/**
 * Steps in order on a dashed track; a sample bag moves from step to step (desktop only).
 * The steps rise in when the track scrolls into view. Reduced motion: no bag movement, steps shown at once.
 */
export default function ProcessTrack({ steps }: { steps: Step[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setSeen(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} data-seen={seen || undefined} className="gie-track relative" style={{ ["--n" as string]: steps.length }}>
      <span
        aria-hidden
        className="absolute left-[18px] right-[18px] top-[35px] hidden h-[3px] rounded bg-[repeating-linear-gradient(90deg,#E4B453_0_10px,transparent_10px_18px)] lg:block"
      />
      <span aria-hidden className="gie-track-bag absolute top-1 hidden lg:block">
        <Bag />
      </span>
      <ol className="relative grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ title, text, icon }, i) => {
          const Icon = ICONS[icon];
          return (
          <li key={title} className="gie-track-step relative flex flex-col gap-2.5 pt-[54px] lg:pt-[70px]" style={{ transitionDelay: `${(i + 1) * 0.15}s` }}>
            <span className="absolute left-0 top-1.5 grid h-9 w-9 place-items-center rounded-full border-2 border-golden-classic bg-white text-golden-dark lg:top-[18px]">
              <Icon className="h-[18px] w-[18px]" aria-hidden />
            </span>
            <span className="text-[13px] text-slate-500">
              Step {i + 1} of {steps.length}
            </span>
            <h3 className="text-lg font-bold text-earth-dark">{title}</h3>
            <p className="text-[15px] leading-relaxed text-slate-600">{text}</p>
          </li>
          );
        })}
      </ol>
    </div>
  );
}
