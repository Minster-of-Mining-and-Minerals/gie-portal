import Image from "next/image";
import { Link } from "@/i18n/navigation";
import type { ResearchDetails, SectionPageContent } from "@/lib/gie-sections";
import { ICONS } from "@/components/pages/research/icons";
import ProcessTrack from "@/components/pages/research/ProcessTrack";
import SheetIndex from "@/components/pages/research/SheetIndex";
import ZoomStages from "@/components/pages/research/ZoomStages";
import MapMagnifier from "@/components/pages/research/MapMagnifier";
import SurveyTimeline from "@/components/pages/research/SurveyTimeline";

const WRAP = "mx-auto max-w-7xl px-5 sm:px-8";

/**
 * Body of a Geological Research department page. Each block is optional, so departments can use
 * different layouts: an intro with "At a glance" (or a map with a magnifier), stages that zoom in on
 * a target, a process track, what the department works on, how it works, a coverage map, a timeline,
 * samples and laboratory methods, and where the results go. Body text is English, like the other
 * section pages.
 */
export default function ResearchBody({ page, research }: { page: SectionPageContent; research: ResearchDetails }) {
  const { glance, stages, groups, methods, timeline, links, mapFeature, process, coverage, lab, sheets, hazards, tests } = research;
  const cards = methods?.cards || methods?.items.some((m) => m.note);

  return (
    <div lang="en">
      {mapFeature ? (
        <section data-preview="intro" className="bg-slate-50">
          <div className={`${WRAP} grid items-start gap-10 py-12 md:py-14 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12`}>
            <figure className="flex flex-col gap-3">
              <MapMagnifier {...mapFeature.image} hint="Move over the map to magnify" />
              <figcaption className="text-sm leading-normal text-slate-600">{mapFeature.caption}</figcaption>
            </figure>
            <div className="flex flex-col gap-[18px]">
              <h2 className="text-2xl font-bold tracking-[-0.015em] text-earth-dark md:text-[26px]">{research.introTitle}</h2>
              {page.intro.map((para, i) => (
                <p key={i} className="text-base leading-[1.7] text-slate-700 md:text-[17px]">
                  {para}
                </p>
              ))}
              {mapFeature.office ? <OfficeNote office={mapFeature.office} /> : null}
              {mapFeature.facts ? (
                <div className="mt-1.5 rounded-2xl border border-slate-200 bg-white px-[22px] pb-2 pt-1.5">
                  <h3 className="mb-2 mt-3 text-[15px] font-bold text-golden-dark">{mapFeature.facts.title}</h3>
                  <dl>
                    {mapFeature.facts.items.map((f) => (
                      <div key={f.label} className="flex justify-between gap-4 border-t border-slate-200 py-[11px]">
                        <dt className="text-sm text-slate-500">{f.label}</dt>
                        <dd className="text-right text-[14.5px] font-semibold text-earth-dark">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ) : (
      <section data-preview="intro" className="bg-slate-50">
        <div className={`${WRAP} grid items-start gap-10 py-12 md:py-14 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14`}>
          <div className="flex max-w-[720px] flex-col gap-[18px]">
            <h2 className="text-2xl font-bold tracking-[-0.015em] text-earth-dark md:text-[26px]">{research.introTitle}</h2>
            {page.intro.map((para, i) => (
              <p key={i} className="text-base leading-[1.7] text-slate-700 md:text-lg">
                {para}
              </p>
            ))}
            {research.office ? <OfficeNote office={research.office} /> : null}
          </div>
          {glance ? (
            <aside aria-labelledby="glance-title" className="rounded-[18px] border border-slate-200 bg-white px-6 pb-2.5 pt-2">
              <h2 id="glance-title" className="mb-3 mt-3.5 text-base font-bold text-golden-dark">
                {glance.title}
              </h2>
              <dl>
                {glance.items.map((g) => (
                  <div key={g.label} className="flex flex-col gap-1 border-t border-slate-200 py-3.5">
                    <dt className="text-[13px] text-slate-500">{g.label}</dt>
                    <dd className="text-[15.5px] font-semibold leading-snug text-earth-dark">{g.value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          ) : null}
        </div>
      </section>
      )}

      {sheets ? (
        <section data-preview="sheets" className="bg-white" aria-labelledby="sheets-title">
          <div className={`${WRAP} py-14`}>
            <SheetIndex sheets={sheets} />
          </div>
        </section>
      ) : null}

      {process ? (
        <section data-preview="process" className="bg-white" aria-labelledby="process-title">
          <div className={`${WRAP} py-14`}>
            <div className="mb-[26px] flex flex-col gap-2">
              <h2 id="process-title" className="text-2xl font-bold tracking-[-0.015em] text-earth-dark md:text-[26px]">
                {process.title}
              </h2>
              {process.intro ? <p className="text-base leading-relaxed text-slate-600 md:text-[16.5px]">{process.intro}</p> : null}
            </div>
            <ProcessTrack steps={process.items} />
          </div>
        </section>
      ) : null}

      {stages ? (
        <div data-preview="stages">
          <ZoomStages stages={stages} />
        </div>
      ) : null}

      {groups ? (
        <section data-preview="groups" className="bg-slate-50" aria-labelledby="groups-title">
          <div className={`${WRAP} pb-5 pt-14 md:pt-[60px]`}>
            <div className="flex max-w-[720px] flex-col gap-2.5">
              <h2 id="groups-title" className="text-2xl font-bold tracking-[-0.015em] text-earth-dark md:text-[26px]">
                {groups.title}
              </h2>
              {groups.intro ? <p className="text-base leading-relaxed text-slate-700 md:text-[17px]">{groups.intro}</p> : null}
            </div>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {groups.items.map((g) => {
                const Icon = ICONS[g.icon];
                return (
                  <li key={g.title} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-[22px]">
                    <span className="flex items-center gap-3">
                      <span
                        className="grid h-10 w-10 flex-none place-items-center rounded-xl"
                        style={{ backgroundColor: `${g.color}1F`, color: g.color }}
                      >
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <h3 className="text-[17px] font-bold text-earth-dark">{g.title}</h3>
                    </span>
                    <p className="text-[15px] leading-relaxed text-slate-600">{g.text}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {methods ? (
        <section data-preview="methods" className="bg-slate-50" aria-labelledby="methods-title">
          <div className={`${WRAP} pb-2 pt-11`}>
            <h2 id="methods-title" className="text-2xl font-bold tracking-[-0.015em] text-earth-dark md:text-[26px]">
              {methods.title}
            </h2>
            {methods.intro ? <p className="mt-2 text-base leading-relaxed text-slate-600 md:text-[16.5px]">{methods.intro}</p> : null}
            {cards ? (
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {methods.items.map((m) => {
                  const Icon = ICONS[m.icon];
                  return (
                    <li key={m.title} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-[22px]">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-secondary text-golden-dark">
                        <Icon className="h-[22px] w-[22px]" aria-hidden />
                      </span>
                      <h3 className="text-[17px] font-bold leading-snug text-earth-dark">{m.title}</h3>
                      <p className="text-[15px] leading-relaxed text-slate-600">{m.text}</p>
                      {m.note ? (
                        <p className="mt-auto border-t border-slate-200 pt-2.5 text-[13.5px] font-semibold text-golden-dark">{m.note}</p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
            <ul className="mt-6 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
              {methods.items.map((m) => {
                const Icon = ICONS[m.icon];
                return (
                  <li key={m.title} className="flex items-start gap-3.5">
                    <span className="grid h-[46px] w-[46px] flex-none place-items-center rounded-full border-2 border-golden-classic text-golden-dark">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="flex flex-col gap-1">
                      <h3 className="text-[16.5px] font-bold text-earth-dark">{m.title}</h3>
                      <p className="text-[15px] leading-normal text-slate-600">{m.text}</p>
                    </span>
                  </li>
                );
              })}
            </ul>
            )}
          </div>
        </section>
      ) : null}

      {timeline ? (
        <section data-preview="timeline" className="mt-10 bg-white" aria-labelledby="timeline-title">
          <div className={`${WRAP} pb-12 pt-14`}>
            <h2 id="timeline-title" className="text-2xl font-bold tracking-[-0.015em] text-earth-dark md:text-[26px]">
              {timeline.title}
            </h2>
            {timeline.intro ? <p className="mt-2 text-base leading-relaxed text-slate-600 md:text-[16.5px]">{timeline.intro}</p> : null}
            <div className="mt-[18px]">
              <SurveyTimeline timeline={timeline} />
            </div>
          </div>
        </section>
      ) : null}

      {coverage ? (
        <section data-preview="coverage" className="bg-slate-50" aria-labelledby="coverage-title">
          <div className={`${WRAP} grid items-start gap-10 pb-5 pt-14 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]`}>
            <figure className="flex flex-col gap-2.5">
              <Image
                src={coverage.image.src}
                unoptimized={!coverage.image.src.startsWith("/")}
                alt={coverage.image.alt}
                width={coverage.image.width}
                height={coverage.image.height}
                sizes="(min-width: 1024px) 55vw, 100vw"
                className="h-auto w-full rounded-2xl border border-slate-200 bg-white"
              />
              <figcaption className="text-sm text-slate-600">{coverage.caption}</figcaption>
            </figure>
            <div className="flex flex-col gap-3">
              <h2 id="coverage-title" className="text-2xl font-bold tracking-[-0.015em] text-earth-dark">
                {coverage.title}
              </h2>
              {coverage.intro ? <p className="text-[15.5px] leading-relaxed text-slate-600">{coverage.intro}</p> : null}
              <ol>
                {coverage.items.map((it) => (
                  <li key={it.n} className="grid grid-cols-[30px_minmax(0,1fr)] items-start gap-3 rounded-lg border-t border-slate-200 px-2.5 py-[11px] transition-colors hover:bg-[rgba(228,180,83,.16)]">
                    <span
                      className="grid h-[26px] w-[26px] place-items-center rounded-[7px] text-[13px] font-extrabold text-white"
                      style={{ backgroundColor: it.color }}
                      aria-hidden
                    >
                      {it.n}
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-[15px] font-bold leading-snug text-earth-dark">
                        <span className="sr-only">{it.n}. </span>
                        {it.title}
                      </span>
                      <span className="text-[13px] text-slate-600">{it.region}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      ) : null}

      {lab ? (
        <section data-preview="lab" className="bg-slate-50">
          <div className={`${WRAP} grid gap-10 pb-2 pt-11 lg:grid-cols-2`}>
            <div className="flex flex-col gap-3.5">
              <h2 className="text-[22px] font-bold tracking-[-0.015em] text-earth-dark">{lab.samplesTitle}</h2>
              <ul className="flex flex-wrap gap-2">
                {lab.samples.map((s) => (
                  <li key={s} className="rounded-full border border-[#EADCC4] bg-secondary px-3 py-1.5 text-[13.5px] font-semibold text-earth-dark">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3.5">
              <h2 className="text-[22px] font-bold tracking-[-0.015em] text-earth-dark">{lab.methodsTitle}</h2>
              <ul className="grid gap-3 sm:grid-cols-3">
                {lab.methods.map((m) => (
                  <li key={m.code} className="flex flex-col gap-1 rounded-[14px] border border-slate-200 bg-white px-[18px] py-4">
                    <b className="text-[22px] tracking-[.02em] text-earth-dark">{m.code}</b>
                    <span className="text-sm text-slate-600">{m.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      {hazards || tests ? (
        <section data-preview="hazards" className="bg-slate-50">
          <div className={`${WRAP} grid gap-8 pb-2 pt-10 md:grid-cols-2 lg:grid-cols-3`}>
            {hazards ? (
              <div className="flex flex-col gap-3">
                <h2 className="text-[22px] font-bold tracking-[-0.015em] text-earth-dark">{hazards.title}</h2>
                <ul>
                  {hazards.items.map((hz) => {
                    const Icon = ICONS[hz.icon];
                    return (
                      <li key={hz.title} className="flex gap-3 border-t border-slate-200 py-3">
                        <Icon className="mt-0.5 h-5 w-5 flex-none text-golden-dark" aria-hidden />
                        <span className="flex flex-col gap-0.5">
                          <h3 className="text-[15.5px] font-bold text-earth-dark">{hz.title}</h3>
                          <p className="text-sm leading-relaxed text-slate-600">{hz.text}</p>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
            {tests?.map((t) => {
              const Icon = ICONS[t.icon];
              return (
                <div key={t.title} className="flex flex-col gap-3">
                  <h2 className="flex items-center gap-2.5 text-[19px] font-bold text-earth-dark">
                    <Icon className="h-[22px] w-[22px] text-golden-dark" aria-hidden />
                    {t.title}
                  </h2>
                  <p className="text-[15px] leading-relaxed text-slate-600">{t.text}</p>
                  <ul className="flex flex-wrap gap-2">
                    {t.items.map((x) => (
                      <li key={x} className="rounded-full border border-[#EADCC4] bg-secondary px-3 py-1.5 text-[13.5px] font-semibold text-earth-dark">
                        {x}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {links ? (
        <section data-preview="links" className="bg-slate-50" aria-labelledby="links-title">
          <div className={`${WRAP} pb-16 pt-14`}>
            <h2 id="links-title" className="text-2xl font-bold tracking-[-0.015em] text-earth-dark">
              {links.title}
            </h2>
            <ul className="mt-[22px] grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {links.items.map((l) => {
                const Icon = ICONS[l.icon];
                return (
                  <li key={l.href} className="flex">
                    <Link
                      href={l.href}
                      className="flex w-full items-start gap-3.5 rounded-[14px] border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-golden-classic focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-golden-classic motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                    >
                      <span className="grid h-[42px] w-[42px] flex-none place-items-center rounded-xl bg-secondary text-golden-dark">
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="text-base font-bold text-earth-dark">{l.title}</span>
                        <span className="text-[14.5px] leading-normal text-slate-600">{l.text}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}
    </div>
  );
}

/** "Part of the … Executive Office, with …" */
function OfficeNote({ office }: { office: { name: string; with: string[] } }) {
  const others = office.with.length > 1 ? `${office.with.slice(0, -1).join(", ")} and ${office.with.at(-1)}` : office.with[0];
  return (
    <p className="text-[14.5px] leading-relaxed text-slate-600">
      Part of the <b className="text-golden-dark">{office.name}</b>
      {others ? `, with ${others}` : ""}.
    </p>
  );
}
