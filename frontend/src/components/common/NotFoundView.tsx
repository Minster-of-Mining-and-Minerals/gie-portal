import Link from "next/link";
import { ArrowRight, Home, Mail } from "lucide-react";

export type NotFoundCopy = {
  eyebrow: string;
  title: string;
  description: string;
  home: string;
  contact: string;
  popular: string;
  ministry: string;
  country: string;
  links: { label: string; path: string }[];
};

type Props = {
  locale: string;
  copy: NotFoundCopy;
};

// Faint contour lines, like a geological survey map, behind the content.
function ContourBackdrop() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 800 800"
      preserveAspectRatio="xMidYMid slice"
    >
      <g fill="none" stroke="currentColor" strokeWidth="1.2">
        {Array.from({ length: 14 }).map((_, i) => {
          const r = 40 + i * 34;
          return (
            <path
              key={i}
              opacity={0.55 - i * 0.03}
              d={`M ${620 - r} 180
                  C ${620 - r} ${180 - r * 0.9}, ${620 + r * 1.1} ${180 - r * 0.8}, ${620 + r} 180
                  S ${620 + r * 0.7} ${180 + r * 1.2}, ${620 - r * 0.2} ${180 + r * 0.9}
                  S ${620 - r * 1.05} ${180 + r * 0.4}, ${620 - r} 180 Z`}
            />
          );
        })}
        {Array.from({ length: 9 }).map((_, i) => {
          const r = 30 + i * 30;
          return (
            <path
              key={`b${i}`}
              opacity={0.45 - i * 0.035}
              d={`M ${130 - r} 690
                  C ${130 - r * 0.8} ${690 - r}, ${130 + r} ${690 - r * 0.9}, ${130 + r * 1.05} 690
                  S ${130 + r * 0.3} ${690 + r}, ${130 - r} 690 Z`}
            />
          );
        })}
      </g>
    </svg>
  );
}

export default function NotFoundView({ locale, copy }: Props) {
  const base = `/${locale}`;

  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#06324a] text-white">
      <div className="absolute inset-0 -z-10 text-white/10">
        <ContourBackdrop />
      </div>
      <div className="absolute -right-40 -top-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-[#c9a227]/20 blur-3xl" />
      <div className="absolute -bottom-48 -left-32 -z-10 h-[26rem] w-[26rem] rounded-full bg-sky-400/10 blur-3xl" />

      <header className="mx-auto flex w-full max-w-6xl items-center px-6 pt-8 sm:px-10">
        <Link href={base} className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-only.svg" alt="" className="h-12 w-12" />
          <span className="leading-tight">
            <span className="block text-sm font-semibold tracking-wide">{copy.ministry}</span>
            <span className="block text-xs text-white/60">{copy.country}</span>
          </span>
        </Link>
      </header>

      <section className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-16 sm:px-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#c9a227]/40 bg-[#c9a227]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#e6c25a]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e6c25a]" />
            {copy.eyebrow}
          </p>

          <h1 className="text-4xl font-bold leading-tight sm:text-5xl">{copy.title}</h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
            {copy.description}
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href={base}
              className="inline-flex items-center gap-2 rounded-lg bg-[#c9a227] px-5 py-3 text-sm font-semibold text-[#06324a] shadow-lg shadow-black/20 transition hover:bg-[#dbb43a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e6c25a]"
            >
              <Home className="h-4 w-4" />
              {copy.home}
            </Link>
            <Link
              href={`${base}/contact`}
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Mail className="h-4 w-4" />
              {copy.contact}
            </Link>
          </div>

          <div className="mt-12 max-w-xl border-t border-white/10 pt-6">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-white/50">
              {copy.popular}
            </p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
              {copy.links.map((l) => (
                <li key={l.path}>
                  <Link
                    href={`${base}${l.path}`}
                    className="group flex items-center justify-between rounded-md py-2 text-sm text-white/80 transition hover:text-[#e6c25a]"
                  >
                    {l.label}
                    <ArrowRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div aria-hidden="true" className="relative hidden select-none justify-center lg:flex">
          <div className="relative">
            <span className="block bg-gradient-to-b from-[#f3d77a] via-[#c9a227] to-[#7a5d0f] bg-clip-text text-[11rem] font-black leading-none tracking-tighter text-transparent xl:text-[13rem]">
              404
            </span>
            <span className="absolute -bottom-4 left-1/2 h-px w-3/4 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#c9a227]/60 to-transparent" />
          </div>
        </div>
      </section>

    </main>
  );
}
