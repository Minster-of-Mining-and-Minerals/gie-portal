import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLiveSectionPage } from "@/lib/service-pages";
import { buildPageMetadata } from "@/lib/seo";
import { toLocale, type Section } from "@/lib/gie-sections";
import SectionPageView from "@/components/pages/gie-section/SectionPageView";

export type SectionRouteProps = {
  params: Promise<{ locale: string; slug: string }>;
};

/** generateMetadata for a /<section>/[slug] route. */
export async function sectionMetadata(key: Section["key"], { params }: SectionRouteProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const found = await getLiveSectionPage(key, slug);
  if (!found) return {};
  const lang = toLocale(locale);
  return buildPageMetadata({
    title: `${found.page.title[lang]} | ${found.section.title[lang]}`,
    description: found.page.summary[lang],
    path: `${found.section.base}/${slug}`,
    locale,
  });
}

/** Header, section tabs and content for one page of Services, Products or Geological Research. */
export default async function SectionPage({ sectionKey, params }: { sectionKey: Section["key"] } & SectionRouteProps) {
  const { locale, slug } = await params;
  const found = await getLiveSectionPage(sectionKey, slug);
  if (!found) notFound();

  return <SectionPageView section={found.section} page={found.page} lang={toLocale(locale)} />;
}
