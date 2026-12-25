import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getLiveSection } from "@/lib/service-pages";
import { toLocale, type SectionImage, type SectionPageContent } from "@/lib/gie-sections";

const LABELS = {
    en: { all: "All services", more: "Learn more" },
    am: { all: "ሁሉም አገልግሎቶች", more: "ተጨማሪ ይመልከቱ" },
};

/** The first photo a service page has: its gallery, then the other image blocks. */
function coverOf(page: SectionPageContent): SectionImage | undefined {
    const d = page.details;
    if (!d) return undefined;
    return [d.gallery?.[0], d.band?.image, d.introFigure, d.sideList?.image ?? undefined, d.callout?.image].find(
        (img): img is SectionImage => !!img?.src,
    );
}

/**
 * Home page: the four services as photo-and-text cards, two per row.
 * Titles, summaries and photos come from Admin → Service pages (built-in content if the API is down).
 */
export default async function ServicesSection() {
    const lang = toLocale(await getLocale());
    const t = await getTranslations();
    const section = await getLiveSection("services");
    const l = LABELS[lang];
    if (!section.pages.length) return null;

    return (
        <section aria-labelledby="home-services-title" className="w-full bg-secondary py-16 md:py-20">
            <div className="mx-auto max-w-7xl px-6">
                <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
                    <div className="max-w-2xl">
                        <h2 id="home-services-title" className="text-2xl font-bold text-golden-dark sm:text-3xl">
                            {t("services_page.title")}
                        </h2>
                        <div aria-hidden className="mt-3 h-1 w-20 rounded-full bg-golden-dark" />
                        <p className="mt-4 text-base leading-relaxed text-slate-600 md:text-[17px]">
                            {section.description[lang]}
                        </p>
                    </div>
                    <Link
                        href={section.base}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-[15px] font-semibold text-earth-dark transition hover:border-golden-dark hover:text-golden-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-dark focus-visible:ring-offset-2"
                    >
                        {l.all}
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>

                <ul className="grid gap-5 md:grid-cols-2">
                    {section.pages.map((page) => {
                        const cover = coverOf(page);
                        return (
                            <li key={page.slug}>
                                <Link
                                    href={`${section.base}/${page.slug}`}
                                    className="group grid h-full grid-cols-[120px_1fr] overflow-hidden rounded-[20px] border border-[#EADCC4] bg-white shadow-[0_1px_2px_rgba(57,35,20,0.06)] transition hover:shadow-[0_18px_36px_-22px_rgba(57,35,20,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-dark focus-visible:ring-offset-2 sm:grid-cols-[200px_1fr]"
                                >
                                    <span className="relative block min-h-[160px] overflow-hidden bg-earth-dark sm:min-h-[200px]">
                                        {cover && (
                                            <Image
                                                src={cover.src}
                                                alt={cover.alt}
                                                fill
                                                unoptimized
                                                sizes="200px"
                                                className="object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none"
                                            />
                                        )}
                                    </span>
                                    <span className="flex flex-col justify-center gap-2.5 p-5 sm:px-7 sm:py-6">
                                        <span className="text-lg font-bold text-earth-dark sm:text-[21px]">
                                            {page.title[lang]}
                                        </span>
                                        <span className="text-[15px] leading-relaxed text-slate-600">
                                            {page.summary[lang]}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-golden-dark">
                                            {l.more}
                                            <ArrowRight className="h-[15px] w-[15px] transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
                                        </span>
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}
