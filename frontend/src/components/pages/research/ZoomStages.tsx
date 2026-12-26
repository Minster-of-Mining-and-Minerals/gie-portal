"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { ResearchDetails } from "@/lib/gie-sections";

type Stages = NonNullable<ResearchDetails["stages"]>;

/** Contour rings around two highs, like an anomaly on a geological or geochemical map (viewBox 200x200). */
function contourRings(): string[] {
  const rings: string[] = [];
  const highs = [
    { cx: 118, cy: 96, k: 1, rot: 0.3 },
    { cx: 60, cy: 150, k: 0.7, rot: -0.6 },
  ];
  for (const { cx, cy, k, rot } of highs) {
    for (let i = 1; i <= 10; i++) {
      const r = i * 11 * k;
      const pts: string[] = [];
      for (let a = 0; a < 360; a += 12) {
        const t = (a * Math.PI) / 180;
        const wob = 1 + 0.13 * Math.sin(3 * t + i * 0.7) + 0.07 * Math.cos(5 * t + i);
        const x = cx + r * wob * Math.cos(t) * 1.25;
        const y = cy + r * wob * Math.sin(t) * 0.85;
        const xr = cx + (x - cx) * Math.cos(rot) - (y - cy) * Math.sin(rot);
        const yr = cy + (x - cx) * Math.sin(rot) + (y - cy) * Math.cos(rot);
        pts.push(`${xr.toFixed(1)},${yr.toFixed(1)}`);
      }
      rings.push(pts.join(" "));
    }
  }
  return rings;
}

const RINGS = contourRings();
const GRID = Array.from({ length: 9 }, (_, j) => (j + 1) * 20);
/** How far each stage's map is zoomed in on the target. */
const ZOOM = [1, 2.4, 5.6];

/**
 * Dark band with one map frame per stage. When the band scrolls into view, each frame zooms in on
 * the target and a gold box settles on it; the last one pulses. Reduced motion: shown zoomed, still.
 */
export default function ZoomStages({ stages }: { stages: Stages }) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Nothing to animate: show the end state straight away.
      const id = requestAnimationFrame(() => setSeen(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const office = stages.office;
  const last = stages.items.length - 1;

  return (
    <section ref={ref} data-seen={seen || undefined} className="gie-zoom bg-earth-dark" aria-labelledby="stages-title">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 md:py-[72px]">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div className="flex max-w-[620px] flex-col gap-2.5">
            <h2 id="stages-title" className="text-2xl font-bold tracking-[-0.015em] text-white md:text-[30px]">
              {stages.title}
            </h2>
            {stages.intro ? <p className="text-base leading-relaxed text-[#E9DFD0] md:text-[17px]">{stages.intro}</p> : null}
          </div>
          {office ? (
            <p className="text-[14.5px] leading-relaxed text-[#E9DFD0]">
              Part of the <b className="text-golden-soft">{office.name}</b>
              {office.with.length ? `, with ${office.with.slice(0, -1).join(", ")}${office.with.length > 1 ? " and " : ""}${office.with.at(-1)}` : ""}.
            </p>
          ) : null}
        </div>

        <ol className="mt-9 flex flex-col gap-6 md:flex-row md:items-start md:gap-5">
          {stages.items.map((s, i) => (
            <li key={s.title} className="contents">
              {i > 0 ? (
                <span aria-hidden className="flex justify-center md:mt-[min(13vw,172px)]">
                  <ArrowRight className="h-7 w-7 rotate-90 text-golden-soft md:rotate-0" />
                </span>
              ) : null}
              <div className="flex min-w-0 flex-1 flex-col gap-[18px]">
                <div className="relative aspect-square w-full max-w-[360px] overflow-hidden rounded-2xl border border-[rgba(240,192,96,.25)] bg-[#2C1B10] md:max-w-none">
                  <svg
                    viewBox="0 0 200 200"
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden
                    className="absolute inset-0 h-full w-full"
                  >
                    <g
                      className="gie-zoom-map"
                      style={{ ["--z" as string]: ZOOM[Math.min(i, ZOOM.length - 1)], transitionDelay: `${i * 0.25}s` }}
                    >
                    {RINGS.map((pts, k) => (
                      <polygon
                        key={k}
                        points={pts}
                        fill="none"
                        stroke="#F0C060"
                        strokeOpacity={(0.7 * (1 - ((k % 10) + 1) / 13)).toFixed(2)}
                        strokeWidth={1}
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                    <g stroke="rgba(255,255,255,.18)" strokeWidth={0.6}>
                      {GRID.map((v) => (
                        <g key={v}>
                          <line x1={v} y1={0} x2={v} y2={200} vectorEffect="non-scaling-stroke" />
                          <line x1={0} y1={v} x2={200} y2={v} vectorEffect="non-scaling-stroke" />
                        </g>
                      ))}
                    </g>
                    <circle cx={118} cy={96} r={2.2 / ZOOM[Math.min(i, ZOOM.length - 1)]} fill="#F0C060" />
                    </g>
                  </svg>
                  <span aria-hidden className={`gie-zoom-target ${i === last ? "gie-zoom-pulse" : ""}`} />
                  <span className="absolute bottom-3 left-3.5 rounded-full bg-[rgba(44,27,16,.8)] px-2.5 py-1 text-[13px] font-bold text-golden-soft">
                    {s.scale}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-xl font-bold text-white">{s.title}</h3>
                  <p className="text-[15.5px] leading-relaxed text-[#E9DFD0]">{s.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
