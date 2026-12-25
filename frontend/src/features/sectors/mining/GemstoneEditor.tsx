"use client";

import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { cleanRichText } from "@/utils/richText";
import { ArrowLeft, ArrowRight, ChevronLeft, ExternalLink, Loader2, Maximize2, MousePointerClick, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
    useCreateGamestoneMutation,
    useDeleteGamestoneMutation,
    useGetGamestoneByIdQuery,
    useGetGamestonesQuery,
    useReorderGamestonesMutation,
    useUpdateGamestoneMutation,
} from "@/redux/api/gamestoneApi";
import type { Gamestone } from "@/redux/types/gamestone";
import type { AttachmentLike } from "@/utils/fileUrl";
import { ImageUploadField } from "@/components/common/ImageUploadField";
import { FieldLabel } from "@/components/common/EditWithPreview";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import GemstoneDetailView, { type GemstonePart } from "@/components/pages/sector/GemstoneDetailView";
import { DocumentsField, toDocFiles, type DocFile } from "./DocumentsField";
import { bySortOrder } from "./gemstoneOrder";
import "quill/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

const quillModules = {
    toolbar: [
        [{ header: [2, 3, false] }],
        ["bold", "italic", "underline", "strike"],
        [{ color: [] }, { background: [] }],
        [{ align: [] }],
        [{ list: "ordered" }, { list: "bullet" }],
        [{ indent: "-1" }, { indent: "+1" }],
        ["blockquote", "link", "image", "video"],
        ["clean"],
    ],
};

const PUBLIC_PAGE = "/mining/gemstones";
const toDateInput = (iso?: string | null) => (iso ? new Date(iso).toISOString().substring(0, 10) : "");
const fromDateInput = (v: string) => (v ? new Date(v).toISOString() : null);
const emptyHtml = (html: string) => (html === "<p><br></p>" ? "" : html);
const wordCount = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").trim().split(/\s+/).filter(Boolean).length;

/* What the panel on the right is editing */
type Selection = GemstonePart | "new-sub" | null;

type Draft = {
    title: string;
    location: string;
    discovered_date: string;
    attachment_id?: string;
    attachment?: AttachmentLike;
    description: string;
    docs: DocFile[];
};

const toDraft = (g?: Gamestone): Draft => ({
    title: g?.title ?? "",
    location: g?.location ?? "",
    discovered_date: toDateInput(g?.discovered_date),
    attachment_id: g?.attachment_id ?? undefined,
    attachment: g?.attachment ?? undefined,
    description: cleanRichText(g?.description ?? ""),
    docs: toDocFiles(g?.attachments as Parameters<typeof toDocFiles>[0]),
});

/* Which fields changed, in words, for the save bar */
const changedFields = (a: Draft, b: Draft) =>
    [
        a.title !== b.title && "Name",
        a.location !== b.location && "Location",
        a.discovered_date !== b.discovered_date && "Discovered",
        a.attachment_id !== b.attachment_id && "Cover photo",
        a.description !== b.description && "Description",
        JSON.stringify(a.docs) !== JSON.stringify(b.docs) && "Documents",
    ].filter(Boolean) as string[];

/** Wide screens show the panel beside the page; narrower ones slide it in. */
function useWide() {
    const [wide, setWide] = useState(true);
    useEffect(() => {
        const mq = window.matchMedia("(min-width: 1280px)");
        const update = () => setWide(mq.matches);
        update();
        mq.addEventListener("change", update);
        return () => mq.removeEventListener("change", update);
    }, []);
    return wide;
}

/**
 * Edit a gemstone on its detail page: the page shows as readers see it, and
 * clicking a part of it (name and photo, description, a sub-class, documents)
 * opens that part in the panel on the right.
 * `id` is the gemstone to edit, or "new". `openSub` opens one sub-class (or
 * "new" for the add form) straight away. Sub-classes save on their own.
 */
export default function GemstoneEditor({ id, onClose, onCreated, openSub }: { id: string; onClose: (savedId?: string) => void; onCreated: (id: string) => void; openSub?: string }) {
    const isNew = id === "new";
    const { data, isLoading, isError } = useGetGamestoneByIdQuery(id, { skip: isNew });

    if (!isNew && isLoading) {
        return (
            <div className="flex items-center justify-center gap-2 py-20 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading gemstone…
            </div>
        );
    }
    if (!isNew && (isError || !data)) {
        return (
            <div className="space-y-3 py-16 text-center">
                <p className="text-sm text-gray-600">This gemstone could not be loaded. It may have been deleted.</p>
                <Button variant="outline" onClick={() => onClose()}>Back to list</Button>
            </div>
        );
    }
    return <GemstonePageEditor key={id} gem={isNew ? undefined : data} onClose={onClose} onCreated={onCreated} openSub={openSub} />;
}

function GemstonePageEditor({ gem, onClose, onCreated, openSub }: { gem?: Gamestone; onClose: (savedId?: string) => void; onCreated: (id: string) => void; openSub?: string }) {
    const [createGamestone, { isLoading: isCreating }] = useCreateGamestoneMutation();
    const [updateGamestone, { isLoading: isUpdating }] = useUpdateGamestoneMutation();
    const { data: all = [] } = useGetGamestonesQuery();
    const wide = useWide();
    const saving = isCreating || isUpdating;

    const [initial] = useState(() => toDraft(gem));
    const [draft, setDraft] = useState(initial);
    const [tried, setTried] = useState(false);
    const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
    const changes = changedFields(draft, initial);
    const dirty = changes.length > 0;

    const subClasses = useMemo(() => (gem ? all.filter((g) => g.parent_id === gem.gamestone_id).sort(bySortOrder) : []), [all, gem]);

    /* What is selected; a sub-class form with unsaved typing asks before switching */
    const [selected, setSelected] = useState<Selection>(() =>
        openSub === "new" ? "new-sub" : openSub ? (`sub:${openSub}` as GemstonePart) : gem ? null : "head"
    );
    const [subLive, setSubLive] = useState<{ draft: Gamestone; dirty: boolean } | null>(null);
    const [pending, setPending] = useState<Selection | undefined>(undefined);
    const select = (s: Selection) => {
        if (s === selected) return;
        if (subLive?.dirty) return setPending(s);
        setSubLive(null);
        setSelected(s);
    };

    // Bring the part that was asked for into view (the page settles as images load).
    useEffect(() => {
        if (!openSub) return;
        const go = () => document.getElementById(openSub === "new" ? "gem-add-sub" : `gem-part-sub:${openSub}`)?.scrollIntoView({ block: "center" });
        const timers = [0, 400, 1200].map((ms) => window.setTimeout(go, ms));
        return () => timers.forEach(clearTimeout);
    }, [openSub]);

    /* Unsaved changes: closing the tab asks; leaving the editor asks */
    useEffect(() => {
        if (!dirty && !subLive?.dirty) return;
        const warn = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = "";
        };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty, subLive?.dirty]);
    const [askLeave, setAskLeave] = useState(false);
    const leave = () => (dirty || subLive?.dirty ? setAskLeave(true) : onClose());

    const save = async () => {
        setTried(true);
        if (!draft.title.trim()) {
            select("head");
            return void toast.error("Give the gemstone a name.");
        }
        const data = {
            title: draft.title.trim(),
            description: draft.description,
            location: draft.location.trim() || null,
            discovered_date: fromDateInput(draft.discovered_date),
            attachment_id: draft.attachment_id ?? null,
            attachments: draft.docs.map((d) => ({ attachment_id: d.attachment_id })),
        };
        try {
            if (gem) {
                await updateGamestone({ id: gem.gamestone_id, data }).unwrap();
                toast.success("Gemstone saved");
                onClose(gem.gamestone_id);
            } else {
                const created = await createGamestone({ ...data, parent_id: null }).unwrap();
                toast.success("Gemstone added. You can add its sub-classes now.");
                // Stay in the editor so sub-classes can be added.
                if (created?.gamestone_id) onCreated(created.gamestone_id);
                else onClose();
            }
        } catch {
            toast.error("Could not save the gemstone. Please try again.");
        }
    };

    /* The page as readers would see it with these changes, including the sub-class being edited */
    const liveSubs = useMemo(() => {
        const list = subClasses.map((s) => (subLive && subLive.draft.gamestone_id === s.gamestone_id ? subLive.draft : s));
        if (selected === "new-sub" && subLive?.draft.title) list.push(subLive.draft);
        return list;
    }, [subClasses, subLive, selected]);
    const previewGem: Gamestone = {
        ...(gem ?? { gamestone_id: "new", created_at: "", updated_at: "" }),
        title: draft.title || (gem ? gem.title : ""),
        location: draft.location || null,
        discovered_date: fromDateInput(draft.discovered_date),
        description: draft.description,
        attachment_id: draft.attachment_id ?? null,
        attachment: draft.attachment,
        attachments: draft.docs.map((d) => ({ attachment: { attachment_id: d.attachment_id, file_name: d.file_name, file_path: d.file_path } })),
        sub_items: liveSubs,
    };
    const name = draft.title.trim() || gem?.title || "New gemstone";

    /* ---------- clickable parts of the page ---------- */
    const part = (key: GemstonePart, label: string, node: ReactNode) => {
        const isSub = key.startsWith("sub:");
        const on = selected === key || (isSub && selected === "new-sub" && key === "sub:new-sub");
        const open = () => select(key === "sub:new-sub" ? "new-sub" : key);
        return (
            <div
                id={`gem-part-${key}`}
                role="button"
                tabIndex={0}
                aria-pressed={on}
                aria-label={`Edit ${label}`}
                onClick={open}
                onKeyDown={(e: KeyboardEvent) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        open();
                    }
                }}
                className="group/part relative cursor-pointer scroll-mt-24 rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#9A6B1F]/40"
            >
                {/* Outline drawn on top, so photos can't cover it */}
                <span
                    aria-hidden
                    className={`pointer-events-none absolute inset-0 z-10 rounded-2xl border-[3px] transition ${
                        on ? "border-[#9A6B1F]" : "border-dashed border-transparent group-hover/part:border-[#D6A352]"
                    }`}
                />
                <span
                    className={`absolute right-2 top-2 z-20 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold shadow-sm transition ${
                        on ? "border-[#9A6B1F] bg-[#9A6B1F] text-white" : "border-[#E8CC96] bg-white/95 text-[#7A5418] group-hover/part:border-[#9A6B1F]"
                    }`}
                >
                    <Pencil className="h-3 w-3" aria-hidden />
                    {isSub ? (on ? "Editing" : "Edit") : label}
                </span>
                {/* What readers see; clicks here select the part instead of following links */}
                <div className="pointer-events-none">{node}</div>
            </div>
        );
    };

    const addSubTile = gem ? (
        <button
            id="gem-add-sub"
            type="button"
            onClick={() => select("new-sub")}
            aria-pressed={selected === "new-sub"}
            className={`flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-sm font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#9A6B1F]/40 ${
                selected === "new-sub" ? "border-[#9A6B1F] bg-[#F5E6C8] text-[#7A5418]" : "border-[#E8CC96] bg-[#FAF3E3] text-[#7A5418] hover:bg-[#F5E6C8]"
            }`}
        >
            <Plus className="h-6 w-6" aria-hidden /> Add sub-class
        </button>
    ) : (
        <p className="flex min-h-[160px] items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 px-6 text-center text-sm text-gray-500">
            Save the gemstone first, then add its sub-classes here.
        </p>
    );

    /* ---------- the panel ---------- */
    const selectedSub = typeof selected === "string" && selected.startsWith("sub:") ? subClasses.find((s) => `sub:${s.gamestone_id}` === selected) : undefined;
    const panelTitle =
        selected === "head" ? "Name, place, date & photo"
        : selected === "desc" ? "Description"
        : selected === "docs" ? "Documents"
        : selected === "new-sub" ? "New sub-class"
        : selectedSub ? selectedSub.title
        : "Edit this gemstone";
    const panelKicker = selectedSub || selected === "new-sub" ? `Sub-class of ${name}` : selected ? name : "";

    const [bigEditor, setBigEditor] = useState(false);
    const panelBody = (() => {
        switch (selected) {
            case "head":
                return (
                    <div className="space-y-4">
                        <div>
                            <FieldLabel htmlFor="gem-title" required>Name</FieldLabel>
                            <Input
                                id="gem-title"
                                value={draft.title}
                                onChange={(e) => set("title", e.target.value)}
                                placeholder="E.g., Ethiopian Opal"
                                aria-invalid={tried && !draft.title.trim()}
                                className={tried && !draft.title.trim() ? "border-red-400" : ""}
                                autoFocus={!gem}
                            />
                        </div>
                        <div>
                            <FieldLabel htmlFor="gem-location">Location</FieldLabel>
                            <Input id="gem-location" value={draft.location} onChange={(e) => set("location", e.target.value)} placeholder="E.g., Wollo, Amhara" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="gem-date">Discovered</FieldLabel>
                            <Input id="gem-date" type="date" value={draft.discovered_date} onChange={(e) => set("discovered_date", e.target.value)} />
                        </div>
                        <div>
                            <FieldLabel hint="the big photo at the top and on the card">Cover photo</FieldLabel>
                            <ImageUploadField
                                id="gemstone-image"
                                label=""
                                value={draft.attachment_id ? [draft.attachment_id] : []}
                                onChange={(_ids, files) => {
                                    const f = files?.[0];
                                    setDraft((d) => ({ ...d, attachment_id: f?.attachment_id, attachment: f?.file_path ? { file_path: f.file_path } : undefined }));
                                }}
                                category="profile"
                                deferDelete
                            />
                        </div>
                    </div>
                );
            case "desc":
                return (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-gray-500">{wordCount(draft.description)} words · the first 2 lines also show on the card</p>
                            <Button type="button" variant="outline" size="sm" onClick={() => setBigEditor(true)}>
                                <Maximize2 className="mr-1 h-3.5 w-3.5" aria-hidden /> Bigger editor
                            </Button>
                        </div>
                        {bigEditor ? (
                            <p className="rounded-lg border border-dashed border-gray-300 px-3 py-6 text-center text-sm text-gray-500">Editing in the bigger editor…</p>
                        ) : (
                            <DescriptionEditor value={draft.description} onChange={(html) => set("description", html)} className="gem-desc-panel" />
                        )}
                    </div>
                );
            case "docs":
                return <DocumentsField value={draft.docs} onChange={(docs) => set("docs", docs)} />;
            case "new-sub":
                return gem ? (
                    <SubClassForm
                        key="new"
                        parentId={gem.gamestone_id}
                        onLive={setSubLive}
                        onDone={(createdId) => {
                            setSubLive(null);
                            setSelected(createdId ? (`sub:${createdId}` as GemstonePart) : null);
                        }}
                    />
                ) : null;
            case null:
                return <Overview draft={draft} subCount={subClasses.length} hasGem={!!gem} onPick={select} />;
            default:
                return selectedSub && gem ? (
                    <SubClassForm
                        key={selectedSub.gamestone_id}
                        parentId={gem.gamestone_id}
                        child={selectedSub}
                        siblings={subClasses}
                        onLive={setSubLive}
                        onDone={() => {
                            setSubLive(null);
                            setSelected(null);
                        }}
                    />
                ) : (
                    <p className="text-sm text-gray-500">This sub-class is no longer here. It may have been deleted.</p>
                );
        }
    })();

    const panelHead = (
        <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
                {panelKicker && <p className="truncate text-xs text-gray-500">{panelKicker}</p>}
                <h2 className="truncate text-lg font-bold text-[#1C1F3F]">{panelTitle}</h2>
            </div>
            {selected && (
                <Button type="button" variant="ghost" size="icon" className="h-9 w-9 flex-none" aria-label="Close this part" onClick={() => select(null)}>
                    <X className="h-4 w-4" aria-hidden />
                </Button>
            )}
        </div>
    );

    /* ---------- page ---------- */
    return (
        <div className="w-full space-y-4 py-2">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                    <button
                        type="button"
                        onClick={leave}
                        className="-ml-1 inline-flex min-h-8 items-center gap-1 rounded-md px-1 text-sm font-bold text-[#9A6B1F] hover:text-[#7A5418] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F]"
                    >
                        <ChevronLeft className="h-4 w-4" aria-hidden /> Gemstones
                    </button>
                    <h1 className="text-2xl font-bold text-[#1C1F3F]">{gem ? `Edit ${gem.title}` : "New gemstone"}</h1>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-gray-500">
                        <MousePointerClick className="h-4 w-4 flex-none" aria-hidden />
                        This is the gemstone’s page as readers see it. Click any part to edit it.
                    </p>
                </div>
                {gem && (
                    <Button asChild variant="outline">
                        <a href={`${PUBLIC_PAGE}/${gem.gamestone_id}`} target="_blank" rel="noreferrer">
                            Open on website <ExternalLink className="ml-1 h-4 w-4" aria-hidden />
                        </a>
                    </Button>
                )}
            </div>

            <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start xl:gap-6">
                <div className="min-w-0">
                    {/* The detail page, at tablet size */}
                    <div className="not-prose rounded-2xl border border-gray-200 bg-gradient-to-br from-gray-50 via-white to-amber-50/30 p-4 sm:p-6">
                        <GemstoneDetailView gemstone={previewGem} layout="tablet" editing part={part} addSubClass={addSubTile} />
                    </div>

                    {/* Save bar for the gemstone itself (sub-classes save on their own) */}
                    <div className="sticky bottom-0 z-30 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8CC96] bg-[#FAF3E3] px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
                        <span className="text-sm text-[#7A5418]" aria-live="polite">
                            {dirty ? (
                                <>
                                    <strong>Unsaved changes:</strong> {changes.join(", ")}
                                </>
                            ) : (
                                "No changes yet"
                            )}
                        </span>
                        <span className="flex gap-2">
                            <Button type="button" variant="outline" onClick={leave} disabled={saving}>
                                Cancel
                            </Button>
                            <Button type="button" onClick={save} disabled={saving || (!dirty && !!gem)} className="bg-[#9A6B1F] text-white hover:bg-[#7A5418]">
                                {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden /> : <Save className="mr-1 h-4 w-4" aria-hidden />}
                                {saving ? "Saving…" : gem ? "Save" : "Add gemstone"}
                            </Button>
                        </span>
                    </div>
                </div>

                {/* The panel: beside the page on wide screens */}
                {wide && (
                    <aside className="sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto rounded-2xl border border-gray-200 bg-white [scrollbar-gutter:stable]">
                        <div className="sticky top-0 z-10 border-b border-gray-100 bg-white px-4 py-3">{panelHead}</div>
                        <div className="p-4">{panelBody}</div>
                    </aside>
                )}
            </div>

            {/* Narrower screens: the panel slides in */}
            {!wide && (
                <Sheet open={selected !== null} onOpenChange={(o) => !o && select(null)}>
                    <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
                        <SheetHeader>
                            <SheetTitle>{panelTitle}</SheetTitle>
                            <SheetDescription>{panelKicker || name}</SheetDescription>
                        </SheetHeader>
                        <div className="px-4 pb-6">{panelBody}</div>
                    </SheetContent>
                </Sheet>
            )}

            {/* The description in a large editor */}
            <Dialog open={bigEditor} onOpenChange={setBigEditor}>
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>Description · {name}</DialogTitle>
                        <DialogDescription>{wordCount(draft.description)} words. Changes show on the page behind; Save there when you’re done.</DialogDescription>
                    </DialogHeader>
                    {bigEditor && <DescriptionEditor value={draft.description} onChange={(html) => set("description", html)} className="gem-desc-big" />}
                    <div className="flex justify-end">
                        <Button type="button" onClick={() => setBigEditor(false)} className="bg-[#9A6B1F] text-white hover:bg-[#7A5418]">Done</Button>
                    </div>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={pending !== undefined}
                onOpenChange={(o) => !o && setPending(undefined)}
                title={`Discard changes to “${subLive?.draft.title || "the sub-class"}”?`}
                description="You changed this sub-class but didn’t press Update. If you move on, those changes are lost."
                confirmLabel="Discard changes"
                onConfirm={async () => {
                    setSubLive(null);
                    setSelected(pending ?? null);
                    setPending(undefined);
                }}
            />
            <ConfirmDialog
                open={askLeave}
                onOpenChange={setAskLeave}
                title="Discard your changes?"
                description={`Your changes to “${name}” haven’t been saved. If you leave now they are lost.`}
                confirmLabel="Discard changes"
                onConfirm={async () => onClose()}
            />
            {/* The editor's own height, so long texts scroll inside it */}
            <style>{`.gem-desc-panel .ql-editor{min-height:320px;max-height:55vh;overflow-y:auto}.gem-desc-big .ql-editor{min-height:60vh}`}</style>
        </div>
    );
}

function DescriptionEditor({ value, onChange, className }: { value: string; onChange: (html: string) => void; className?: string }) {
    return (
        <div className={`rounded-md border border-gray-200 bg-white ${className ?? ""}`}>
            <ReactQuill
                theme="snow"
                value={value}
                modules={quillModules}
                // Only typing counts as a change (the editor also reports its own clean-up).
                onChange={(html, _delta, source) => {
                    if (source === "user") onChange(emptyHtml(cleanRichText(html)));
                }}
            />
        </div>
    );
}

/* What can be edited, when nothing is picked yet */
function Overview({ draft, subCount, hasGem, onPick }: { draft: Draft; subCount: number; hasGem: boolean; onPick: (s: Selection) => void }) {
    const words = wordCount(draft.description);
    const rows: { key: Selection; title: string; note: string; missing?: boolean }[] = [
        { key: "head", title: "Name, place, date & photo", note: [draft.location || "No location", draft.attachment_id ? "photo set" : "no photo"].join(" · "), missing: !draft.attachment_id },
        { key: "desc", title: "Description", note: words ? `${words} words` : "Empty", missing: !words },
        ...(hasGem ? [{ key: "new-sub" as Selection, title: "Add a sub-class", note: subCount ? `${subCount} so far · click one on the page to edit it` : "None yet" }] : []),
        { key: "docs", title: "Documents", note: draft.docs.length ? `${draft.docs.length} file${draft.docs.length === 1 ? "" : "s"}` : "None" },
    ];
    return (
        <div className="space-y-3">
            <p className="text-sm text-gray-600">Click a part of the page, or pick one here.</p>
            <ul className="space-y-2">
                {rows.map((r) => (
                    <li key={r.title}>
                        <button
                            type="button"
                            onClick={() => onPick(r.key)}
                            className="flex w-full items-center justify-between gap-3 rounded-xl border border-gray-200 px-3 py-2.5 text-left hover:border-[#E8CC96] hover:bg-[#FAF3E3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F]"
                        >
                            <span className="min-w-0">
                                <span className="block text-sm font-bold text-gray-900">{r.title}</span>
                                <span className={`block truncate text-xs ${r.missing ? "text-amber-700" : "text-gray-500"}`}>{r.note}</span>
                            </span>
                            <Pencil className="h-4 w-4 flex-none text-[#9A6B1F]" aria-hidden />
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/* ----------------------------------------------------------------
   A sub-class. It saves on its own (Add / Update), straight away.
   While typing, the page shows the changes (onLive).
----------------------------------------------------------------- */
type ChildForm = { title: string; description: string; location: string; discovered_date: string; attachment_id?: string; attachment?: AttachmentLike };

function SubClassForm({
    parentId,
    child,
    siblings = [],
    onLive,
    onDone,
}: {
    parentId: string;
    child?: Gamestone;
    siblings?: Gamestone[];
    onLive: (live: { draft: Gamestone; dirty: boolean } | null) => void;
    onDone: (createdId?: string) => void;
}) {
    const [createGamestone, { isLoading: isCreating }] = useCreateGamestoneMutation();
    const [updateGamestone, { isLoading: isUpdating }] = useUpdateGamestoneMutation();
    const [deleteGamestone] = useDeleteGamestoneMutation();
    const [reorderGamestones] = useReorderGamestonesMutation();
    const [initial] = useState<ChildForm>(() => ({
        title: child?.title ?? "",
        description: cleanRichText(child?.description ?? ""),
        location: child?.location ?? "",
        discovered_date: toDateInput(child?.discovered_date),
        attachment_id: child?.attachment_id ?? undefined,
        attachment: child?.attachment ?? undefined,
    }));
    const [form, setForm] = useState(initial);
    const [tried, setTried] = useState(false);
    const [askDelete, setAskDelete] = useState(false);
    const dirty = JSON.stringify(form) !== JSON.stringify(initial);
    const fid = child?.gamestone_id ?? "new";

    // Tell the page what to show while typing.
    useEffect(() => {
        onLive({
            dirty,
            draft: {
                ...(child ?? { gamestone_id: "new-sub", created_at: "", updated_at: "", parent_id: parentId }),
                title: form.title,
                location: form.location || null,
                discovered_date: fromDateInput(form.discovered_date),
                description: form.description,
                attachment_id: form.attachment_id ?? null,
                attachment: form.attachment,
            },
        });
    }, [form, dirty, child, parentId, onLive]);

    const save = async () => {
        setTried(true);
        if (!form.title.trim()) return void toast.error("Give the sub-class a name.");
        const data = {
            title: form.title.trim(),
            description: form.description,
            location: form.location.trim() || null,
            discovered_date: fromDateInput(form.discovered_date),
            attachment_id: form.attachment_id ?? null,
            parent_id: parentId,
        };
        try {
            if (child) {
                await updateGamestone({ id: child.gamestone_id, data }).unwrap();
                toast.success("Sub-class updated");
                onDone();
            } else {
                const created = await createGamestone(data).unwrap();
                toast.success("Sub-class added");
                onDone(created?.gamestone_id);
            }
        } catch {
            toast.error("Could not save the sub-class. Please try again.");
        }
    };

    /* Order among the other sub-classes */
    const pos = child ? siblings.findIndex((s) => s.gamestone_id === child.gamestone_id) : -1;
    const move = async (to: number) => {
        if (!child || to < 0 || to >= siblings.length) return;
        const ids = siblings.map((s) => s.gamestone_id);
        ids.splice(pos, 1);
        ids.splice(to, 0, child.gamestone_id);
        try {
            await reorderGamestones(ids).unwrap();
        } catch {
            toast.error("Could not save the new order. Please try again.");
        }
    };

    return (
        <div className="space-y-4">
            {child && siblings.length > 1 && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
                    <span>
                        Position {pos + 1} of {siblings.length} on the page
                    </span>
                    <span className="flex gap-1">
                        <Button type="button" variant="outline" size="sm" className="h-8" disabled={pos <= 0} onClick={() => move(pos - 1)} aria-label="Move earlier">
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Earlier
                        </Button>
                        <Button type="button" variant="outline" size="sm" className="h-8" disabled={pos >= siblings.length - 1} onClick={() => move(pos + 1)} aria-label="Move later">
                            Later <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                    </span>
                </div>
            )}
            <div>
                <FieldLabel htmlFor={`sub-title-${fid}`} required>Name</FieldLabel>
                <Input
                    id={`sub-title-${fid}`}
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    aria-invalid={tried && !form.title.trim()}
                    className={tried && !form.title.trim() ? "border-red-400" : ""}
                    autoFocus={!child}
                />
            </div>
            <div>
                <FieldLabel htmlFor={`sub-loc-${fid}`}>Location</FieldLabel>
                <Input id={`sub-loc-${fid}`} value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} />
            </div>
            <div>
                <FieldLabel htmlFor={`sub-date-${fid}`}>Discovered</FieldLabel>
                <Input id={`sub-date-${fid}`} type="date" value={form.discovered_date} onChange={(e) => setForm((f) => ({ ...f, discovered_date: e.target.value }))} />
            </div>
            <div>
                <FieldLabel>Photo</FieldLabel>
                <ImageUploadField
                    id={`sub-image-${fid}`}
                    label=""
                    value={form.attachment_id ? [form.attachment_id] : []}
                    onChange={(_ids, files) => {
                        const f = files?.[0];
                        setForm((d) => ({ ...d, attachment_id: f?.attachment_id ?? undefined, attachment: f?.file_path ? { file_path: f.file_path } : undefined }));
                    }}
                    category="profile"
                    deferDelete
                />
            </div>
            <div>
                <FieldLabel hint="readers can expand it on the card">Description</FieldLabel>
                <DescriptionEditor value={form.description} onChange={(html) => setForm((f) => ({ ...f, description: html }))} className="gem-sub-desc" />
            </div>

            <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-white px-4 py-3">
                {child ? (
                    <Button type="button" variant="outline" className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setAskDelete(true)}>
                        <Trash2 className="mr-1 h-4 w-4" aria-hidden /> Delete
                    </Button>
                ) : (
                    <span />
                )}
                <span className="flex gap-2">
                    <Button type="button" variant="outline" onClick={() => onDone()} disabled={isCreating || isUpdating}>
                        Cancel
                    </Button>
                    <Button type="button" onClick={save} disabled={isCreating || isUpdating || (!!child && !dirty)} className="bg-[#9A6B1F] text-white hover:bg-[#7A5418]">
                        {(isCreating || isUpdating) && <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden />}
                        {child ? "Update" : "Add sub-class"}
                    </Button>
                </span>
            </div>
            <p className="text-xs text-gray-500">Sub-classes save on their own when you press {child ? "Update" : "Add sub-class"}.</p>
            <style>{`.gem-sub-desc .ql-editor{min-height:160px;max-height:40vh;overflow-y:auto}`}</style>

            {child && (
                <ConfirmDialog
                    open={askDelete}
                    onOpenChange={setAskDelete}
                    title="Delete this sub-class?"
                    description={`“${child.title}” will be removed from the website.`}
                    onConfirm={async () => {
                        try {
                            await deleteGamestone(child.gamestone_id).unwrap();
                            toast.success("Sub-class deleted");
                            onDone();
                        } catch (e) {
                            toast.error("Could not delete the sub-class. Please try again.");
                            throw e;
                        }
                    }}
                />
            )}
        </div>
    );
}
