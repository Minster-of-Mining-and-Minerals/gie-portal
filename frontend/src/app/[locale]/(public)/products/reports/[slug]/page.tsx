import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHeader from "@/components/pages/home-page-components/PageHeader";
import { sectionHeader } from "@/components/pages/gie-section/SectionPageView";
import ReportDetailView from "@/components/pages/reports/ReportDetailView";
import { typeName } from "@/components/pages/reports/reportUi";
import { GIE_SECTIONS, toLocale } from "@/lib/gie-sections";
import { getProductsSection } from "@/lib/page-headers";
import { buildPageMetadata } from "@/lib/seo";
import { fetchPublicReport } from "@/lib/server-api";

type Props = { params: Promise<{ locale: string; slug: string }> };

const SECTION_SLUG = "reports";
const section = GIE_SECTIONS.products;
const listPage = section.pages.find((p) => p.slug === SECTION_SLUG)!;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const lang = toLocale(locale);
  const found = await fetchPublicReport(slug);
  if (!found) return { title: listPage.title[lang], robots: { index: false } };
  const r = found.report;
  const title = (lang === "am" && r.title_am) || r.title;
  const abstract = (lang === "am" && r.abstract_am) || r.abstract || listPage.summary[lang];
  return buildPageMetadata({
    title: `${title} | ${listPage.title[lang]}`,
    description: abstract.replace(/\s+/g, " ").slice(0, 160),
    path: `${section.base}/${SECTION_SLUG}/${r.slug}`,
    locale,
  });
}

/** One report: header with its title, then the cover, details, abstract, contents and citation. */
export default async function ReportPage({ params }: Props) {
  const { locale, slug } = await params;
  const lang = toLocale(locale);
  const found = await fetchPublicReport(slug);
  if (!found) notFound();
  const { report, related } = found;

  const title = (lang === "am" && report.title_am) || report.title;
  const area = (lang === "am" && report.area_am) || report.area;
  const subtitle = [typeName(report.type, lang), area, report.year].filter(Boolean).join(" · ");
  // Saved header titles also rename the section tabs and the link back to the list.
  const live = await getProductsSection();
  const liveList = live.pages.find((p) => p.slug === SECTION_SLUG) ?? listPage;
  const { tabs, breadcrumb, image } = sectionHeader(live, SECTION_SLUG, lang);
  // Reports becomes a link back to the list; the report title is the current page.
  const crumbs = [
    ...breadcrumb.slice(0, -1),
    { label: liveList.title[lang], href: `${section.base}/${SECTION_SLUG}` },
    { label: title },
  ];

  return (
    <main className="min-h-screen bg-slate-50">
      <PageHeader title={title} description={subtitle} breadcrumb={crumbs} tabs={tabs} tabsLabel={section.title[lang]} image={image} />
      <ReportDetailView report={report} related={related} lang={lang} />
    </main>
  );
}
