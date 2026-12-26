"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import SectionPageView from "@/components/pages/gie-section/SectionPageView";
import { GIE_SECTIONS, toLocale, type SectionPageContent } from "@/lib/gie-sections";
import { applyServicePage } from "@/lib/service-pages";
import type { UpdateServicePagePayload } from "@/redux/types/servicePage";
import { PREVIEW_MSG } from "@/components/pages/service-pages-admin/previewMessages";

/**
 * Shown inside the frame on the admin page editors (Services and Geological Research). The editor posts its unsaved
 * content here (same origin only) and this renders it with the public page's own component.
 * Links are inert, so a click can't move the frame away from the preview.
 */
function Preview() {
    const params = useSearchParams();
    const slug = params.get("slug") ?? "";
    const lang = toLocale(params.get("lang") ?? "en");
    const section = params.get("section") === "research" ? GIE_SECTIONS.research : GIE_SECTIONS.services;
    const builtIn = section.pages.find((p) => p.slug === slug);
    const [page, setPage] = useState<SectionPageContent | null>(null);

    useEffect(() => {
        if (!builtIn) return;
        const onMessage = (e: MessageEvent) => {
            if (e.origin !== window.location.origin || e.source !== window.parent) return;
            const msg = e.data as { type?: string; draft?: UpdateServicePagePayload; part?: string };
            if (msg?.type === PREVIEW_MSG.draft && msg.draft) {
                setPage(applyServicePage(builtIn, msg.draft));
            } else if (msg?.type === PREVIEW_MSG.scroll && msg.part) {
                const el = document.querySelector<HTMLElement>(`[data-preview="${CSS.escape(msg.part)}"]`);
                if (!el) return;
                const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: msg.part === "header" ? "start" : "center" });
                // Briefly outline the part being edited.
                el.style.outline = "2px dashed #E4B453";
                el.style.outlineOffset = "6px";
                window.setTimeout(() => {
                    el.style.outline = "";
                    el.style.outlineOffset = "";
                }, 1400);
            }
        };
        window.addEventListener("message", onMessage);
        window.parent.postMessage({ type: PREVIEW_MSG.ready }, window.location.origin);
        return () => window.removeEventListener("message", onMessage);
    }, [builtIn]);

    if (!builtIn) return <p className="p-8 text-sm text-slate-600">This page can&apos;t be previewed.</p>;
    if (!page) return <p className="p-8 text-sm text-slate-600">Loading preview…</p>;

    const pages = section.pages.map((p) => (p.slug === slug ? page : p));
    return (
        <div
            onClickCapture={(e) => {
                if ((e.target as HTMLElement).closest("a")) e.preventDefault();
            }}
        >
            <SectionPageView section={{ ...section, pages }} page={page} lang={lang} />
        </div>
    );
}

export default function ServicePagePreviewFrame() {
    return (
        <Suspense fallback={null}>
            <Preview />
        </Suspense>
    );
}
