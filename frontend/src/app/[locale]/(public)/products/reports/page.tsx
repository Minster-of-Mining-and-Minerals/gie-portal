import { Suspense } from "react";
import type { Metadata } from "next";
import PageHeader from "@/components/pages/home-page-components/PageHeader";
import { sectionHeader } from "@/components/pages/gie-section/SectionPageView";
import ReportList from "@/components/pages/reports/ReportList";
import { GIE_SECTIONS, toLocale } from "@/lib/gie-sections";
import { buildPageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

const SLUG = "reports";
const section = GIE_SECTIONS.products;
const page = section.pages.find((p) => p.slug === SLUG)!;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const lang = toLocale(locale);
  return buildPageMetadata({
    title: `${page.title[lang]} | ${section.title[lang]}`,
    description: page.summary[lang],
    path: `${section.base}/${SLUG}`,
    locale,
  });
}

/** The reports list: type rail, search and filters, and each report's abstract linking to its page. */
export default async function ReportsPage({ params }: Props) {
  const { locale } = await params;
  const lang = toLocale(locale);
  const { tabs, breadcrumb, image } = sectionHeader(section, SLUG, lang);

  return (
    <main className="min-h-screen bg-slate-50">
      <PageHeader
        title={page.title[lang]}
        description={page.summary[lang]}
        breadcrumb={breadcrumb}
        tabs={tabs}
        image={image}
        tabsLabel={section.title[lang]}
      />
      {/* The filters live in the URL, which is read on the client */}
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <ReportList lang={lang} />
      </Suspense>
    </main>
  );
}
