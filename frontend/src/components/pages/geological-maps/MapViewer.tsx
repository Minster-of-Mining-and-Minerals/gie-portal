"use client";

import PdfViewer from "@/components/common/PdfViewer";
import { mapDownloadUrl, mapViewUrl } from "@/redux/api/geoMapApi";
import type { Locale } from "@/lib/gie-sections";

export type ViewedMap = { slug: string; title: string; scale?: string | null; canDownload: boolean };

const LOADING = { en: "Opening the map…", am: "ካርታው እየተከፈተ ነው…" };
const HINT = { en: "If the map doesn't show here, open it in a new tab.", am: "ካርታው እዚህ ካልታየ በአዲስ ትር ይክፈቱት።" };

/** The map's PDF in a large modal (the shared PDF viewer, with map wording). */
export default function MapViewer({ map, lang, onClose }: { map: ViewedMap | null; lang: Locale; onClose: () => void }) {
    return (
        <PdfViewer
            lang={lang}
            onClose={onClose}
            loadingText={LOADING}
            hintText={HINT}
            doc={
                map
                    ? {
                          id: map.slug,
                          title: map.title,
                          subtitle: map.scale,
                          viewUrl: mapViewUrl(map.slug),
                          downloadUrl: map.canDownload ? mapDownloadUrl(map.slug) : null,
                      }
                    : null
            }
        />
    );
}
