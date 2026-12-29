"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Eye, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import HeaderImageField from "@/components/common/HeaderImageField";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import { useGetServicePageQuery, useUpdateServicePageMutation } from "@/redux/api/servicePageApi";
import { useDeleteAttachmentMutation, useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import type { ResearchPageImage, ServicePage, UpdateServicePagePayload } from "@/redux/types/servicePage";
import type { HeaderImage } from "@/redux/types/pageHeader";
import { defaultSectionHeaderImage } from "@/lib/service-pages";
import type { ResearchIcon } from "@/lib/gie-sections";
import { resolveSiteImage } from "@/utils/fileUrl";
import { ICONS } from "@/components/pages/research/icons";
import ServicePagePreview from "@/components/pages/service-pages-admin/ServicePagePreview";
import { AddButton, Field, ImagePicker, Panel, RowTools, TextList, move, removeAt, replaceAt, selectClass } from "@/components/pages/service-pages-admin/ServicePageEditor";
import { BLOCKS, cleanValue, firstEmpty, type BlockDef, type BlockKey, type FieldDef, type Obj } from "./blocks";

/* ------------------------------------------------------------------ */
/* Types and helpers                                                    */
/* ------------------------------------------------------------------ */

type Draft = UpdateServicePagePayload;
type PanelKey = "header" | "intro" | BlockKey;

const SECTION = "research";

const toDraft = (p: ServicePage): Draft => ({
    title: { en: p.title.en ?? "", am: p.title.am ?? "" },
    summary: { en: p.summary.en ?? "", am: p.summary.am ?? "" },
    content: structuredClone(p.content),
});

const blank = (s: unknown) => !String(s ?? "").trim();

const ICON_LABELS: Record<ResearchIcon, string> = {
    gem: "Gem",
    factory: "Factory",
    leaf: "Leaf",
    building: "Building",
    zap: "Lightning",
    map: "Map",
    flask: "Flask",
    wave: "Signal (geophysics)",
    drill: "Drill",
    file: "Document",
    flame: "Flame",
    alert: "Warning",
    mountain: "Mountain",
    gravity: "Arrow down (gravity)",
    plane: "Aircraft",
    database: "Database",
    pin: "Map pin",
    chart: "Chart",
    search: "Magnifier",
    brick: "Brick wall",
    trend: "Falling line",
};

/** IDs of uploaded images anywhere in a value, so replaced uploads can be cleaned up. */
function uploadIds(value: unknown, out: string[] = []): string[] {
    if (Array.isArray(value)) value.forEach((v) => uploadIds(v, out));
    else if (value && typeof value === "object") {
        const o = value as Obj;
        if (typeof o.attachment_id === "string") out.push(o.attachment_id);
        Object.values(o).forEach((v) => uploadIds(v, out));
    }
    return out;
}

/** Width and height of an image, needed to lay the map out without a jump. */
const imageSize = (src: string) =>
    new Promise<{ width: number; height: number }>((resolve, reject) => {
        const img = new window.Image();
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = reject;
        img.src = src;
    });

/** What the editor offers nested image fields: the upload in progress and how to start one. */
type ImageCtx = {
    busy: string | null;
    upload: (files: FileList | null, id: string, prev: ResearchPageImage | null, put: (img: ResearchPageImage) => void) => void;
};

/* ------------------------------------------------------------------ */
/* Forms drawn from the block descriptions                             */
/* ------------------------------------------------------------------ */

function ImageField({ id, label, value, onChange, img }: { id: string; label: string; value: ResearchPageImage | null; onChange: (v: ResearchPageImage) => void; img: ImageCtx }) {
    const ref = useRef<HTMLInputElement>(null);
    return (
        <ImagePicker
            id={id}
            label={label}
            image={value?.src ? value : null}
            contain
            busy={img.busy === id}
            inputRef={ref}
            onFiles={(files) => img.upload(files, id, value, onChange)}
            onAlt={(alt) => value && onChange({ ...value, alt })}
        >
            {value?.width ? (
                <p className="text-xs text-[#5B6672]">
                    {value.width} × {value.height} pixels
                </p>
            ) : null}
        </ImagePicker>
    );
}

function IconSelect({ id, label, value, onChange }: { id: string; label?: string; value: string; onChange: (v: string) => void }) {
    const Icon = ICONS[value as ResearchIcon];
    return (
        <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-md border border-[#E6E8EC] text-[#7A5418]" aria-hidden>
                {Icon ? <Icon className="h-4 w-4" /> : null}
            </span>
            <select id={id} aria-label={label} className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
                {!(value in ICONS) && <option value={value}>Choose an icon</option>}
                {(Object.keys(ICON_LABELS) as ResearchIcon[]).map((k) => (
                    <option key={k} value={k}>
                        {ICON_LABELS[k]}
                    </option>
                ))}
            </select>
        </div>
    );
}

function ColorInput({ id, label, value, onChange }: { id: string; label?: string; value: string; onChange: (v: string) => void }) {
    const valid = /^#[0-9A-Fa-f]{6}$/.test(value);
    return (
        <div className="flex items-center gap-2">
            <input type="color" aria-label={label ? `${label}, picker` : "Colour picker"} className="h-9 w-11 flex-none cursor-pointer rounded-md border border-[#E6E8EC] bg-white p-1" value={valid ? value : "#000000"} onChange={(e) => onChange(e.target.value.toUpperCase())} />
            <Input id={id} aria-label={label} value={value} placeholder="#3F6FA8" onChange={(e) => onChange(e.target.value)} className="font-mono uppercase" />
        </div>
    );
}

/** One input for a simple field; `label` is set when the field has no visible label (compact rows). */
function SimpleInput({ f, id, value, onChange, block, label }: { f: FieldDef; id: string; value: unknown; onChange: (v: unknown) => void; block: Obj; label?: string }) {
    switch (f.kind) {
        case "text":
            return <Input id={id} aria-label={label} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />;
        case "textarea":
            return <Textarea id={id} aria-label={label} rows={3} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />;
        case "number":
            return <Input id={id} aria-label={label} type="number" inputMode="numeric" value={value == null ? "" : String(value)} onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} />;
        case "animate":
            return (
                <Input
                    id={id}
                    aria-label={label}
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    placeholder="No animation"
                    value={value == null ? "" : String(value)}
                    onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
                />
            );
        case "color":
            return <ColorInput id={id} label={label} value={String(value ?? "")} onChange={onChange} />;
        case "icon":
            return <IconSelect id={id} label={label} value={String(value ?? "")} onChange={onChange} />;
        case "select": {
            const options = f.options(block).filter(Boolean);
            const v = String(value ?? "");
            return (
                <select id={id} aria-label={label} className={selectClass} value={v} onChange={(e) => onChange(e.target.value)}>
                    {(!v || !options.includes(v)) && <option value={v}>{v ? `${v} (not in the list)` : "Choose…"}</option>}
                    {options.map((o) => (
                        <option key={o} value={o}>
                            {o}
                        </option>
                    ))}
                </select>
            );
        }
        default:
            return null;
    }
}

function ItemsEditor({ f, id, items, onChange, block, img }: { f: Extract<FieldDef, { kind: "items" }>; id: string; items: Obj[]; onChange: (v: Obj[]) => void; block: Obj; img: ImageCtx }) {
    const label = (s: string) => `${f.what[0].toUpperCase()}${f.what.slice(1)} ${s}`;
    if (f.compact) {
        const cols = `2rem repeat(${f.fields.length}, minmax(0, 1fr)) auto`;
        return (
            <div className="space-y-1.5">
                <div className="hidden gap-2 px-0.5 text-xs font-bold text-[#5B6672] sm:grid" style={{ gridTemplateColumns: cols }} aria-hidden>
                    <span />
                    {f.fields.map((sub) => (
                        <span key={sub.key}>{sub.label}</span>
                    ))}
                    <span className="w-[104px]" />
                </div>
                <div className="max-h-[560px] space-y-1.5 overflow-y-auto pr-1">
                    {items.map((item, i) => (
                        <div key={i} className="grid items-center gap-2 sm:[grid-template-columns:var(--cols)]" style={{ "--cols": cols } as React.CSSProperties}>
                            <span className="text-right text-xs font-bold text-[#5B6672]">{i + 1}</span>
                            {f.fields.map((sub) => (
                                <SimpleInput
                                    key={sub.key}
                                    f={sub}
                                    id={`${id}-${i}-${sub.key}`}
                                    label={label(`${i + 1}, ${sub.label.toLowerCase()}`)}
                                    value={item[sub.key]}
                                    block={block}
                                    onChange={(v) => onChange(replaceAt(items, i, { ...item, [sub.key]: v }))}
                                />
                            ))}
                            <RowTools i={i} count={items.length} what={f.what} onMove={(to) => onChange(move(items, i, to))} onRemove={() => onChange(removeAt(items, i))} />
                        </div>
                    ))}
                </div>
                <AddButton onClick={() => onChange([...items, f.newItem()])}>Add {f.what}</AddButton>
            </div>
        );
    }
    return (
        <div className="space-y-3">
            {items.map((item, i) => (
                <div key={i} className="rounded-lg border border-[#E6E8EC] p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#1F2933]">{label(String(i + 1))}</p>
                        <RowTools i={i} count={items.length} what={f.what} onMove={(to) => onChange(move(items, i, to))} onRemove={() => onChange(removeAt(items, i))} />
                    </div>
                    <FieldsForm fields={f.fields} value={item} onChange={(v) => onChange(replaceAt(items, i, v))} id={`${id}-${i}`} block={block} img={img} />
                </div>
            ))}
            <AddButton onClick={() => onChange([...items, f.newItem()])}>Add {f.what}</AddButton>
        </div>
    );
}

/** The form for an object: one control per field, nested lists and objects included. */
function FieldsForm({ fields, value, onChange, id, block, img }: { fields: FieldDef[]; value: Obj; onChange: (v: Obj) => void; id: string; block: Obj; img: ImageCtx }) {
    const put = (key: string, v: unknown) => onChange({ ...value, [key]: v });
    return (
        <div className="grid gap-4 md:grid-cols-2">
            {fields.map((f) => {
                const fid = `${id}-${f.key}`;
                const v = value[f.key];
                const span = f.wide || f.kind === "items" || f.kind === "object" || f.kind === "image" ? "md:col-span-2" : "";
                const label = f.optional && f.kind !== "object" && f.kind !== "checkbox" ? `${f.label} (optional)` : f.label;
                let control: React.ReactNode;
                if (f.kind === "checkbox") {
                    return (
                        <label key={f.key} className={`flex items-center gap-2 text-sm font-medium text-[#1F2933] ${span}`}>
                            <input type="checkbox" className="h-4 w-4 accent-[#9A6B1F]" checked={!!v} onChange={(e) => put(f.key, e.target.checked)} />
                            {f.label}
                        </label>
                    );
                } else if (f.kind === "object") {
                    return (
                        <div key={f.key} className={`rounded-lg border border-[#E6E8EC] bg-[#FAFBFC] p-3 ${span}`}>
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <p className="text-sm font-bold text-[#1F2933]">{f.label}</p>
                                    {f.hint && <p className="text-xs text-[#5B6672]">{f.hint}</p>}
                                </div>
                                {v != null && f.optional && (
                                    <Button type="button" variant="ghost" size="sm" className="text-[#B42318] hover:text-[#B42318]" onClick={() => put(f.key, undefined)}>
                                        <Trash2 className="mr-1 h-4 w-4" /> Remove
                                    </Button>
                                )}
                            </div>
                            {v == null ? (
                                <AddButton onClick={() => put(f.key, f.newValue())}>Add {f.label.toLowerCase()}</AddButton>
                            ) : (
                                <FieldsForm fields={f.fields} value={v as Obj} onChange={(nv) => put(f.key, nv)} id={fid} block={block} img={img} />
                            )}
                        </div>
                    );
                } else if (f.kind === "image") {
                    return (
                        <div key={f.key} className={span}>
                            <ImageField id={fid} label={f.label} value={(v as ResearchPageImage) ?? null} onChange={(nv) => put(f.key, nv)} img={img} />
                        </div>
                    );
                } else if (f.kind === "items") {
                    control = <ItemsEditor f={f} id={fid} items={(v as Obj[]) ?? []} onChange={(nv) => put(f.key, nv)} block={block} img={img} />;
                } else if (f.kind === "strings") {
                    control = <TextList id={fid} items={(v as string[]) ?? []} onChange={(nv) => put(f.key, nv)} what="line" addLabel="Add line" />;
                } else {
                    control = <SimpleInput f={f} id={fid} value={v} onChange={(nv) => put(f.key, nv)} block={block} />;
                }
                return (
                    <div key={f.key} className={span}>
                        <Field id={f.kind === "items" || f.kind === "strings" ? `${fid}-0` : fid} label={label} hint={f.hint}>
                            {control}
                        </Field>
                    </div>
                );
            })}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Editor                                                               */
/* ------------------------------------------------------------------ */

const blockProblem = (b: BlockDef, value: unknown): string | null => {
    if (b.list) {
        const list = (value as Obj[]) ?? [];
        for (let i = 0; i < list.length; i++) {
            const p = firstEmpty(b.list.fields, list[i], `${b.list.what[0].toUpperCase()}${b.list.what.slice(1)} ${i + 1}`);
            if (p) return p;
        }
        return null;
    }
    return firstEmpty(b.fields ?? [], value as Obj);
};

const cleanBlock = (b: BlockDef, value: unknown) => (b.list ? ((value as Obj[]) ?? []).map((item) => cleanValue(b.list!.fields, item)) : cleanValue(b.fields ?? [], value as Obj));

export default function ResearchPageEditor({ slug }: { slug: string }) {
    const { data: page, isLoading, isError } = useGetServicePageQuery({ section: SECTION, slug });
    const [updatePage, { isLoading: saving }] = useUpdateServicePageMutation();
    const [uploadAttachments] = useUploadAttachmentsMutation();
    const [deleteAttachment] = useDeleteAttachmentMutation();

    const saved = useMemo(() => (page ? toDraft(page) : null), [page]);
    const [draft, setDraft] = useState<Draft | null>(saved);
    // Start again from the saved page whenever it reloads (e.g. after Save).
    const [base, setBase] = useState(saved);
    if (base !== saved) {
        setBase(saved);
        setDraft(saved);
    }
    const [panel, setPanel] = useState<PanelKey>("header");
    const [showPreview, setShowPreview] = useState(true);
    const [uploading, setUploading] = useState<string | null>(null);
    // Images uploaded in this visit and not saved yet: removed again, they are deleted at once.
    const fresh = useRef(new Set<string>());

    const dirty = !!draft && !!saved && JSON.stringify(draft) !== JSON.stringify(saved);

    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center rounded-xl border border-[#E6E8EC] bg-white py-24">
                <Loader2 className="h-6 w-6 animate-spin text-[#9A6B1F]" />
            </div>
        );
    }
    if (isError || !draft || !saved) {
        return <div className="rounded-xl border border-[#E6E8EC] bg-white p-10 text-center text-[#5B6672]">Could not load this page. Refresh to try again.</div>;
    }

    const r = (draft.content.research ?? {}) as Obj;
    const set = (fn: (x: Draft) => Draft) => setDraft((cur) => (cur ? fn(cur) : cur));
    const setResearch = (key: string, value: unknown) =>
        set((x) => {
            const research = { ...((x.content.research ?? {}) as Obj) };
            if (value === undefined) delete research[key];
            else research[key] = value;
            return { ...x, content: { ...x.content, research: research as Draft["content"]["research"] } };
        });

    const dropIds = (value: unknown) =>
        uploadIds(value).forEach((id) => {
            if (fresh.current.has(id)) {
                fresh.current.delete(id);
                deleteAttachment(id).catch(() => undefined);
            }
        });

    const setHeaderImage = (image: HeaderImage | null) => {
        dropIds(draft.content.headerImage);
        if (image) fresh.current.add(image.attachment_id);
        // undefined is left out of the saved page, which then shows its default photo.
        set((x) => ({ ...x, content: { ...x.content, headerImage: image ?? undefined } }));
    };

    const img: ImageCtx = {
        busy: uploading,
        upload: async (files, id, prev, put) => {
            const file = Array.from(files ?? []).find((f) => f.type.startsWith("image/"));
            if (!file) return;
            setUploading(id);
            try {
                const res = await uploadAttachments({ files: [file] }).unwrap();
                const a = res.attachments[0];
                fresh.current.add(a.attachment_id);
                const src = a.file_path_large || a.file_path;
                const size = await imageSize(resolveSiteImage(src));
                dropIds(prev);
                put({ src, alt: prev?.alt ?? "", attachment_id: a.attachment_id, ...size });
                if (!prev?.alt) toast.success("Map uploaded. Describe it for people who can't see it.");
            } catch {
                toast.error("Could not upload. Use a JPG, PNG or WebP image and try again.");
            } finally {
                setUploading(null);
            }
        },
    };

    const findProblem = (): { panel: PanelKey; message: string } | null => {
        if (blank(draft.title.en)) return { panel: "header", message: "Add an English title." };
        if (blank(draft.summary.en)) return { panel: "header", message: "Add an English summary." };
        if (blank(r.introTitle)) return { panel: "intro", message: "Add a heading for the introduction." };
        if (!draft.content.intro.length || draft.content.intro.some(blank)) return { panel: "intro", message: "Fill in or remove the empty introduction paragraph." };
        for (const b of BLOCKS) {
            if (r[b.key] === undefined) continue;
            const p = blockProblem(b, r[b.key]);
            if (p) return { panel: b.key, message: `${b.label}: fill in ${p}.` };
        }
        return null;
    };

    const clean = (): Draft => {
        const research: Obj = { ...r, introTitle: String(r.introTitle ?? "").trim() };
        for (const b of BLOCKS) if (research[b.key] !== undefined) research[b.key] = cleanBlock(b, research[b.key]);
        return {
            title: { en: draft.title.en.trim(), am: draft.title.am.trim() },
            summary: { en: draft.summary.en.trim(), am: draft.summary.am.trim() },
            content: { ...draft.content, intro: draft.content.intro.map((s) => s.trim()), research: research as Draft["content"]["research"] },
        };
    };

    const discard = () => {
        dropIds(draft.content);
        setDraft(saved);
    };

    const save = async () => {
        const problem = findProblem();
        if (problem) {
            setPanel(problem.panel);
            toast.error(problem.message);
            return;
        }
        const body = clean();
        try {
            await updatePage({ section: SECTION, slug, data: body }).unwrap();
            // Remove uploads the saved page no longer uses.
            const keep = new Set(uploadIds(body.content));
            uploadIds(saved.content)
                .filter((id) => !keep.has(id))
                .forEach((id) => deleteAttachment(id).catch(() => undefined));
            fresh.current.clear();
            toast.success("Page saved. It's live on the website now.");
        } catch (e: unknown) {
            toast.error((e as { data?: { message?: string } })?.data?.message || "Could not save. Please try again.");
        }
    };

    // Parts already on the page first, in page order; the rest after them.
    const nav: { key: PanelKey; label: string; meta: string; shown: boolean }[] = [
        { key: "header", label: "Title, image and summary", meta: "Page header, English and Amharic", shown: true },
        { key: "intro", label: "Introduction", meta: "Heading and opening paragraphs", shown: true },
        ...BLOCKS.filter((b) => r[b.key] !== undefined).map((b) => ({ key: b.key, label: b.label, meta: b.meta, shown: true })),
        ...BLOCKS.filter((b) => r[b.key] === undefined).map((b) => ({ key: b.key, label: b.label, meta: b.meta, shown: false })),
    ];
    const block = BLOCKS.find((b) => b.key === panel);
    const firstUnused = nav.findIndex((n) => !n.shown);

    return (
        <div className={`mx-auto space-y-6 ${showPreview ? "max-w-[1680px]" : "max-w-[1280px]"}`}>
            {/* Title bar */}
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-sm font-semibold text-[#5B6672]">Geological Research</p>
                    <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-extrabold text-[#1C1F3F]">
                        {saved.title.en}
                        {dirty && <span className="rounded-full bg-[#FDF1DC] px-2 py-0.5 text-xs font-bold text-[#7A3E00]">Unsaved changes</span>}
                    </h1>
                    <p className="mt-1 text-[15px] text-[#5B6672]">
                        What visitors see at /{SECTION}/{slug}.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {!showPreview && (
                        <Button type="button" variant="outline" onClick={() => setShowPreview(true)} className="text-[#9A6B1F]">
                            <Eye className="mr-1 h-4 w-4" /> Show preview
                        </Button>
                    )}
                    <Link
                        href={`/${SECTION}/${slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D5D9DF] bg-white px-3.5 py-2 text-sm font-bold text-[#9A6B1F] hover:text-[#7A5418]"
                    >
                        View page <ExternalLink className="h-4 w-4" aria-hidden />
                    </Link>
                    <ComponentGuard anyPermissions={["SERVICE_PAGES:UPDATE"]} fallback={<span className="text-sm text-[#5B6672]">You can view this page but not save changes.</span>}>
                        <Button variant="outline" onClick={discard} disabled={!dirty || saving}>
                            Discard
                        </Button>
                        <Button onClick={save} disabled={!dirty || saving || !!uploading} className="bg-[#9A6B1F] text-white hover:bg-[#7A5418]">
                            {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                            Save changes
                        </Button>
                    </ComponentGuard>
                </div>
            </div>

            <div className="flex flex-wrap items-start gap-6">
                {/* Parts of the page */}
                <nav aria-label="Parts of the page" className={`w-full rounded-xl border border-[#E6E8EC] bg-white p-2 ${showPreview ? "" : "lg:sticky lg:top-4 lg:w-64 lg:flex-none"}`}>
                    <ul className={`flex gap-1 overflow-x-auto ${showPreview ? "" : "lg:flex-col"}`}>
                        {nav.map((p, i) => {
                            const on = p.key === panel;
                            return (
                                <li key={p.key} className={`flex-none ${i === firstUnused ? `border-l border-[#E6E8EC] pl-1 ${showPreview ? "" : "lg:mt-2 lg:border-l-0 lg:border-t lg:pl-0 lg:pt-2"}` : ""}`}>
                                    <button
                                        type="button"
                                        onClick={() => setPanel(p.key)}
                                        aria-current={on ? "page" : undefined}
                                        className={`block w-full whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left transition ${showPreview ? "" : "lg:whitespace-normal"} ${
                                            on ? "bg-[#FAF3E3] text-[#7A5418] shadow-[inset_3px_0_0_#9A6B1F]" : "text-[#1F2933] hover:bg-[#F7F8FA]"
                                        }`}
                                    >
                                        <span className={`block text-[15px] font-bold ${p.shown ? "" : "text-[#8A94A0]"}`}>{p.label}</span>
                                        <span className={`mt-0.5 hidden text-[13px] text-[#5B6672] ${showPreview ? "" : "lg:block"}`}>{p.shown ? p.meta : "Not on this page"}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <div className={`min-w-0 ${showPreview ? "flex-[1_1_420px]" : "flex-[999_1_560px]"}`}>
                    {panel === "header" && (
                        <Panel title="Title, image and summary" hint="Shown in the page header and used as the tab name. Leave Amharic empty to show the English text.">
                            <div className="grid gap-4 md:grid-cols-2">
                                <Field id="title-en" label="Title (English)">
                                    <Input id="title-en" value={draft.title.en} onChange={(e) => set((x) => ({ ...x, title: { ...x.title, en: e.target.value } }))} />
                                </Field>
                                <Field id="title-am" label="Title (Amharic)">
                                    <Input id="title-am" lang="am" value={draft.title.am} onChange={(e) => set((x) => ({ ...x, title: { ...x.title, am: e.target.value } }))} />
                                </Field>
                                <Field id="summary-en" label="Summary (English)">
                                    <Textarea id="summary-en" rows={3} value={draft.summary.en} onChange={(e) => set((x) => ({ ...x, summary: { ...x.summary, en: e.target.value } }))} />
                                </Field>
                                <Field id="summary-am" label="Summary (Amharic)">
                                    <Textarea id="summary-am" lang="am" rows={3} value={draft.summary.am} onChange={(e) => set((x) => ({ ...x, summary: { ...x.summary, am: e.target.value } }))} />
                                </Field>
                            </div>
                            <HeaderImageField
                                image={draft.content.headerImage ?? null}
                                defaultSrc={defaultSectionHeaderImage(SECTION, slug, draft)}
                                onChange={setHeaderImage}
                                onBusyChange={(busy) => setUploading(busy ? "header" : null)}
                            />
                        </Panel>
                    )}

                    {panel === "intro" && (
                        <Panel title="Introduction" hint="The heading and opening paragraphs at the top of the page. English only for now.">
                            <Field id="intro-title" label="Heading">
                                <Input id="intro-title" value={String(r.introTitle ?? "")} onChange={(e) => setResearch("introTitle", e.target.value)} />
                            </Field>
                            <Field id="intro-0" label="Paragraphs">
                                <TextList id="intro" items={draft.content.intro} onChange={(intro) => set((x) => ({ ...x, content: { ...x.content, intro } }))} what="paragraph" multiline addLabel="Add paragraph" />
                            </Field>
                        </Panel>
                    )}

                    {block && (
                        <Panel
                            title={block.label}
                            hint={block.hint}
                            actions={
                                r[block.key] !== undefined ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="text-[#B42318]"
                                        onClick={() => {
                                            dropIds(r[block.key]);
                                            setResearch(block.key, undefined);
                                        }}
                                    >
                                        <Trash2 className="mr-1 h-4 w-4" /> Remove from page
                                    </Button>
                                ) : null
                            }
                        >
                            {r[block.key] === undefined ? (
                                <div className="rounded-lg border border-dashed border-[#D5D9DF] bg-[#FAFBFC] px-6 py-10 text-center">
                                    <p className="text-[15px] text-[#3D4752]">This part is not on this page.</p>
                                    <Button type="button" className="mt-4 bg-[#9A6B1F] text-white hover:bg-[#7A5418]" onClick={() => setResearch(block.key, block.newValue())}>
                                        <Plus className="mr-1 h-4 w-4" /> Add {block.label.toLowerCase()}
                                    </Button>
                                </div>
                            ) : block.list ? (
                                <ItemsEditor
                                    f={{ key: block.key, label: block.label, kind: "items", what: block.list.what, fields: block.list.fields, newItem: block.list.newItem }}
                                    id={block.key}
                                    items={r[block.key] as Obj[]}
                                    onChange={(v) => setResearch(block.key, v)}
                                    block={r}
                                    img={img}
                                />
                            ) : (
                                <FieldsForm fields={block.fields ?? []} value={r[block.key] as Obj} onChange={(v) => setResearch(block.key, v)} id={block.key} block={r[block.key] as Obj} img={img} />
                            )}
                        </Panel>
                    )}
                </div>

                {showPreview && (
                    <div className="min-w-0 flex-[1.25_1_480px] lg:sticky lg:top-4">
                        <ServicePagePreview section={SECTION} slug={slug} draft={draft} part={block?.preview ?? (panel === "intro" ? "intro" : panel)} onHide={() => setShowPreview(false)} />
                    </div>
                )}
            </div>
        </div>
    );
}
