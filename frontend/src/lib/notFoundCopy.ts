import type { NotFoundCopy } from "@/components/common/NotFoundView";

type Messages = {
  nav: Record<string, string>;
  not_found: Omit<NotFoundCopy, "links">;
};

const LINKS: { key: string; path: string }[] = [
  { key: "mining", path: "/mining" },
  { key: "petroleum", path: "/petroleum" },
  { key: "geology", path: "/geothermal" },
  { key: "news", path: "/news" },
  { key: "services", path: "/services" },
  { key: "about", path: "/about" },
];

export function buildNotFoundCopy(messages: Messages): NotFoundCopy {
  return {
    ...messages.not_found,
    links: LINKS.map(({ key, path }) => ({ label: messages.nav[key] ?? key, path })),
  };
}
