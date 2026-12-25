"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, FileText, Loader2, Maximize2, Minimize2 } from "lucide-react";
import type { Locale } from "@/lib/gie-sections";

const T = {
    loading: { en: "Opening the document…", am: "ሰነዱ እየተከፈተ ነው…" },
    download: { en: "Download", am: "አውርድ" },
    newTab: { en: "New tab", am: "አዲስ ትር" },
    newTabFull: { en: "Open in new tab", am: "በአዲስ ትር ክፈት" },
    full: { en: "Full screen", am: "ሙሉ ማያ" },
    exit: { en: "Exit full screen", am: "ከሙሉ ማያ ውጣ" },
    exitShort: { en: "Exit", am: "ውጣ" },
    hint: { en: "If the document doesn't show here, open it in a new tab.", am: "ሰነዱ እዚህ ካልታየ በአዲስ ትር ይክፈቱት።" },
} as const;

const tool =
    "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-golden-classic";

/**
 * A PDF read inside the page (the browser's own reader in a frame), with a toolbar for download,
 * a new tab and full screen. Full screen uses the browser's full screen, or a fixed layer where that
 * isn't available (iPhone).
 */
export default function EmbeddedPdfReader({
    title,
    viewUrl,
    downloadUrl,
    lang,
}: {
    title: string;
    viewUrl: string;
    downloadUrl?: string | null;
    lang: Locale;
}) {
    const t = (k: keyof typeof T) => T[k][lang];
    const box = useRef<HTMLDivElement>(null);
    const [mode, setMode] = useState<"native" | "overlay" | null>(null);
    const [loaded, setLoaded] = useState(false);
    const full = mode !== null;

    // Browser full screen: follow the browser (Esc or its own exit ends it).
    useEffect(() => {
        const onChange = () => {
            if (!document.fullscreenElement) setMode((m) => (m === "native" ? null : m));
        };
        document.addEventListener("fullscreenchange", onChange);
        return () => document.removeEventListener("fullscreenchange", onChange);
    }, []);

    // Fixed layer: Escape closes it, and the page behind does not scroll.
    useEffect(() => {
        if (mode !== "overlay") return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMode(null);
        document.addEventListener("keydown", onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = overflow;
        };
    }, [mode]);

    const toggle = async () => {
        if (mode === "native") return void (await document.exitFullscreen().catch(() => setMode(null)));
        if (mode === "overlay") return setMode(null);
        if (box.current?.requestFullscreen && document.fullscreenEnabled) {
            try {
                await box.current.requestFullscreen();
                return setMode("native");
            } catch {
                // Refused by the browser: use the fixed layer.
            }
        }
        setMode("overlay");
    };

    return (
        <div
            ref={box}
            // The fixed layer sits above the public navbar (z-[1000]).
            style={mode === "overlay" ? { zIndex: 1100 } : undefined}
            className={
                mode === "native"
                    ? "flex h-full w-full flex-col bg-earth-dark"
                    : mode === "overlay"
                      ? "fixed inset-0 flex flex-col bg-earth-dark"
                      : "overflow-hidden rounded-2xl border border-slate-200 bg-white"
            }
        >
            <div className="flex flex-wrap items-center justify-between gap-2 bg-earth-dark px-4 py-2.5 text-white">
                <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-4 w-4 flex-none text-golden-classic" aria-hidden />
                    <span className="truncate text-[13px] font-semibold">{title}</span>
                </div>
                <div className="flex items-center gap-1">
                    {downloadUrl ? (
                        <a href={downloadUrl} className={tool}>
                            <Download className="h-3.5 w-3.5" aria-hidden />
                            <span className="max-sm:sr-only">{t("download")}</span>
                        </a>
                    ) : null}
                    <a href={viewUrl} target="_blank" rel="noopener noreferrer" className={tool} title={t("newTabFull")}>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                        <span className="max-sm:sr-only">{t("newTab")}</span>
                    </a>
                    <button type="button" onClick={toggle} className={tool} aria-label={full ? t("exit") : t("full")}>
                        {full ? <Minimize2 className="h-3.5 w-3.5" aria-hidden /> : <Maximize2 className="h-3.5 w-3.5" aria-hidden />}
                        <span className="max-sm:hidden">{full ? t("exitShort") : t("full")}</span>
                    </button>
                </div>
            </div>
            <div className={`relative w-full bg-slate-100 ${full ? "flex-1" : "h-[75vh] min-h-[520px]"}`}>
                {!loaded ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-slate-500" aria-live="polite">
                        <Loader2 className="h-6 w-6 animate-spin text-golden-dark" aria-hidden />
                        {t("loading")}
                        <span className="text-xs text-slate-400">{t("hint")}</span>
                    </div>
                ) : null}
                <iframe
                    // Opens without the thumbnails panel (navpanes: Chrome and Edge, pagemode: Firefox).
                    src={`${viewUrl}#toolbar=1&navpanes=0&pagemode=none`}
                    title={title}
                    onLoad={() => setLoaded(true)}
                    className="relative h-full w-full border-0"
                />
            </div>
        </div>
    );
}
