import { redirect } from "@/i18n/navigation";
import { GIE_SECTIONS } from "@/lib/gie-sections";

/** /research has no landing page of its own: open the first page of the section. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const section = GIE_SECTIONS.research;
  redirect({ href: `${section.base}/${section.pages[0].slug}`, locale });
}
