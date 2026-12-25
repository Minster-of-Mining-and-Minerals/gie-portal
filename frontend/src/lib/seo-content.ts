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
      "Mineral licensing, geological information, laboratory services, petroleum support, and investment promotion from the Geological Institute of Ethiopia.",
  },
  "/investigating-in-ethiopia": {
    title: "Investing in Ethiopia",
    description:
      "Discover investment opportunities in Ethiopia's mining, petroleum, and geothermal sectors with the Geological Institute of Ethiopia.",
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
  "/mining": {
    title: "Mining Sector",
    description:
      "Overview of Ethiopia's mining sector, licensing, data, gemstones, and application processes.",
  },
  "/geothermal": {
    title: "Geothermal Sector",
    description:
      "Geothermal resources, research, laboratories, and training programs under the Geological Institute of Ethiopia.",
  },
  "/petroleum": {
    title: "Petroleum Sector",
    description:
      "Petroleum legislation, resources, and application guidance from the Geological Institute of Ethiopia.",
  },
  "/asm": {
    title: "Artisanal & Small-Scale Mining",
    description:
      "Information on artisanal and small-scale mining (ASM) programs and support in Ethiopia.",
  },
};

export function getPageSeo(path: string) {
  return PAGE_SEO[path] ?? null;
}
