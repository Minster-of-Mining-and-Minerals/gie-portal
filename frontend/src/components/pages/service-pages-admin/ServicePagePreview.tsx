"use client";

import { useEffect, useRef, useState } from "react";
import { EyeOff, Maximize2, Minimize2, Monitor, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { UpdateServicePagePayload } from "@/redux/types/servicePage";
import { PREVIEW_MSG } from "./previewMessages";

const DEVICES = {
    desktop: { label: "Desktop", width: 1280, Icon: Monitor },
    phone: { label: "Phone", width: 390, Icon: Smartphone },
} as const;
type Device = keyof typeof DEVICES;

type Props = {
    /** "services" (default) or "research". */
    section?: string;
    slug: string;
    draft: UpdateServicePagePayload;
    /** The part being edited; the preview scrolls to it. */
    part: string;
    onHide: () => void;
};

/**
 * Live preview of the page being edited: the public page component rendered in a frame at a
 * real screen width, scaled to fit. It shows unsaved changes as they are typed.
 */
export default function ServicePagePreview({ section = "services", slug, draft, part, onHide }: Props) {
    const [device, setDevice] = useState<Device>("desktop");
    const [lang, setLang] = useState<"en" | "am">("en");
    const [full, setFull] = useState(false);
    const [box, setBox] = useState({ w: 0, h: 0 });
    const frameRef = useRef<HTMLIFrameElement>(null);
    const boxRef = useRef<HTMLDivElement>(null);
    const ready = useRef(false);
    const latest = useRef({ draft, part });
    useEffect(() => {
        latest.current = { draft, part };
    }, [draft, part]);

    const post = (message: object) => {
        const win = frameRef.current?.contentWindow;
        if (win && ready.current) win.postMessage(message, window.location.origin);
    };

    // Fit the frame to the space available.
    useEffect(() => {
        const el = boxRef.current;
        if (!el) return;
        const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // When the frame (re)loads it says it's ready; send it the current content.
    useEffect(() => {
        const onMessage = (e: MessageEvent) => {
            if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
            if ((e.data as { type?: string })?.type !== PREVIEW_MSG.ready) return;
            ready.current = true;
            post({ type: PREVIEW_MSG.draft, draft: latest.current.draft });
            window.setTimeout(() => post({ type: PREVIEW_MSG.scroll, part: latest.current.part }), 150);
        };
        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, []);

    useEffect(() => {
        post({ type: PREVIEW_MSG.draft, draft });
    }, [draft]);

    useEffect(() => {
        // Let the new content render before scrolling to it.
        const t = window.setTimeout(() => post({ type: PREVIEW_MSG.scroll, part }), 60);
        return () => window.clearTimeout(t);
    }, [part]);

    useEffect(() => {
        if (!full) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [full]);

    const { width } = DEVICES[device];
    const scale = box.w ? Math.min(1, box.w / width) : 0;
    const src = `/${lang}/admin/service-page-preview?section=${encodeURIComponent(section)}&slug=${encodeURIComponent(slug)}&lang=${lang}`;

    const segment = (on: boolean) =>
        `inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-bold transition ${
            on ? "bg-white text-[#7A5418] shadow-sm" : "text-[#5B6672] hover:text-[#1C1F3F]"
        }`;

    return (
        <section
            aria-label="Live preview"
            className={full ? "fixed inset-0 flex flex-col bg-[#1C1F3F]/70 p-3 sm:p-6" : "flex flex-col overflow-hidden rounded-xl border border-[#E6E8EC] bg-white"}
            style={full ? { zIndex: 1100 } : { height: "calc(100vh - 2rem)" }}
        >
            <div className={`flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF0F3] bg-white px-3 py-2.5 ${full ? "rounded-t-xl" : ""}`}>
                <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1C1F3F]">Preview</p>
                    <p className="text-xs text-[#5B6672]">Unsaved changes show here as you type.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <div role="group" aria-label="Screen size" className="flex rounded-lg bg-[#F1F3F6] p-0.5">
                        {(Object.keys(DEVICES) as Device[]).map((k) => {
                            const { label, Icon } = DEVICES[k];
                            return (
                                <button key={k} type="button" aria-pressed={device === k} onClick={() => setDevice(k)} className={segment(device === k)}>
                                    <Icon className="h-4 w-4" aria-hidden /> {label}
                                </button>
                            );
                        })}
                    </div>
                    <div role="group" aria-label="Language" className="flex rounded-lg bg-[#F1F3F6] p-0.5">
                        {(["en", "am"] as const).map((l) => (
                            <button
                                key={l}
                                type="button"
                                aria-pressed={lang === l}
                                onClick={() => {
                                    ready.current = false;
                                    setLang(l);
                                }}
                                className={segment(lang === l)}
                            >
                                {l === "en" ? "EN" : "አማ"}
                            </button>
                        ))}
                    </div>
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => setFull((f) => !f)} aria-label={full ? "Exit full screen" : "Full screen"}>
                        {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                    </Button>
                    {!full && (
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={onHide} aria-label="Hide preview">
                            <EyeOff className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>

            <div ref={boxRef} className={`relative min-h-0 flex-1 overflow-hidden bg-[#E9ECF0] ${full ? "rounded-b-xl" : ""}`}>
                {scale > 0 && (
                    <div
                        className={`absolute top-0 overflow-hidden bg-white ${device === "phone" ? "shadow-[0_0_0_1px_#D5D9DF]" : ""}`}
                        style={{ width: width * scale, height: box.h, left: Math.max(0, (box.w - width * scale) / 2) }}
                    >
                        <iframe
                            ref={frameRef}
                            key={src}
                            src={src}
                            title="Preview of the page with your changes"
                            className="origin-top-left border-0"
                            style={{ width, height: box.h / scale, transform: `scale(${scale})` }}
                        />
                    </div>
                )}
            </div>
        </section>
    );
}
