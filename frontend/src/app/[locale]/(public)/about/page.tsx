import type { Metadata } from "next";
import PageHeader from "@/components/pages/home-page-components/PageHeader";
import { HEADER_IMAGES } from "@/lib/page-header-images";
import AboutPageView from "@/components/pages/about/AboutPageView";
import { ABOUT_TEXT } from "@/components/pages/about/aboutContent";
import { toLocale } from "@/lib/gie-sections";
import { getPageHeader } from "@/lib/page-headers";
import { buildPageMetadata } from "@/lib/seo";
import { PAGE_SEO } from "@/lib/seo-content";

type Props = {
    params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const seo = PAGE_SEO["/about"];

    return buildPageMetadata({
        title: seo.title,
        description: seo.description,
        path: "/about",
        locale,
    });
}

/** About GIE: one page with background and history, leadership, and mission, vision and values. */
export default async function AboutPage({ params }: Props) {
    const { locale } = await params;
    const lang = toLocale(locale);
    const t = ABOUT_TEXT[lang];
    const header = await getPageHeader("about", lang, { title: t.title, description: t.tagline });

    return (
        <main className="min-h-screen bg-slate-50">
            <PageHeader
                title={header.title}
                image={header.image ?? HEADER_IMAGES.about}
                description={header.description}
                breadcrumb={[{ label: t.home, href: "/" }, { label: header.title }]}
            />
            <AboutPageView lang={lang} />
        </main>
    );
}
