"use client";

import { useEffect, useRef, useState } from "react";
import type { ResearchDetails } from "@/lib/gie-sections";

type Timeline = NonNullable<ResearchDetails["timeline"]>;

/** Width the label layout is worked out for; the line scrolls sideways below this. */
const TRACK = 1150;

/** Each item's position (0–100 %) and label slot: above or below the line, on the first level where it doesn't touch another label. */
function layout(items: Timeline["items"], from: number, to: number) {
  const placed = new Map<string, { x: number; w: number }[]>();
  return items.map((it) => {
    const x = ((it.year - from) / (to - from)) * 100;
    const w = ((Math.max(it.name.length, `${it.year} · ${it.category}`.length) * 7.4 + 18) / TRACK) * 100;
    for (let lv = 0; ; lv++) {
      const side = lv % 2 === 0 ? "up" : "down";
      const level = Math.floor(lv / 2);
      const key = `${side}${level}`;
      const row = placed.get(key) ?? [];
      if (row.every((o) => Math.abs(x - o.x) > (w + o.w) / 2)) {
        row.push({ x, w });
        placed.set(key, row);
        return { ...it, x, side, offset: (side === "up" ? 16 : 34) + level * 46 };
      }
    }
  });
}

/** Airborne surveys (or any dated items) on a line of years; picking a category dims the others. */
export default function SurveyTimeline({ timeline }: { timeline: Timeline }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [pick, setPick] = useState<string | null>(null);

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

  const years = timeline.items.map((i) => i.year);
  const from = Math.floor((Math.min(...years) - 5) / 5) * 5;
  const to = Math.ceil((Math.max(...years) + 5) / 5) * 5;
  const ticks: number[] = [];
  for (let y = Math.ceil(from / 10) * 10; y <= to; y += 10) ticks.push(y);
  const color = new Map(timeline.categories.map((c) => [c.name, c.color]));
  const items = layout(timeline.items, from, to);
  const levels = Math.max(...items.map((i) => i.offset)) + 50;

  return (
    <div ref={ref} data-seen={seen || undefined} className="gie-tline">
      <div role="group" aria-label="Show surveys for" className="flex flex-wrap gap-2">
        {timeline.categories.map((c) => (
          <button
            key={c.name}
            type="button"
            aria-pressed={pick === c.name}
            onClick={() => setPick((p) => (p === c.name ? null : c.name))}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-3 py-1.5 text-sm text-earth-dark transition-colors hover:border-golden-classic aria-pressed:border-golden-classic aria-pressed:bg-secondary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-golden-classic"
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
            {c.name}
          </button>
        ))}
      </div>

      <div className="mt-2 overflow-x-auto">
        <div className="relative min-w-[900px]" style={{ height: levels * 2 }}>
          <span className="gie-tline-bar absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-slate-300" />
          {ticks.map((y) => (
            <span
              key={y}
              aria-hidden
              className="absolute top-[calc(50%+10px)] -translate-x-1/2 text-xs text-slate-500"
              style={{ left: `${((y - from) / (to - from)) * 100}%` }}
            >
              {y}
            </span>
          ))}
          <ol>
            {items.map((it, i) => {
              const dim = pick !== null && it.category !== pick;
              const up = it.side === "up";
              return (
                <li
                  key={`${it.name}-${it.year}`}
                  className="gie-tline-item absolute inset-y-0 w-0 transition-opacity duration-300"
                  style={{ left: `${it.x}%`, opacity: dim ? 0.18 : undefined, transitionDelay: seen && pick === null ? `${(i + 1) * 0.08}s` : "0s" }}
                >
                  <span
                    className="absolute left-[-7px] top-[calc(50%-7px)] h-3.5 w-3.5 rounded-full shadow-[0_0_0_3px_#fff]"
                    style={{ backgroundColor: color.get(it.category) }}
                  />
                  <span
                    aria-hidden
                    className="absolute left-[-0.5px] w-px bg-slate-300"
                    style={{ [up ? "bottom" : "top"]: "calc(50% + 8px)", height: it.offset - 10 }}
                  />
                  <span
                    className="absolute left-0 flex -translate-x-1/2 flex-col items-center whitespace-nowrap"
                    style={{ [up ? "bottom" : "top"]: `calc(50% + ${it.offset}px)` }}
                  >
                    <b className="text-sm text-earth-dark">{it.name}</b>
                    <span className="text-[12.5px] text-slate-600">
                      {it.year} · {it.category}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      {timeline.note ? <p className="mt-1.5 text-[13.5px] leading-normal text-slate-600">{timeline.note}</p> : null}
    </div>
  );
}
