import type { Metadata } from "next";
import PageHeader from "@/components/pages/home-page-components/PageHeader";
import { sectionHeader } from "@/components/pages/gie-section/SectionPageView";
import MapCatalogue from "@/components/pages/geological-maps/MapCatalogue";
import { GIE_SECTIONS, toLocale } from "@/lib/gie-sections";
import { buildPageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

const SLUG = "geological-maps";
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

/** The geological maps catalogue: one tab per map type, with that type's maps as cards. */
export default async function GeologicalMapsPage({ params }: Props) {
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
      <MapCatalogue lang={lang} />
    </main>
  );
}
