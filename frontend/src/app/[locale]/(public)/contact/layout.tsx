import type { Metadata } from "next";
import ContactLayoutClient from "./ContactLayoutClient";
import { buildPageMetadata } from "@/lib/seo";
import { PAGE_SEO } from "@/lib/seo-content";
import { toLocale } from "@/lib/gie-sections";
import { getPageHeaders, headerText, type HeaderText } from "@/lib/page-headers";

/** Built-in wording for each Contact tab, shown until its header is edited in the admin. */
const DESCRIPTION = "Contact us for more information";
const CONTACT_HEADERS = {
  "/contact": { key: "contact", title: "Federal Office" },
  "/contact/regional-offices": { key: "contact-regional-offices", title: "Regional Offices" },
  "/contact/tenders-and-vacancies": { key: "contact-tenders-and-vacancies", title: "Tenders and Vacancies" },
} as const;

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const seo = PAGE_SEO["/contact"];

  return buildPageMetadata({
    title: seo.title,
    description: seo.description,
    path: "/contact",
    locale,
  });
}

export default async function ContactLayout({ children, params }: Props) {
  const { locale } = await params;
  const lang = toLocale(locale);
  const rows = await getPageHeaders();
  const headers: Record<string, HeaderText> = {};
  for (const [path, { key, title }] of Object.entries(CONTACT_HEADERS)) {
    headers[path] = headerText(rows[key], lang, { title, description: DESCRIPTION });
  }
  return <ContactLayoutClient headers={headers}>{children}</ContactLayoutClient>;
}
