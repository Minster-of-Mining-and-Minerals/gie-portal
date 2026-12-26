import Image from "next/image";
import {
  CheckCircle2,
  ArrowRight,
  FlaskConical,
  Gem,
  Wrench,
  Drill,
  LineChart,
  Droplet,
  Phone,
  Mail,
  MapPin,
  Map as MapIcon,
  Activity,
  FileText,
  ChevronRight,
  Flame,
  TriangleAlert,
  Users,
  type LucideIcon,
} from "lucide-react";
import PageHeader from "@/components/pages/home-page-components/PageHeader";
import ScrollGallery from "@/components/pages/gie-section/ScrollGallery";
import ResearchBody from "@/components/pages/research/ResearchBody";
import { Link } from "@/i18n/navigation";
import type { Locale, Section, SectionDetails, SectionIcon, SectionPageContent } from "@/lib/gie-sections";
import { sectionHeaderImage } from "@/lib/page-header-images";

/** Breadcrumb, sibling links and title photo for a section page header; shared with pages that have their own body (e.g. Publications). */
export function sectionHeader(section: Section, slug: string, lang: Locale) {
  const tabs = [
    ...(section.leadingTabs ?? []).map((t) => ({ label: t.label[lang], href: t.href, active: false })),
    ...section.pages.map((p) => ({
      label: p.title[lang],
      href: `${section.base}/${p.slug}`,
      active: p.slug === slug,
    })),
  ];
  const firstHref = tabs[0]?.href ?? section.base;
  const page = section.pages.find((p) => p.slug === slug);
  const breadcrumb = [
    { label: lang === "am" ? "መነሻ" : "Home", href: "/" },
    { label: section.title[lang], href: firstHref },
    { label: page ? page.title[lang] : slug },
  ];
  return { tabs, breadcrumb, image: sectionHeaderImage(section, slug) };
}

/**
 * Header, section tabs and content for one section page. Shared by the public route
 * (SectionPage) and the admin live preview, so both show exactly the same page.
 * Each part carries data-preview="<part>" so the preview can scroll to the part being edited.
 */
export default function SectionPageView({ section, page, lang }: { section: Section; page: SectionPageContent; lang: Locale }) {
  const slug = page.slug;
  const details = page.details;
  // Ignore an intro image that has no file yet (e.g. while it's being added in the admin preview).
  const figure = details?.introFigure?.src ? details.introFigure : undefined;
  // With a photo band, the introduction and the figures are shown on the photo instead.
  const band = details?.band;
  const { tabs, breadcrumb, image } = sectionHeader(section, slug, lang);

  return (
    <main className="min-h-screen bg-slate-50" data-preview="header">
      {/* Header: breadcrumb, page headline and summary, with the section tabs on its bottom edge */}
      <PageHeader
        title={page.title[lang]}
        description={page.summary[lang]}
        breadcrumb={breadcrumb}
        tabs={tabs}
        tabsLabel={section.title[lang]}
        image={image}
      />

      {page.research ? (
        <ResearchBody page={page} research={page.research} />
      ) : (
      <div className="bg-slate-50">
        <div className="max-w-7xl mx-auto px-6 py-12 md:py-16 space-y-14" lang="en">
          {band ? (
            <IntroBand page={page} band={band} />
          ) : (
          <section
            data-preview="intro"
            className={
              figure
                ? "grid items-center gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
                : "grid gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
            }
          >
            <div className="space-y-5 text-base leading-relaxed text-gray-700">
              {page.intro.map((para, i) => (
                <p key={i}>{para}</p>
              ))}

              {/* Pages with details carry their own contact block (or none); the rest keep the generic link */}
              {!details && (
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 font-semibold text-golden-dark hover:underline"
                >
                  {lang === "am" ? "አግኙን" : "Contact the Institute"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              {details?.stats?.length ? (
                <div data-preview="stats" className="grid gap-3 pt-2 sm:grid-cols-2">
                  {details.stats.map((s, i) => (
                    <div key={i} className="rounded-xl border border-slate-200 bg-white px-5 py-4">
                      <p className="text-2xl md:text-3xl font-bold leading-tight text-golden-dark">{s.value}</p>
                      <p className="mt-1 text-sm text-slate-500">{s.label}</p>
                    </div>
                  ))}
                </div>
              ) : null}

              {details?.chips ? (
                <div data-preview="chips" className="space-y-3 pt-2">
                  <p className="text-sm font-semibold text-earth-dark">{details.chips.title}</p>
                  <ul className="flex flex-wrap gap-2.5">
                    {details.chips.items.map((c, i) => (
                      <li key={i} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-earth-dark">
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* With an intro image, "What we offer" sits under the text as cards */}
              {figure ? (
                <ul data-preview="offer" aria-label={page.highlightsTitle} className="grid gap-3 pt-2 sm:grid-cols-2">
                  {page.highlights.map((h, i) => (
                    <li key={i} className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-white px-5 py-4">
                      <p className="font-semibold text-gray-900">{h.title}</p>
                      <p className="text-sm leading-relaxed text-gray-600">{h.text}</p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {figure ? (
              <figure data-preview="introFigure" className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6">
                <div className="relative h-72 w-full md:h-96">
                  <Image src={figure.src} alt={figure.alt} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-contain" />
                </div>
                {figure.caption ? <figcaption className="text-center text-[13px] text-slate-500">{figure.caption}</figcaption> : null}
              </figure>
            ) : (
            <div data-preview="offer">
              <h2 className="text-lg font-semibold text-golden-dark mb-4">{page.highlightsTitle}</h2>
              <ul className="space-y-5">
                {page.highlights.map((h, i) => (
                  <li key={i} className="flex gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-golden-dark" />
                    <div>
                      <p className="font-medium text-gray-900">{h.title}</p>
                      <p className="text-sm text-gray-600">{h.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            )}
          </section>
          )}

          {details ? <SectionDetailsBlocks details={details} galleryLabel={`${page.title.en} photos`} /> : null}
        </div>
      </div>
      )}
    </main>
  );
}


const CARD_ICONS: Record<SectionIcon, LucideIcon> = {
  flask: FlaskConical,
  gem: Gem,
  wrench: Wrench,
  drill: Drill,
  chart: LineChart,
  droplet: Droplet,
  map: MapIcon,
  wave: Activity,
  file: FileText,
  flame: Flame,
  alert: TriangleAlert,
  users: Users,
};
const CONTACT_ICONS = { phone: Phone, mail: Mail, pin: MapPin } as const;

/** The introduction and figures on a photo, with any tags and offer cards below it. */
function IntroBand({ page, band }: { page: SectionPageContent; band: NonNullable<SectionDetails["band"]> }) {
  const [lead, ...rest] = page.intro;
  const stats = page.details?.stats ?? [];
  const chips = page.details?.chips;
  return (
    <>
      <section data-preview="intro" className="relative overflow-hidden rounded-[20px] bg-earth-dark">
        {band.image.src ? (
          <Image src={band.image.src} alt={band.image.alt} fill priority sizes="(min-width: 1280px) 1232px, 100vw" className="object-cover" />
        ) : null}
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(57,35,20,.94)_0%,rgba(57,35,20,.8)_45%,rgba(57,35,20,.15)_100%)] max-md:bg-[rgba(57,35,20,.86)]"
        />
        <div data-preview="band" className="relative flex max-w-[640px] flex-col gap-4 px-6 py-10 sm:px-11 sm:py-12">
          {lead ? <p className="text-lg leading-normal text-white md:text-[22px]">{lead}</p> : null}
          {rest.map((para, i) => (
            <p key={i} className="text-base leading-relaxed text-[#E9DFD0]">
              {para}
            </p>
          ))}
          {stats.length ? (
            <ul data-preview="stats" className="mt-3 flex flex-wrap gap-5">
              {stats.map((s, i) => (
                <li key={i} className="min-w-0 flex-[1_1_140px]">
                  <p className="text-3xl font-bold leading-tight text-golden-soft md:text-[34px]">{s.value}</p>
                  <p className="mt-1 text-sm leading-snug text-[#E9DFD0]">{s.label}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      {chips ? (
        <div data-preview="chips" className="space-y-3">
          <p className="text-sm font-semibold text-earth-dark">{chips.title}</p>
          <ul className="flex flex-wrap gap-2.5">
            {chips.items.map((c, i) => (
              <li key={i} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-earth-dark">
                {c}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {page.highlights.length ? (
        <section data-preview="offer" className="space-y-5">
          <h2 className="text-2xl font-bold text-earth-dark">{page.highlightsTitle}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {page.highlights.map((h, i) => (
              <li key={i} className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-white px-5 py-4">
                <p className="font-semibold text-gray-900">{h.title}</p>
                <p className="text-sm leading-relaxed text-gray-600">{h.text}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

/** The optional blocks below the intro, in a fixed order. Each renders only when present. */
function SectionDetailsBlocks({ details, galleryLabel }: { details: SectionDetails; galleryLabel: string }) {
  const { gallery, steps, departments, strip, cards, table, callout, checklist, contact, sideList, audience, links } = details;
  return (
    <>
      {gallery?.length ? (
        <div data-preview="gallery">
          <ScrollGallery images={gallery} label={galleryLabel} />
        </div>
      ) : null}

      {steps ? (
        <section data-preview="steps" className="space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2 className="text-2xl font-bold text-earth-dark">{steps.title}</h2>
            {steps.intro ? <p className="text-base text-gray-600">{steps.intro}</p> : null}
          </div>
          <ol className="flex flex-wrap gap-x-2.5 gap-y-3.5">
            {steps.items.map((step, i) => (
              <li key={i} className="flex min-w-0 flex-[1_1_220px] items-stretch gap-2.5">
                <div className="flex min-w-0 flex-1 flex-col gap-3.5 rounded-2xl border border-slate-200 bg-white p-6">
                  <SheetGrid n={Math.min(2 ** i, 8)} />
                  <p className="text-2xl font-bold leading-tight text-golden-dark">{step.label}</p>
                  <ul className="space-y-2.5">
                    {step.entries.map((e, j) => (
                      <li key={j}>
                        <p className="text-[15px] font-semibold text-gray-900">{e.title}</p>
                        <p className="text-sm leading-relaxed text-gray-600">{e.text}</p>
                      </li>
                    ))}
                  </ul>
                </div>
                {i < steps.items.length - 1 ? (
                  <ChevronRight aria-hidden className="hidden h-5 w-5 flex-none self-center text-slate-400 lg:block" />
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {departments || strip ? (
        <section className="space-y-5">
          {departments ? (
            <div data-preview="departments" className="space-y-5">
              <div className="max-w-3xl space-y-2">
                <h2 className="text-2xl font-bold text-earth-dark">{departments.title}</h2>
                {departments.intro ? <p className="text-base text-gray-600">{departments.intro}</p> : null}
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {departments.items.map((dep, i) => {
                  const Icon = CARD_ICONS[dep.icon];
                  return (
                    <section key={i} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white px-7 py-6">
                      <div className="flex items-center gap-3.5">
                        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-secondary">
                          <Icon className="h-[22px] w-[22px] text-golden-dark" aria-hidden="true" />
                        </span>
                        <h3 className="text-lg font-bold leading-snug text-earth-dark">{dep.title}</h3>
                      </div>
                      <ul className="space-y-2.5">
                        {dep.items.map((item, j) => (
                          <li key={j} className="flex items-start gap-2.5 text-[15px] leading-normal text-gray-700">
                            <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] flex-none text-golden-dark" aria-hidden="true" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            </div>
          ) : null}

          {strip ? (
            <div data-preview="strip" className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-2xl border border-[#EDE3D2] bg-secondary px-7 py-6">
              <div className="flex flex-[1_1_320px] items-center gap-3.5">
                {(() => {
                  const Icon = CARD_ICONS[strip.icon];
                  return (
                    <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-white">
                      <Icon className="h-[22px] w-[22px] text-golden-dark" aria-hidden="true" />
                    </span>
                  );
                })()}
                <div>
                  <h2 className="text-lg font-bold text-earth-dark">{strip.title}</h2>
                  {strip.text ? <p className="text-sm text-gray-600">{strip.text}</p> : null}
                </div>
              </div>
              <ul className="flex flex-wrap gap-2.5">
                {strip.items.map((t, i) => (
                  <li key={i} className="rounded-full border border-[#EDE3D2] bg-white px-4 py-2 text-[15px] font-semibold text-earth-dark">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {cards ? (
        <section data-preview="cards" className="space-y-5">
          <h2 className="text-2xl font-bold text-earth-dark">{cards.title}</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {cards.items.map((c, i) => {
              const Icon = CARD_ICONS[c.icon];
              return (
                <div key={i} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-secondary">
                    <Icon className="h-5 w-5 text-golden-dark" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-semibold text-gray-900">{c.title}</h3>
                  <p className="text-sm leading-relaxed text-gray-600">{c.text}</p>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {table ? (
        <section data-preview="table" className="space-y-4">
          <h2 className="text-2xl font-bold text-earth-dark">{table.title}</h2>
          {table.intro ? <p className="max-w-3xl text-base text-gray-600">{table.intro}</p> : null}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[640px] text-left text-sm md:text-[15px]">
              <thead className="bg-secondary text-earth-dark">
                <tr>
                  {table.columns.map((col, c) => (
                    <th key={c} scope="col" className="px-5 py-3.5 font-semibold">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {table.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, i) =>
                      i === 0 ? (
                        <th key={i} scope="row" className="px-5 py-3.5 font-semibold text-gray-900">
                          {cell}
                        </th>
                      ) : (
                        <td key={i} className="px-5 py-3.5 text-gray-600">
                          {cell}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {callout ? (
        <section data-preview="callout" className="relative flex min-h-[400px] items-end overflow-hidden rounded-2xl bg-slate-700">
          {callout.image.src ? (
          <Image src={callout.image.src} alt={callout.image.alt} fill sizes="(min-width: 1280px) 1232px, 100vw" className="object-cover" style={{ objectPosition: "center 60%" }} />
          ) : null}
          <div className="relative m-4 max-w-[520px] space-y-3.5 rounded-xl bg-white px-7 py-6 sm:m-8">
            <h2 className="text-xl font-bold text-earth-dark">{callout.title}</h2>
            <ul className="space-y-3">
              {callout.items.map((c, i) => {
                const Icon = CARD_ICONS[c.icon];
                return (
                  <li key={i} className="flex items-start gap-3">
                    <Icon aria-hidden className="mt-0.5 h-5 w-5 flex-none text-golden-dark" />
                    <span className="text-[15px] text-gray-700">
                      <b className="font-semibold text-gray-900">{c.title}</b> {c.text}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {checklist || contact ? (
        <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {checklist ? (
            <div data-preview="checklist" className="rounded-2xl border border-[#EDE3D2] bg-secondary px-6 py-7 md:px-8">
              <h2 className="text-xl font-bold text-earth-dark">{checklist.title}</h2>
              {checklist.intro ? <p className="mt-2 text-sm text-gray-600">{checklist.intro}</p> : null}
              <ol className="mt-3">
                {checklist.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-3.5 border-b border-[#EDE3D2] py-3 last:border-b-0">
                    <span className="flex h-6 w-6 flex-none items-center justify-center rounded-md bg-golden-dark text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="text-[15px] leading-relaxed text-gray-700">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
          {contact ? (
            <div data-preview="contact" className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-7">
              <h2 className="text-xl font-bold text-earth-dark">{contact.title}</h2>
              {contact.items.map((c, i) => {
                const Icon = CONTACT_ICONS[c.icon];
                return (
                  <div key={i} className="flex items-start gap-3">
                    <Icon className="mt-0.5 h-[18px] w-[18px] flex-none text-golden-dark" aria-hidden="true" />
                    <div className="flex flex-col">
                      <span className="text-xs text-slate-500">{c.label}</span>
                      {c.href ? (
                        <a href={c.href} className="font-semibold text-gray-800 hover:text-golden-dark">
                          {c.value}
                        </a>
                      ) : (
                        <span className="font-semibold text-gray-800">{c.value}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </section>
      ) : null}

      {sideList ? (
        <section data-preview="sideList" className="grid gap-6 md:grid-cols-2">
          {sideList.image ? (
            <div className="relative min-h-[260px] overflow-hidden rounded-2xl bg-slate-200">
              <Image src={sideList.image.src} alt={sideList.image.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
            </div>
          ) : null}
          <div className="rounded-2xl border border-[#EDE3D2] bg-secondary px-6 py-7 md:px-8">
            <h2 className="text-xl font-bold text-earth-dark">{sideList.title}</h2>
            <ul className="mt-4 space-y-3">
              {sideList.items.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 text-[15px] text-gray-700">
                  <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] flex-none text-golden-dark" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      {audience ? (
        <section data-preview="audience" className="space-y-4">
          <h2 className="text-xl font-bold text-earth-dark">{audience.title}</h2>
          <ul className="flex flex-wrap gap-y-3.5">
            {audience.items.map((a, i) => (
              <li key={i} className="min-w-0 flex-[1_1_180px] border-l-2 border-golden-classic px-5 py-1 text-[15px] font-semibold text-earth-dark">
                {a}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {links ? (
        <section data-preview="links" className="space-y-4">
          <h2 className="text-xl font-bold text-earth-dark">{links.title}</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {links.items.map((l, i) => (
              <li key={i}>
                <Link
                  href={l.href}
                  className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 transition-colors hover:border-golden-classic"
                >
                  <span className="flex flex-col gap-1">
                    <span className="text-[17px] font-semibold text-gray-900">{l.title}</span>
                    {l.text ? <span className="text-sm text-gray-600">{l.text}</span> : null}
                  </span>
                  <ArrowRight className="h-5 w-5 flex-none text-golden-dark transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

/** A square split into n x n map sheets: the finer the scale, the more sheets. */
function SheetGrid({ n }: { n: number }) {
  const size = 56;
  const step = size / n;
  const lines = Array.from({ length: n - 1 }, (_, i) => (i + 1) * step);
  return (
    <svg aria-hidden width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" className="text-golden-dark">
      <rect x=".75" y=".75" width={size - 1.5} height={size - 1.5} rx="4" fill="#FAF4EA" stroke="currentColor" strokeWidth="1.5" />
      <g stroke="currentColor" strokeWidth="1" opacity=".7">
        {lines.map((v) => (
          <path key={v} d={`M${v} 0V${size}M0 ${v}H${size}`} />
        ))}
      </g>
    </svg>
  );
}
