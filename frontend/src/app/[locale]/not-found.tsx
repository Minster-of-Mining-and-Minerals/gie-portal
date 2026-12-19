import { getLocale, getMessages } from "next-intl/server";
import NotFoundView from "@/components/common/NotFoundView";
import { buildNotFoundCopy } from "@/lib/notFoundCopy";

// Localized 404 for any unknown page under /en or /am.
export default async function LocaleNotFound() {
  const locale = await getLocale();
  const messages = (await getMessages()) as unknown as Parameters<typeof buildNotFoundCopy>[0];

  return <NotFoundView locale={locale} copy={buildNotFoundCopy(messages)} />;
}
