/** Static SEO copy keyed by public path (without locale prefix). */
export const PAGE_SEO: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Geological Institute of Ethiopia",
    description:
      "Promoting responsible mining and petroleum development in Ethiopia. Explore services, investment opportunities, news, and contact information.",
  },
  "/about": {
    title: "About the Institute",
    description:
      "Learn about the Geological Institute of Ethiopia: its history, leadership, mission, vision and values.",
  },
  "/services": {
    title: "Our Services",
    description:
      "Drilling, laboratory, geoscience data and consultancy services from the Geological Institute of Ethiopia.",
  },
  "/news": {
    title: "News & Updates",
    description:
      "Latest news, announcements, and updates from the Geological Institute of Ethiopia.",
  },
  "/contact": {
    title: "Contact Us",
    description:
      "Contact the Geological Institute of Ethiopia head office. Find address, email, phone, and inquiry options.",
  },
  "/contact/regional-offices": {
    title: "Regional Offices",
    description:
      "Find Geological Institute of Ethiopia regional office locations and contact details across Ethiopia.",
  },
  "/contact/tenders-and-vacancies": {
    title: "Tenders and Vacancies",
    description:
      "Browse current tenders and job vacancies published by the Geological Institute of Ethiopia.",
  },
};

export function getPageSeo(path: string) {
  return PAGE_SEO[path] ?? null;
}
