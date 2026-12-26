import type { NotFoundCopy } from "@/components/common/NotFoundView";

type Messages = {
  nav: Record<string, string>;
  not_found: Omit<NotFoundCopy, "links">;
};

const LINKS: { key: string; path: string }[] = [
  { key: "services", path: "/services" },
  { key: "products", path: "/products/publications" },
  { key: "research", path: "/research/mineral-exploration" },
  { key: "news", path: "/news" },
  { key: "about", path: "/about" },
  { key: "contact", path: "/contact" },
];

export function buildNotFoundCopy(messages: Messages): NotFoundCopy {
  return {
    ...messages.not_found,
    links: LINKS.map(({ key, path }) => ({ label: messages.nav[key] ?? key, path })),
  };
}
