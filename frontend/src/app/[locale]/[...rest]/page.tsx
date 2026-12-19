import { notFound } from "next/navigation";

// Sends unknown paths under a locale to [locale]/not-found.tsx,
// so they get the localized 404 inside the locale layout.
export default function CatchAllPage() {
  notFound();
}
