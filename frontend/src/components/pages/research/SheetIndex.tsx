"use client";

import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import type { ResearchDetails } from "@/lib/gie-sections";

type Sheets = NonNullable<ResearchDetails["sheets"]>;

const CW = 92;
const CH = 62;

/** Split a long sheet name over two lines. */
function lines(name: string) {
  const words = name.split(" ");
  if (name.length <= 10 || words.length < 2) return [name];
  const k = Math.ceil(words.length / 2);
  return [words.slice(0, k).join(" "), words.slice(k).join(" ")];
}

/**
 * Map sheets on a grid, coloured by status. Pointing to (or tapping, or focusing) a sheet shows its name and status;
 * a legend button picks out one status; the coloured sheets fill in, in order, when the grid scrolls into view and
 * again on "play". Reduced motion: no fill animation.
 */
export default function SheetIndex({ sheets }: { sheets: Sheets }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [play, setPlay] = useState(0);
  const [only, setOnly] = useState<string | null>(null);
  const [current, setCurrent] = useState<{ name: string; status: string } | null>(null);
  const byKey = Object.fromEntries(sheets.statuses.map((s) => [s.key, s]));
  const count = (k: string) => sheets.items.filter((i) => i.status === k).length;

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
          setPlay((n) => n + 1);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const w = sheets.columns * CW;
  const h = sheets.rows * CH;

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
      <div
        ref={ref}
        className="gie-sheets rounded-[18px] border border-[#EADCC4] bg-[#F7F2EB] p-3 sm:p-[18px]"
        data-seen={seen ? "" : undefined}
        data-dim={only ? "" : undefined}
      >
        <svg
          key={play}
          viewBox={`-2 -2 ${w + 4} ${h + 4}`}
          role="list"
          aria-label={sheets.title}
          className={`block h-auto w-full${play ? " gie-sheets-play" : ""}`}
        >
          {sheets.items.map((s) => {
            const st = byKey[s.status];
            const x = s.col * CW;
            const y = s.row * CH;
            const ls = lines(s.name);
            const ty = y + CH / 2 + 4.5 - (ls.length === 2 ? 7 : 0);
            const delay = st?.animate == null ? undefined : `${(st.animate + s.row * 0.03).toFixed(2)}s`;
            const show = () => setCurrent({ name: s.name, status: s.status });
            return (
              <g
                key={`${s.row}-${s.col}`}
                role="listitem"
                tabIndex={0}
                aria-label={`${s.name}: ${st?.label ?? ""}`}
                className="gie-sheet"
                data-on={only === s.status ? "" : undefined}
                onMouseEnter={show}
                onFocus={show}
                onClick={show}
              >
                <rect
                  x={x + 1}
                  y={y + 1}
                  width={CW - 2}
                  height={CH - 2}
                  rx={3}
                  fill={st?.color ?? "#FFFFFF"}
                  stroke="#B9A88F"
                  className={st?.animate == null ? undefined : "gie-sheet-fill"}
                  style={delay ? { animationDelay: delay } : undefined}
                />
                <text x={x + CW / 2} y={ty} textAnchor="middle" fontSize={13} fontWeight={600} fill="#392314">
                  {ls.map((t, i) => (
                    <tspan key={i} x={x + CW / 2} dy={i === 0 ? 0 : 14}>
                      {t}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-col gap-3.5 lg:sticky lg:top-28">
        <h2 id="sheets-title" className="text-2xl font-bold tracking-[-0.015em] text-earth-dark md:text-[26px]">
          {sheets.title}
        </h2>
        <p className="text-base leading-relaxed text-slate-600">{sheets.intro}</p>
        <div className="flex flex-wrap gap-2">
          {sheets.statuses.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={only === s.key}
              onClick={() => setOnly((o) => (o === s.key ? null : s.key))}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-[7px] text-[13.5px] text-earth-dark transition-colors hover:border-earth-dark aria-pressed:border-earth-dark aria-pressed:shadow-[inset_0_0_0_1px_#392314] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-golden-classic"
            >
              <span className="h-3.5 w-3.5 rounded border border-[#B9A88F]" style={{ backgroundColor: s.color }} aria-hidden />
              {s.label}
              <b className="font-semibold text-slate-500">{count(s.key)}</b>
            </button>
          ))}
        </div>
        <div aria-live="polite" className="flex min-h-16 flex-col gap-0.5 rounded-[14px] border border-[#EADCC4] bg-secondary px-4 py-3.5">
          <b className="text-[17px] text-earth-dark">{current ? current.name : "Point to a sheet"}</b>
          <span className="text-sm text-slate-600">{current ? byKey[current.status]?.label : "Its name and coverage appear here."}</span>
        </div>
        <button
          type="button"
          onClick={() => setPlay((n) => n + 1)}
          className="inline-flex items-center gap-2 self-start rounded-full bg-earth-dark px-4 py-[9px] text-sm font-semibold text-golden-soft transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-golden-classic"
        >
          <Play className="h-3 w-3 fill-current" aria-hidden />
          {sheets.playLabel}
        </button>
        <p className="text-[13px] leading-normal text-slate-500">{sheets.note}</p>
      </div>
    </div>
  );
}
