"use client";

import { useRef, useState } from "react";
import { Download, ExternalLink, Loader2, X } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Dialog, DialogClose, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import type { Locale } from "@/lib/gie-sections";

/** What the viewer shows: `id` changes when another document is opened. */
export type ViewedPdf = { id: string; title: string; subtitle?: string | null; viewUrl: string; downloadUrl?: string | null };
type Bilingual = { en: string; am: string };

const T = {
    loading: { en: "Opening the PDF…", am: "PDF እየተከፈተ ነው…" },
    hint: { en: "If the PDF doesn't show here, open it in a new tab.", am: "PDF እዚህ ካልታየ በአዲስ ትር ይክፈቱት።" },
    newTab: { en: "Open in new tab", am: "በአዲስ ትር ክፈት" },
    download: { en: "Download PDF", am: "PDF አውርድ" },
    close: { en: "Close", am: "ዝጋ" },
} as const;

const btn =
    "inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-golden-dark";

/** A PDF in a large modal, read in the browser's own PDF reader. Shared by maps and reports. */
export default function PdfViewer({
    doc,
    lang,
    onClose,
    loadingText = T.loading,
    hintText = T.hint,
}: {
    doc: ViewedPdf | null;
    lang: Locale;
    onClose: () => void;
    loadingText?: Bilingual;
    hintText?: Bilingual;
}) {
    const [loadedId, setLoadedId] = useState<string | null>(null);
    // The button that opened the viewer gets focus back when it closes.
    const opener = useRef<HTMLElement | null>(null);
    const loaded = !!doc && loadedId === doc.id;

    return (
        <Dialog open={!!doc} onOpenChange={(open) => !open && onClose()}>
            {/* Above the public navbar (z-[1000]); inline so it never depends on a generated class */}
            <DialogPortal>
                <DialogOverlay className="bg-black/70" style={{ zIndex: 1100 }} />
                <DialogPrimitive.Content
                    style={{ zIndex: 1100 }}
                    onOpenAutoFocus={() => {
                        opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
                    }}
                    onCloseAutoFocus={(e) => {
                        if (opener.current?.isConnected) {
                            e.preventDefault();
                            opener.current.focus();
                        }
                    }}
                    className="fixed left-1/2 top-1/2 flex h-[calc(100dvh-2rem)] w-[min(1280px,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl outline-none"
                >
                    {doc ? (
                        <>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-5 py-3">
                                <div className="min-w-0 flex-1">
                                    <DialogTitle className="truncate text-lg font-bold text-earth-dark">{doc.title}</DialogTitle>
                                    <DialogDescription className="text-[13px] text-slate-500">
                                        {doc.subtitle ? `${doc.subtitle} · ` : ""}
                                        {hintText[lang]}
                                    </DialogDescription>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <a href={doc.viewUrl} target="_blank" rel="noopener noreferrer" className={`${btn} border border-slate-200 bg-white text-slate-900 hover:border-golden-dark`}>
                                        <ExternalLink className="h-4 w-4 text-golden-dark" aria-hidden />
                                        <span className="max-sm:sr-only">{T.newTab[lang]}</span>
                                    </a>
                                    {doc.downloadUrl ? (
                                        <a href={doc.downloadUrl} className={`${btn} bg-earth-dark text-white hover:bg-earth`}>
                                            <Download className="h-4 w-4" aria-hidden />
                                            <span className="max-sm:sr-only">{T.download[lang]}</span>
                                        </a>
                                    ) : null}
                                    <DialogClose className={`${btn} px-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900`} aria-label={T.close[lang]}>
                                        <X className="h-5 w-5" />
                                    </DialogClose>
                                </div>
                            </div>
                            <div className="relative flex-1 bg-slate-100">
                                {!loaded ? (
                                    <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-slate-500" aria-live="polite">
                                        <Loader2 className="h-5 w-5 animate-spin text-golden-dark" aria-hidden />
                                        {loadingText[lang]}
                                    </div>
                                ) : null}
                                <iframe
                                    key={doc.id}
                                    src={`${doc.viewUrl}#view=FitH`}
                                    title={doc.title}
                                    onLoad={() => setLoadedId(doc.id)}
                                    className="relative h-full w-full border-0"
                                />
                            </div>
                        </>
                    ) : null}
                </DialogPrimitive.Content>
            </DialogPortal>
        </Dialog>
    );
}
