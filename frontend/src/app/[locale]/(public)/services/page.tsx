import { redirect } from "@/i18n/navigation";
import { GIE_SECTIONS } from "@/lib/gie-sections";

/** /services has no landing page of its own: open the first page of the section. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const section = GIE_SECTIONS.services;
  redirect({ href: `${section.base}/${section.pages[0].slug}`, locale });
}
