import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHeader from "@/components/pages/home-page-components/PageHeader";
import { sectionHeader } from "@/components/pages/gie-section/SectionPageView";
import PublicationDetailView from "@/components/pages/publications/PublicationDetailView";
import { GIE_SECTIONS, toLocale } from "@/lib/gie-sections";
import { getProductsSection } from "@/lib/page-headers";
import { buildPageMetadata } from "@/lib/seo";
import { fetchPublicPublication } from "@/lib/server-api";

type Props = { params: Promise<{ locale: string; slug: string }> };

const SECTION_SLUG = "publications";
const section = GIE_SECTIONS.products;
const listPage = section.pages.find((p) => p.slug === SECTION_SLUG)!;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const lang = toLocale(locale);
  const found = await fetchPublicPublication(slug);
  if (!found) return { title: listPage.title[lang], robots: { index: false } };
  const p = found.publication;
  const title = (lang === "am" && p.title_am) || p.title;
  const summary = (lang === "am" && p.summary_am) || p.summary || listPage.summary[lang];
  return buildPageMetadata({
    title: `${title} | ${listPage.title[lang]}`,
    description: summary.replace(/\s+/g, " ").slice(0, 160),
    path: `${section.base}/${SECTION_SLUG}/${p.slug}`,
    locale,
  });
}

/** One publication with its reader, opened from "Read online" on the publications page. */
export default async function PublicationPage({ params }: Props) {
  const { locale, slug } = await params;
  const lang = toLocale(locale);
  const found = await fetchPublicPublication(slug);
  if (!found) notFound();
  const { publication, related } = found;

  const title = (lang === "am" && publication.title_am) || publication.title;
  const series = publication.category ? (lang === "am" && publication.category.name_am) || publication.category.name : null;
  const subtitle = [series, publication.year].filter(Boolean).join(" · ");
  // Saved header titles also rename the section tabs and the link back to the list.
  const live = await getProductsSection();
  const liveList = live.pages.find((p) => p.slug === SECTION_SLUG) ?? listPage;
  const { tabs, breadcrumb, image } = sectionHeader(live, SECTION_SLUG, lang);
  // Publications becomes a link back to the library; the title is the current page.
  const crumbs = [
    ...breadcrumb.slice(0, -1),
    { label: liveList.title[lang], href: `${section.base}/${SECTION_SLUG}` },
    { label: title },
  ];

  return (
    <main className="min-h-screen bg-slate-50">
      <PageHeader title={title} description={subtitle} breadcrumb={crumbs} tabs={tabs} tabsLabel={section.title[lang]} image={image} />
      <PublicationDetailView publication={publication} related={related} lang={lang} />
    </main>
  );
}
