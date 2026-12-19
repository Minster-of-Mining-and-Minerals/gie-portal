import "./[locale]/globals.css";
import NotFoundView from "@/components/common/NotFoundView";
import { buildNotFoundCopy } from "@/lib/notFoundCopy";
import en from "../../messages/en.json";

// Shown for requests that never reach the [locale] segment, such as paths the
// middleware skips (anything with a dot). The root layout only passes children
// through, so this page must render its own <html> and <body>.
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="antialiased">
        <NotFoundView locale="en" copy={buildNotFoundCopy(en)} />
      </body>
    </html>
  );
}
