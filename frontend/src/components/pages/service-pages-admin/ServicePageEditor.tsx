"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    Activity,
    FileText,
    Flame,
    Map as MapIcon,
    Drill,
    Droplet,
    Eye,
    ExternalLink,
    FlaskConical,
    Gem,
    ImagePlus,
    LineChart,
    Loader2,
    Mail,
    MapPin,
    Phone,
    Plus,
    Trash2,
    TriangleAlert,
    Users,
    Wrench,
    type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import HeaderImageField from "@/components/common/HeaderImageField";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import { useGetServicePageQuery, useUpdateServicePageMutation } from "@/redux/api/servicePageApi";
import { useDeleteAttachmentMutation, useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import type { ServicePage, ServicePageDetails, ServicePageImage, UpdateServicePagePayload } from "@/redux/types/servicePage";
import type { HeaderImage } from "@/redux/types/pageHeader";
import { defaultSectionHeaderImage } from "@/lib/service-pages";
import type { Section, SectionIcon } from "@/lib/gie-sections";
import { resolveSiteImage } from "@/utils/fileUrl";
import ServicePagePreview from "./ServicePagePreview";

/* ------------------------------------------------------------------ */
/* Types and helpers                                                    */
/* ------------------------------------------------------------------ */

type Draft = UpdateServicePagePayload;
type Details = ServicePageDetails;
type BlockKey = keyof Required<Details>;
type PanelKey = "header" | "intro" | "offer" | BlockKey;
type UploadTarget = "header" | "gallery" | "sideList" | "introFigure" | "callout" | "band";

const toDraft = (p: ServicePage): Draft => ({
    title: { en: p.title.en ?? "", am: p.title.am ?? "" },
    summary: { en: p.summary.en ?? "", am: p.summary.am ?? "" },
    content: structuredClone(p.content),
});

export const move = <T,>(list: T[], from: number, to: number): T[] => {
    if (to < 0 || to >= list.length) return list;
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
};
export const replaceAt = <T,>(list: T[], i: number, value: T): T[] => list.map((x, j) => (j === i ? value : x));
export const removeAt = <T,>(list: T[], i: number): T[] => list.filter((_, j) => j !== i);
const blank = (s: string | undefined | null) => !s || !s.trim();

/** IDs of uploaded images the page uses, so replaced uploads can be cleaned up after saving. */
const uploadIds = (d: Draft): string[] => {
    const ids = (d.content.details?.gallery ?? []).map((g) => g.attachment_id);
    ids.push(d.content.headerImage?.attachment_id);
    ids.push(d.content.details?.sideList?.image?.attachment_id);
    ids.push(d.content.details?.introFigure?.attachment_id);
    ids.push(d.content.details?.callout?.image?.attachment_id);
    ids.push(d.content.details?.band?.image?.attachment_id);
    return ids.filter((x): x is string => !!x);
};

const NEW_BLOCK: { [K in BlockKey]: () => NonNullable<Details[K]> } = {
    stats: () => [{ value: "", label: "" }],
    chips: () => ({ title: "", items: [""] }),
    gallery: () => [],
    cards: () => ({ title: "", items: [{ title: "", text: "", icon: "flask" }] }),
    table: () => ({ title: "", intro: "", columns: ["", ""], rows: [["", ""]] }),
    checklist: () => ({ title: "", intro: "", items: [""] }),
    contact: () => ({ title: "Contact", items: [{ label: "", value: "", href: "", icon: "phone" }] }),
    sideList: () => ({ title: "", items: [""], image: null }),
    introFigure: () => ({ src: "", alt: "", caption: "" }),
    steps: () => ({ title: "", intro: "", items: [{ label: "", entries: [{ title: "", text: "" }] }] }),
    callout: () => ({ title: "", image: { src: "", alt: "" }, items: [{ title: "", text: "", icon: "map" }] }),
    audience: () => ({ title: "", items: [""] }),
    band: () => ({ image: { src: "", alt: "" } }),
    departments: () => ({ title: "", intro: "", items: [{ title: "", icon: "map", items: [""] }] }),
    strip: () => ({ title: "", text: "", icon: "users", items: [""] }),
    links: () => ({ title: "", items: [{ title: "", text: "", href: "/services/" }] }),
};

const PANELS: { key: PanelKey; label: string; meta: string; optional?: boolean }[] = [
    { key: "header", label: "Title, image and summary", meta: "Page header, English and Amharic" },
    { key: "intro", label: "Introduction", meta: "Opening paragraphs" },
    { key: "band", label: "Photo band", meta: "Introduction and figures on a photo", optional: true },
    { key: "offer", label: "What we offer", meta: "Ticked list beside the introduction" },
    { key: "introFigure", label: "Intro image", meta: "Image beside the introduction", optional: true },
    { key: "stats", label: "Figures", meta: "Number cards under the introduction", optional: true },
    { key: "chips", label: "Tags", meta: "Short labels, e.g. sample types", optional: true },
    { key: "gallery", label: "Photos", meta: "Row of photos that scrolls sideways", optional: true },
    { key: "steps", label: "Steps", meta: "Cards in order, e.g. map scales", optional: true },
    { key: "departments", label: "Departments", meta: "Cards with a ticked list each", optional: true },
    { key: "strip", label: "Strip with tags", meta: "Cream strip, e.g. training", optional: true },
    { key: "cards", label: "Cards", meta: "Grid of cards with icons", optional: true },
    { key: "table", label: "Table", meta: "Projects, equipment and similar", optional: true },
    { key: "callout", label: "Photo with list", meta: "Wide photo with a white card on it", optional: true },
    { key: "checklist", label: "Checklist", meta: "Numbered list, e.g. how to request", optional: true },
    { key: "contact", label: "Contact", meta: "Phone, P.O. Box, office", optional: true },
    { key: "sideList", label: "List with image", meta: "Ticked list beside a photo", optional: true },
    { key: "audience", label: "Who uses it", meta: "Row of short labels", optional: true },
    { key: "links", label: "Related pages", meta: "Links at the end of the page", optional: true },
];

const CARD_ICONS: Record<SectionIcon, { label: string; Icon: LucideIcon }> = {
    flask: { label: "Flask", Icon: FlaskConical },
    gem: { label: "Gem", Icon: Gem },
    wrench: { label: "Wrench", Icon: Wrench },
    drill: { label: "Drill", Icon: Drill },
    chart: { label: "Chart", Icon: LineChart },
    droplet: { label: "Water drop", Icon: Droplet },
    map: { label: "Map", Icon: MapIcon },
    wave: { label: "Signal (geophysics)", Icon: Activity },
    file: { label: "Document", Icon: FileText },
    flame: { label: "Flame (geothermal)", Icon: Flame },
    alert: { label: "Warning (hazards)", Icon: TriangleAlert },
    users: { label: "People", Icon: Users },
};
const CONTACT_ICONS = {
    phone: { label: "Phone", Icon: Phone },
    mail: { label: "Mail / P.O. Box", Icon: Mail },
    pin: { label: "Location", Icon: MapPin },
} as const;

/** The first thing that would stop the page from saving, with the panel it is in. */
function findProblem(d: Draft): { panel: PanelKey; message: string } | null {
    if (blank(d.title.en)) return { panel: "header", message: "Add an English title." };
    if (blank(d.summary.en)) return { panel: "header", message: "Add an English summary." };
    if (!d.content.intro.length || d.content.intro.some(blank))
        return { panel: "intro", message: "Fill in or remove the empty introduction paragraph." };
    if (blank(d.content.highlightsTitle)) return { panel: "offer", message: "Add a heading for the list." };
    if (d.content.highlights.some((h) => blank(h.title))) return { panel: "offer", message: "Every item needs a title." };

    const x = d.content.details ?? {};
    if (x.stats?.some((s) => blank(s.value) || blank(s.label)))
        return { panel: "stats", message: "Every figure needs a number and a label." };
    if (x.chips && (blank(x.chips.title) || !x.chips.items.length || x.chips.items.some(blank)))
        return { panel: "chips", message: "Add a heading and fill in or remove empty tags." };
    const noAlt = x.gallery?.findIndex((g) => blank(g.alt)) ?? -1;
    if (noAlt >= 0) return { panel: "gallery", message: `Describe photo ${noAlt + 1} for people who can't see it.` };
    if (x.cards && (blank(x.cards.title) || x.cards.items.some((c) => blank(c.title) || blank(c.text))))
        return { panel: "cards", message: "Add a heading, and a title and text for every card." };
    if (x.table && (blank(x.table.title) || x.table.columns.some(blank)))
        return { panel: "table", message: "Add a table heading and name every column." };
    if (x.checklist && (blank(x.checklist.title) || !x.checklist.items.length || x.checklist.items.some(blank)))
        return { panel: "checklist", message: "Add a heading and fill in or remove empty steps." };
    if (x.contact && (blank(x.contact.title) || x.contact.items.some((c) => blank(c.label) || blank(c.value))))
        return { panel: "contact", message: "Add a heading, and a label and value for every line." };
    const badLink = x.contact?.items.find((c) => !blank(c.href) && !/^(tel:|mailto:|https?:\/\/)/.test(c.href!.trim()));
    if (badLink) return { panel: "contact", message: `Links start with tel:, mailto: or https:// ("${badLink.label}").` };
    if (x.sideList && (blank(x.sideList.title) || !x.sideList.items.length || x.sideList.items.some(blank)))
        return { panel: "sideList", message: "Add a heading and fill in or remove empty lines." };
    if (x.sideList?.image && blank(x.sideList.image.alt))
        return { panel: "sideList", message: "Describe the image for people who can't see it." };
    if (x.introFigure && blank(x.introFigure.src)) return { panel: "introFigure", message: "Upload the intro image, or remove it from the page." };
    if (x.introFigure && blank(x.introFigure.alt)) return { panel: "introFigure", message: "Describe the image for people who can't see it." };
    if (x.steps && (blank(x.steps.title) || !x.steps.items.length || x.steps.items.some((st) => blank(st.label) || !st.entries.length || st.entries.some((e) => blank(e.title)))))
        return { panel: "steps", message: "Add a heading, and a label and at least one titled line for every step." };
    if (x.callout && (blank(x.callout.title) || !x.callout.items.length || x.callout.items.some((c) => blank(c.title))))
        return { panel: "callout", message: "Add a heading and a title for every line." };
    if (x.callout && blank(x.callout.image.src)) return { panel: "callout", message: "Upload the photo, or remove this part from the page." };
    if (x.callout && blank(x.callout.image.alt)) return { panel: "callout", message: "Describe the photo for people who can't see it." };
    if (x.audience && (blank(x.audience.title) || !x.audience.items.length || x.audience.items.some(blank)))
        return { panel: "audience", message: "Add a heading and fill in or remove empty labels." };
    if (x.band && blank(x.band.image.src)) return { panel: "band", message: "Upload the photo, or remove the photo band from the page." };
    if (x.band && blank(x.band.image.alt)) return { panel: "band", message: "Describe the photo for people who can't see it." };
    if (x.departments && (blank(x.departments.title) || !x.departments.items.length))
        return { panel: "departments", message: "Add a heading and at least one department." };
    const badDept = x.departments?.items.findIndex((dep) => blank(dep.title) || !dep.items.length || dep.items.some(blank)) ?? -1;
    if (badDept >= 0) return { panel: "departments", message: `Department ${badDept + 1} needs a name and at least one service, with no empty lines.` };
    if (x.strip && (blank(x.strip.title) || !x.strip.items.length || x.strip.items.some(blank)))
        return { panel: "strip", message: "Add a heading and fill in or remove empty tags." };
    if (x.links && (blank(x.links.title) || !x.links.items.length || x.links.items.some((l) => blank(l.title))))
        return { panel: "links", message: "Add a heading and a title for every link." };
    const badHref = x.links?.items.find((l) => !/^\/(?!\/)[a-z0-9\-/]*$/.test(l.href.trim()));
    if (badHref) return { panel: "links", message: `Links are pages on this site, e.g. /services/drilling ("${badHref.title}").` };
    return null;
}

/** Trims text and drops an empty photo row, so the saved page has no blank blocks. */
function clean(d: Draft): Draft {
    const t = (s: string) => s.trim();
    const details: Details = structuredClone(d.content.details ?? {});
    if (details.gallery && !details.gallery.length) delete details.gallery;
    if (details.sideList && !details.sideList.image) delete details.sideList.image;
    const content = {
        ...d.content,
        intro: d.content.intro.map(t),
        highlightsTitle: t(d.content.highlightsTitle),
        highlights: d.content.highlights.map((h) => ({ title: t(h.title), text: t(h.text) })),
        details: Object.keys(details).length ? details : undefined,
    };
    if (!content.details) delete content.details;
    return {
        title: { en: t(d.title.en), am: t(d.title.am) },
        summary: { en: t(d.summary.en), am: t(d.summary.am) },
        content,
    };
}

/* ------------------------------------------------------------------ */
/* Small building blocks                                                */
/* ------------------------------------------------------------------ */

export const selectClass =
    "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function Panel({ title, hint, actions, children }: { title: string; hint?: string; actions?: ReactNode; children: ReactNode }) {
    return (
        <section className="rounded-xl border border-[#E6E8EC] bg-white">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF0F3] px-5 py-4">
                <div>
                    <h2 className="text-lg font-bold text-[#1C1F3F]">{title}</h2>
                    {hint && <p className="mt-0.5 text-[13px] text-[#5B6672]">{hint}</p>}
                </div>
                {actions}
            </div>
            <div className="space-y-4 p-5">{children}</div>
        </section>
    );
}

export function RowTools({ i, count, onMove, onRemove, what }: { i: number; count: number; onMove: (to: number) => void; onRemove: () => void; what: string }) {
    const n = i + 1;
    return (
        <div className="flex flex-none items-center gap-0.5">
            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" disabled={i === 0} onClick={() => onMove(i - 1)} aria-label={`Move ${what} ${n} up`}>
                <ArrowUp className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" disabled={i === count - 1} onClick={() => onMove(i + 1)} aria-label={`Move ${what} ${n} down`}>
                <ArrowDown className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-[#B42318] hover:text-[#B42318]" onClick={onRemove} aria-label={`Remove ${what} ${n}`}>
                <Trash2 className="h-4 w-4" />
            </Button>
        </div>
    );
}

export function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
    return (
        <Button type="button" variant="outline" size="sm" onClick={onClick} className="text-[#7A5418]">
            <Plus className="mr-1 h-4 w-4" /> {children}
        </Button>
    );
}

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
    return (
        <div className="min-w-0 space-y-1.5">
            <Label htmlFor={id}>{label}</Label>
            {children}
            {hint && <p className="text-xs text-[#5B6672]">{hint}</p>}
        </div>
    );
}

/** Editable list of single lines (or paragraphs). */
export function TextList({ id, items, onChange, what, multiline, addLabel }: { id: string; items: string[]; onChange: (v: string[]) => void; what: string; multiline?: boolean; addLabel: string }) {
    return (
        <div className="space-y-2.5">
            {items.map((item, i) => (
                <div key={i} className="flex items-start gap-2">
                    <span className="mt-2 w-5 flex-none text-right text-xs font-bold text-[#5B6672]">{i + 1}</span>
                    {multiline ? (
                        <Textarea id={`${id}-${i}`} aria-label={`${what} ${i + 1}`} rows={4} value={item} onChange={(e) => onChange(replaceAt(items, i, e.target.value))} />
                    ) : (
                        <Input id={`${id}-${i}`} aria-label={`${what} ${i + 1}`} value={item} onChange={(e) => onChange(replaceAt(items, i, e.target.value))} />
                    )}
                    <RowTools i={i} count={items.length} what={what} onMove={(to) => onChange(move(items, i, to))} onRemove={() => onChange(removeAt(items, i))} />
                </div>
            ))}
            <AddButton onClick={() => onChange([...items, ""])}>{addLabel}</AddButton>
        </div>
    );
}

/** One uploaded image with its description: preview, add or replace, and the alt text. */
export function ImagePicker({
    id,
    label = "Image",
    image,
    contain,
    busy,
    inputRef,
    onFiles,
    onAlt,
    children,
}: {
    id: string;
    label?: string;
    image: ServicePageImage | null;
    contain?: boolean;
    busy: boolean;
    inputRef: React.RefObject<HTMLInputElement | null>;
    onFiles: (files: FileList | null) => void;
    onAlt: (alt: string) => void;
    children?: ReactNode;
}) {
    return (
        <div className="rounded-lg border border-[#E6E8EC] p-3">
            <p className="text-sm font-bold text-[#1F2933]">{label}</p>
            <div className="mt-2 flex flex-wrap items-start gap-4">
                {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={resolveSiteImage(image.src)} alt="" className={`h-36 w-56 rounded-md bg-slate-100 ${contain ? "object-contain" : "object-cover"}`} />
                ) : (
                    <div className="flex h-36 w-56 items-center justify-center rounded-md border border-dashed border-[#D5D9DF] text-xs text-[#5B6672]">No image yet</div>
                )}
                <div className="min-w-[220px] flex-1 space-y-3">
                    {image && (
                        <Field id={`${id}-alt`} label="Description">
                            <Input id={`${id}-alt`} value={image.alt} onChange={(e) => onAlt(e.target.value)} />
                        </Field>
                    )}
                    {children}
                    <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
                    <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()} className="text-[#7A5418]">
                        {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-1 h-4 w-4" />}
                        {image ? `Replace ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
                    </Button>
                </div>
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Editor                                                               */
/* ------------------------------------------------------------------ */

export default function ServicePageEditor({ section, slug }: { section: string; slug: string }) {
    const { data: page, isLoading, isError } = useGetServicePageQuery({ section, slug });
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
    const [uploading, setUploading] = useState<UploadTarget | null>(null);
    // Images uploaded in this visit and not saved yet: removed again, they are deleted at once.
    const fresh = useRef(new Set<string>());
    const galleryInput = useRef<HTMLInputElement>(null);
    const figureInput = useRef<HTMLInputElement>(null);
    const calloutInput = useRef<HTMLInputElement>(null);
    const sideInput = useRef<HTMLInputElement>(null);
    const bandInput = useRef<HTMLInputElement>(null);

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
        return (
            <div className="rounded-xl border border-[#E6E8EC] bg-white p-10 text-center text-[#5B6672]">
                Could not load this page. Refresh to try again, or go back to{" "}
                <Link href="/admin/service-pages" className="font-bold text-[#9A6B1F] underline">
                    Service Pages
                </Link>
                .
            </div>
        );
    }

    const d = draft.content.details ?? {};
    const set = (fn: (x: Draft) => Draft) => setDraft((cur) => (cur ? fn(cur) : cur));
    const setContent = (fields: Partial<Draft["content"]>) => set((x) => ({ ...x, content: { ...x.content, ...fields } }));
    const setBlock = <K extends BlockKey>(key: K, value: Details[K] | undefined) =>
        set((x) => {
            const details: Details = { ...(x.content.details ?? {}) };
            if (value === undefined) delete details[key];
            else details[key] = value;
            return { ...x, content: { ...x.content, details } };
        });

    const dropUpload = (img: { attachment_id?: string } | null | undefined) => {
        const id = img?.attachment_id;
        if (id && fresh.current.has(id)) {
            fresh.current.delete(id);
            deleteAttachment(id).catch(() => undefined);
        }
    };

    const setHeaderImage = (image: HeaderImage | null) => {
        dropUpload(draft.content.headerImage);
        if (image) fresh.current.add(image.attachment_id);
        // undefined is left out of the saved page, which then shows its default photo.
        setContent({ headerImage: image ?? undefined });
    };

    const upload = async (files: FileList | null, target: UploadTarget) => {
        const list = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
        if (!list.length) return;
        setUploading(target);
        try {
            const res = await uploadAttachments({ files: target === "gallery" ? list : list.slice(0, 1) }).unwrap();
            const imgs: ServicePageImage[] = res.attachments.map((a) => {
                fresh.current.add(a.attachment_id);
                return { src: a.file_path_large || a.file_path, alt: "", attachment_id: a.attachment_id };
            });
            if (target === "gallery") {
                setBlock("gallery", [...(d.gallery ?? []), ...imgs]);
                toast.success(imgs.length === 1 ? "Photo added. Describe it below." : `${imgs.length} photos added. Describe each below.`);
            } else if (target === "sideList" && d.sideList) {
                dropUpload(d.sideList.image);
                setBlock("sideList", { ...d.sideList, image: { ...imgs[0], alt: d.sideList.image?.alt ?? "" } });
            } else if (target === "introFigure" && d.introFigure) {
                dropUpload(d.introFigure);
                setBlock("introFigure", { ...imgs[0], alt: d.introFigure.alt, caption: d.introFigure.caption });
            } else if (target === "band" && d.band) {
                dropUpload(d.band.image);
                setBlock("band", { image: { ...imgs[0], alt: d.band.image.alt } });
            } else if (target === "callout" && d.callout) {
                dropUpload(d.callout.image);
                setBlock("callout", { ...d.callout, image: { ...imgs[0], alt: d.callout.image.alt } });
            }
        } catch {
            toast.error("Could not upload. Use a JPG, PNG or WebP image and try again.");
        } finally {
            setUploading(null);
        }
    };

    const discard = () => {
        uploadIds(draft).forEach((id) => dropUpload({ attachment_id: id }));
        setDraft(saved);
    };

    const save = async () => {
        const problem = findProblem(draft);
        if (problem) {
            setPanel(problem.panel);
            toast.error(problem.message);
            return;
        }
        const body = clean(draft);
        try {
            await updatePage({ section, slug, data: body }).unwrap();
            // Remove uploads the saved page no longer uses.
            const keep = new Set(uploadIds(body));
            uploadIds(saved)
                .filter((id) => !keep.has(id))
                .forEach((id) => deleteAttachment(id).catch(() => undefined));
            fresh.current.clear();
            toast.success("Page saved. It's live on the website now.");
        } catch (e: unknown) {
            toast.error((e as { data?: { message?: string } })?.data?.message || "Could not save. Please try again.");
        }
    };

    const used = (key: PanelKey) => !PANELS.find((p) => p.key === key)?.optional || d[key as BlockKey] !== undefined;
    const current = PANELS.find((p) => p.key === panel)!;
    const removeBlock = (key: BlockKey) => {
        if (key === "gallery") d.gallery?.forEach(dropUpload);
        if (key === "sideList") dropUpload(d.sideList?.image);
        if (key === "introFigure") dropUpload(d.introFigure);
        if (key === "callout") dropUpload(d.callout?.image);
        if (key === "band") dropUpload(d.band?.image);
        setBlock(key, undefined);
    };
    const blockActions = (key: BlockKey) =>
        d[key] !== undefined ? (
            <Button type="button" variant="outline" size="sm" className="text-[#B42318]" onClick={() => removeBlock(key)}>
                <Trash2 className="mr-1 h-4 w-4" /> Remove from page
            </Button>
        ) : null;
    const notUsed = (key: BlockKey, what: string) => (
        <div className="rounded-lg border border-dashed border-[#D5D9DF] bg-[#FAFBFC] px-6 py-10 text-center">
            <p className="text-[15px] text-[#3D4752]">This page doesn&apos;t show {what}.</p>
            <Button type="button" className="mt-4 bg-[#9A6B1F] text-white hover:bg-[#7A5418]" onClick={() => setBlock(key, NEW_BLOCK[key]())}>
                <Plus className="mr-1 h-4 w-4" /> Add {current.label.toLowerCase()}
            </Button>
        </div>
    );

    return (
        <div className={`mx-auto space-y-6 ${showPreview ? "max-w-[1680px]" : "max-w-[1280px]"}`}>
            {/* Title bar */}
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <Link href="/admin/service-pages" className="inline-flex items-center gap-1 text-sm font-semibold text-[#5B6672] hover:text-[#1C1F3F]">
                        <ArrowLeft className="h-4 w-4" aria-hidden /> Service Pages
                    </Link>
                    <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-extrabold text-[#1C1F3F]">
                        {saved.title.en}
                        {dirty && <span className="rounded-full bg-[#FDF1DC] px-2 py-0.5 text-xs font-bold text-[#7A3E00]">Unsaved changes</span>}
                    </h1>
                    <p className="mt-1 text-[15px] text-[#5B6672]">What visitors see at /{section}/{slug}.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {!showPreview && (
                        <Button type="button" variant="outline" onClick={() => setShowPreview(true)} className="text-[#9A6B1F]">
                            <Eye className="mr-1 h-4 w-4" /> Show preview
                        </Button>
                    )}
                    <Link
                        href={`/${section}/${slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D5D9DF] bg-white px-3.5 py-2 text-sm font-bold text-[#9A6B1F] hover:text-[#7A5418]"
                    >
                        View page <ExternalLink className="h-4 w-4" aria-hidden />
                    </Link>
                    <ComponentGuard
                        anyPermissions={["SERVICE_PAGES:UPDATE"]}
                        fallback={<span className="text-sm text-[#5B6672]">You can view this page but not save changes.</span>}
                    >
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
                <nav
                    aria-label="Parts of the page"
                    className={`w-full rounded-xl border border-[#E6E8EC] bg-white p-2 ${showPreview ? "" : "lg:sticky lg:top-4 lg:w-64 lg:flex-none"}`}
                >
                    <ul className={`flex gap-1 overflow-x-auto ${showPreview ? "" : "lg:flex-col"}`}>
                        {PANELS.map((p) => {
                            const on = p.key === panel;
                            const shown = used(p.key);
                            return (
                                <li key={p.key} className="flex-none lg:flex-none">
                                    <button
                                        type="button"
                                        onClick={() => setPanel(p.key)}
                                        aria-current={on ? "page" : undefined}
                                        className={`block w-full whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left transition ${showPreview ? "" : "lg:whitespace-normal"} ${
                                            on ? "bg-[#FAF3E3] text-[#7A5418] shadow-[inset_3px_0_0_#9A6B1F]" : "text-[#1F2933] hover:bg-[#F7F8FA]"
                                        }`}
                                    >
                                        <span className={`block text-[15px] font-bold ${shown ? "" : "text-[#8A94A0]"}`}>{p.label}</span>
                                        <span className={`mt-0.5 hidden text-[13px] text-[#5B6672] ${showPreview ? "" : "lg:block"}`}>{shown ? p.meta : "Not on this page"}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <div className={`min-w-0 ${showPreview ? "flex-[1_1_420px]" : "flex-[999_1_560px]"}`}>
                    {/* Title and summary */}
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
                                defaultSrc={defaultSectionHeaderImage(section as Section["key"], slug, draft)}
                                onChange={setHeaderImage}
                                onBusyChange={(busy) => setUploading(busy ? "header" : null)}
                            />
                        </Panel>
                    )}

                    {/* Introduction */}
                    {panel === "intro" && (
                        <Panel title="Introduction" hint="The opening paragraphs, on the left of the page. English only for now.">
                            <TextList id="intro" items={draft.content.intro} onChange={(intro) => setContent({ intro })} what="paragraph" multiline addLabel="Add paragraph" />
                        </Panel>
                    )}

                    {/* What we offer */}
                    {panel === "offer" && (
                        <Panel title="What we offer" hint="The ticked list beside the introduction.">
                            <Field id="offer-title" label="Heading">
                                <Input id="offer-title" value={draft.content.highlightsTitle} onChange={(e) => setContent({ highlightsTitle: e.target.value })} />
                            </Field>
                            <div className="space-y-3">
                                {draft.content.highlights.map((h, i, all) => (
                                    <div key={i} className="flex items-start gap-2 rounded-lg border border-[#E6E8EC] p-3">
                                        <div className="grid min-w-0 flex-1 gap-2">
                                            <Input aria-label={`Item ${i + 1} title`} placeholder="Title" value={h.title} onChange={(e) => setContent({ highlights: replaceAt(all, i, { ...h, title: e.target.value }) })} />
                                            <Textarea aria-label={`Item ${i + 1} text`} placeholder="One or two sentences" rows={2} value={h.text} onChange={(e) => setContent({ highlights: replaceAt(all, i, { ...h, text: e.target.value }) })} />
                                        </div>
                                        <RowTools i={i} count={all.length} what="item" onMove={(to) => setContent({ highlights: move(all, i, to) })} onRemove={() => setContent({ highlights: removeAt(all, i) })} />
                                    </div>
                                ))}
                                <AddButton onClick={() => setContent({ highlights: [...draft.content.highlights, { title: "", text: "" }] })}>Add item</AddButton>
                            </div>
                        </Panel>
                    )}

                    {/* Intro image */}
                    {panel === "introFigure" && (
                        <Panel title="Intro image" hint="Shown beside the introduction. With it, What we offer shows as cards under the text." actions={blockActions("introFigure")}>
                            {d.introFigure ? (
                                <ImagePicker
                                    id="figure"
                                    image={d.introFigure.src ? d.introFigure : null}
                                    contain
                                    busy={uploading === "introFigure"}
                                    inputRef={figureInput}
                                    onFiles={(f) => upload(f, "introFigure")}
                                    onAlt={(alt) => setBlock("introFigure", { ...d.introFigure!, alt })}
                                >
                                    <Field id="figure-caption" label="Caption (optional)">
                                        <Input id="figure-caption" value={d.introFigure.caption ?? ""} onChange={(e) => setBlock("introFigure", { ...d.introFigure!, caption: e.target.value })} />
                                    </Field>
                                </ImagePicker>
                            ) : (
                                notUsed("introFigure", "an image beside the introduction")
                            )}
                        </Panel>
                    )}

                    {/* Steps */}
                    {panel === "steps" && (
                        <Panel title="Steps" hint="Cards shown in order from left to right, e.g. the map series from the national scale to detailed sheets." actions={blockActions("steps")}>
                            {d.steps ? (
                                (() => {
                                    const sp = d.steps!;
                                    const put = (v: Partial<typeof sp>) => setBlock("steps", { ...sp, ...v });
                                    return (
                                        <>
                                            <div className="grid gap-4 md:grid-cols-2">
                                                <Field id="steps-title" label="Heading">
                                                    <Input id="steps-title" placeholder="From the national map to detailed sheets" value={sp.title} onChange={(e) => put({ title: e.target.value })} />
                                                </Field>
                                                <Field id="steps-intro" label="Text under the heading (optional)">
                                                    <Input id="steps-intro" value={sp.intro ?? ""} onChange={(e) => put({ intro: e.target.value })} />
                                                </Field>
                                            </div>
                                            <div className="space-y-3">
                                                {sp.items.map((st, i, all) => {
                                                    const putStep = (v: typeof st) => put({ items: replaceAt(all, i, v) });
                                                    return (
                                                        <div key={i} className="rounded-lg border border-[#E6E8EC] p-3">
                                                            <div className="flex items-start gap-2">
                                                                <span className="mt-2 w-5 flex-none text-right text-xs font-bold text-[#5B6672]">{i + 1}</span>
                                                                <Input aria-label={`Step ${i + 1} label`} placeholder="Label, e.g. 1:250,000" className="font-semibold" value={st.label} onChange={(e) => putStep({ ...st, label: e.target.value })} />
                                                                <RowTools i={i} count={all.length} what="step" onMove={(to) => put({ items: move(all, i, to) })} onRemove={() => put({ items: removeAt(all, i) })} />
                                                            </div>
                                                            <div className="mt-2 space-y-2 pl-7">
                                                                {st.entries.map((en, j, ens) => (
                                                                    <div key={j} className="flex items-start gap-2">
                                                                        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                                                                            <Input aria-label={`Step ${i + 1}, line ${j + 1} title`} placeholder="Title, e.g. Gravity map" value={en.title} onChange={(e) => putStep({ ...st, entries: replaceAt(ens, j, { ...en, title: e.target.value }) })} />
                                                                            <Input aria-label={`Step ${i + 1}, line ${j + 1} detail`} placeholder="Detail, e.g. Whole country" value={en.text} onChange={(e) => putStep({ ...st, entries: replaceAt(ens, j, { ...en, text: e.target.value }) })} />
                                                                        </div>
                                                                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 flex-none text-[#B42318] hover:text-[#B42318]" aria-label={`Remove line ${j + 1} of step ${i + 1}`} onClick={() => putStep({ ...st, entries: removeAt(ens, j) })}>
                                                                            <Trash2 className="h-4 w-4" />
                                                                        </Button>
                                                                    </div>
                                                                ))}
                                                                <AddButton onClick={() => putStep({ ...st, entries: [...st.entries, { title: "", text: "" }] })}>Add line</AddButton>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                                <AddButton onClick={() => put({ items: [...sp.items, { label: "", entries: [{ title: "", text: "" }] }] })}>Add step</AddButton>
                                            </div>
                                        </>
                                    );
                                })()
                            ) : (
                                notUsed("steps", "steps")
                            )}
                        </Panel>
                    )}

                    {/* Photo with list */}
                    {panel === "callout" && (
                        <Panel title="Photo with list" hint="A wide photo with a white card on it. Each line shows its title in bold, then the detail." actions={blockActions("callout")}>
                            {d.callout ? (
                                (() => {
                                    const co = d.callout!;
                                    const put = (v: Partial<typeof co>) => setBlock("callout", { ...co, ...v });
                                    return (
                                        <>
                                            <Field id="callout-title" label="Heading">
                                                <Input id="callout-title" placeholder="Beyond the maps" value={co.title} onChange={(e) => put({ title: e.target.value })} />
                                            </Field>
                                            <div className="space-y-3">
                                                {co.items.map((c, i, all) => {
                                                    const { Icon } = CARD_ICONS[c.icon];
                                                    const putItem = (v: typeof c) => put({ items: replaceAt(all, i, v) });
                                                    return (
                                                        <div key={i} className="flex items-start gap-3 rounded-lg border border-[#E6E8EC] p-3">
                                                            <span className="mt-1 flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-secondary text-golden-dark">
                                                                <Icon className="h-5 w-5" aria-hidden />
                                                            </span>
                                                            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_1fr_10rem]">
                                                                <Input aria-label={`Line ${i + 1} title`} placeholder="Bold part, e.g. Geochemical data" value={c.title} onChange={(e) => putItem({ ...c, title: e.target.value })} />
                                                                <Input aria-label={`Line ${i + 1} detail`} placeholder="Then, e.g. in GIS formats" value={c.text} onChange={(e) => putItem({ ...c, text: e.target.value })} />
                                                                <select aria-label={`Line ${i + 1} icon`} className={selectClass} value={c.icon} onChange={(e) => putItem({ ...c, icon: e.target.value as SectionIcon })}>
                                                                    {Object.entries(CARD_ICONS).map(([k, v]) => (
                                                                        <option key={k} value={k}>{v.label}</option>
                                                                    ))}
                                                                </select>
                                                            </div>
                                                            <RowTools i={i} count={all.length} what="line" onMove={(to) => put({ items: move(all, i, to) })} onRemove={() => put({ items: removeAt(all, i) })} />
                                                        </div>
                                                    );
                                                })}
                                                <AddButton onClick={() => put({ items: [...co.items, { title: "", text: "", icon: "map" }] })}>Add line</AddButton>
                                            </div>
                                            <ImagePicker
                                                id="callout-photo"
                                                label="Photo"
                                                image={co.image.src ? co.image : null}
                                                busy={uploading === "callout"}
                                                inputRef={calloutInput}
                                                onFiles={(f) => upload(f, "callout")}
                                                onAlt={(alt) => put({ image: { ...co.image, alt } })}
                                            />
                                        </>
                                    );
                                })()
                            ) : (
                                notUsed("callout", "a photo with a list")
                            )}
                        </Panel>
                    )}

                    {/* Photo band */}
                    {panel === "band" && (
                        <Panel
                            title="Photo band"
                            hint="A wide photo at the top of the page. The introduction and the figures are shown on it: the first paragraph large, the rest smaller."
                            actions={blockActions("band")}
                        >
                            {d.band ? (
                                <ImagePicker
                                    id="band-photo"
                                    label="Photo"
                                    image={d.band.image.src ? d.band.image : null}
                                    busy={uploading === "band"}
                                    inputRef={bandInput}
                                    onFiles={(f) => upload(f, "band")}
                                    onAlt={(alt) => setBlock("band", { image: { ...d.band!.image, alt } })}
                                >
                                    <p className="text-xs text-[#5B6672]">Use a wide photo, at least 1600 pixels across. The left side is darkened so the text stays readable.</p>
                                </ImagePicker>
                            ) : (
                                notUsed("band", "a photo band")
                            )}
                        </Panel>
                    )}

                    {/* Departments */}
                    {panel === "departments" && (
                        <Panel title="Departments" hint="A grid of cards: each department with an icon and a ticked list of its services." actions={blockActions("departments")}>
                            {d.departments ? (
                                (() => {
                                    const dp = d.departments!;
                                    const put = (v: Partial<typeof dp>) => setBlock("departments", { ...dp, ...v });
                                    return (
                                        <>
                                            <div className="grid gap-4 md:grid-cols-2">
                                                <Field id="dept-title" label="Heading">
                                                    <Input id="dept-title" placeholder="Services by department" value={dp.title} onChange={(e) => put({ title: e.target.value })} />
                                                </Field>
                                                <Field id="dept-intro" label="Text under the heading (optional)">
                                                    <Input id="dept-intro" value={dp.intro ?? ""} onChange={(e) => put({ intro: e.target.value })} />
                                                </Field>
                                            </div>
                                            <div className="space-y-3">
                                                {dp.items.map((dep, i, all) => {
                                                    const { Icon } = CARD_ICONS[dep.icon];
                                                    const putDep = (v: typeof dep) => put({ items: replaceAt(all, i, v) });
                                                    return (
                                                        <div key={i} className="rounded-lg border border-[#E6E8EC] p-3">
                                                            <div className="flex items-start gap-3">
                                                                <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-secondary text-golden-dark">
                                                                    <Icon className="h-5 w-5" aria-hidden />
                                                                </span>
                                                                <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_11rem]">
                                                                    <Input aria-label={`Department ${i + 1} name`} placeholder="Department name" className="font-semibold" value={dep.title} onChange={(e) => putDep({ ...dep, title: e.target.value })} />
                                                                    <select aria-label={`Department ${i + 1} icon`} className={selectClass} value={dep.icon} onChange={(e) => putDep({ ...dep, icon: e.target.value as SectionIcon })}>
                                                                        {Object.entries(CARD_ICONS).map(([k, v]) => (
                                                                            <option key={k} value={k}>{v.label}</option>
                                                                        ))}
                                                                    </select>
                                                                </div>
                                                                <RowTools i={i} count={all.length} what="department" onMove={(to) => put({ items: move(all, i, to) })} onRemove={() => put({ items: removeAt(all, i) })} />
                                                            </div>
                                                            <div className="mt-3 pl-12">
                                                                <TextList id={`dept-${i}`} items={dep.items} onChange={(items) => putDep({ ...dep, items })} what={`Department ${i + 1} service`} addLabel="Add service" />
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                                <AddButton onClick={() => put({ items: [...dp.items, { title: "", icon: "map", items: [""] }] })}>Add department</AddButton>
                                            </div>
                                        </>
                                    );
                                })()
                            ) : (
                                notUsed("departments", "department cards")
                            )}
                        </Panel>
                    )}

                    {/* Strip with tags */}
                    {panel === "strip" && (
                        <Panel title="Strip with tags" hint="A cream strip under the departments, with an icon, a heading, a short line and tags." actions={blockActions("strip")}>
                            {d.strip ? (
                                (() => {
                                    const st = d.strip!;
                                    const put = (v: Partial<typeof st>) => setBlock("strip", { ...st, ...v });
                                    return (
                                        <>
                                            <div className="grid gap-4 md:grid-cols-[1fr_1fr_11rem]">
                                                <Field id="strip-title" label="Heading">
                                                    <Input id="strip-title" placeholder="Training" value={st.title} onChange={(e) => put({ title: e.target.value })} />
                                                </Field>
                                                <Field id="strip-text" label="Short line (optional)">
                                                    <Input id="strip-text" placeholder="For professionals and students" value={st.text ?? ""} onChange={(e) => put({ text: e.target.value })} />
                                                </Field>
                                                <Field id="strip-icon" label="Icon">
                                                    <select id="strip-icon" className={selectClass} value={st.icon} onChange={(e) => put({ icon: e.target.value as SectionIcon })}>
                                                        {Object.entries(CARD_ICONS).map(([k, v]) => (
                                                            <option key={k} value={k}>{v.label}</option>
                                                        ))}
                                                    </select>
                                                </Field>
                                            </div>
                                            <TextList id="strip-tag" items={st.items} onChange={(items) => put({ items })} what="tag" addLabel="Add tag" />
                                        </>
                                    );
                                })()
                            ) : (
                                notUsed("strip", "a strip with tags")
                            )}
                        </Panel>
                    )}

                    {/* Related pages */}
                    {panel === "links" && (
                        <Panel title="Related pages" hint="Links to other pages on this site, at the end of the page. Use the page's address, e.g. /services/drilling." actions={blockActions("links")}>
                            {d.links ? (
                                (() => {
                                    const lk = d.links!;
                                    const put = (v: Partial<typeof lk>) => setBlock("links", { ...lk, ...v });
                                    return (
                                        <>
                                            <Field id="links-title" label="Heading">
                                                <Input id="links-title" placeholder="Also from the Institute" value={lk.title} onChange={(e) => put({ title: e.target.value })} />
                                            </Field>
                                            <div className="space-y-3">
                                                {lk.items.map((l, i, all) => {
                                                    const putLink = (v: typeof l) => put({ items: replaceAt(all, i, v) });
                                                    return (
                                                        <div key={i} className="flex items-start gap-2 rounded-lg border border-[#E6E8EC] p-3">
                                                            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_14rem]">
                                                                <Input aria-label={`Link ${i + 1} title`} placeholder="Title, e.g. Drilling" value={l.title} onChange={(e) => putLink({ ...l, title: e.target.value })} />
                                                                <Input aria-label={`Link ${i + 1} address`} placeholder="/services/drilling" value={l.href} onChange={(e) => putLink({ ...l, href: e.target.value })} />
                                                                <Input aria-label={`Link ${i + 1} text`} placeholder="One line (optional)" className="sm:col-span-2" value={l.text ?? ""} onChange={(e) => putLink({ ...l, text: e.target.value })} />
                                                            </div>
                                                            <RowTools i={i} count={all.length} what="link" onMove={(to) => put({ items: move(all, i, to) })} onRemove={() => put({ items: removeAt(all, i) })} />
                                                        </div>
                                                    );
                                                })}
                                                {lk.items.length < 6 && <AddButton onClick={() => put({ items: [...lk.items, { title: "", text: "", href: "/services/" }] })}>Add link</AddButton>}
                                            </div>
                                        </>
                                    );
                                })()
                            ) : (
                                notUsed("links", "related pages")
                            )}
                        </Panel>
                    )}

                    {/* Who uses it */}
                    {panel === "audience" && (
                        <Panel title="Who uses it" hint="A row of short labels with gold rules, near the end of the page." actions={blockActions("audience")}>
                            {d.audience ? (
                                <>
                                    <Field id="audience-title" label="Heading">
                                        <Input id="audience-title" placeholder="Who uses the data" value={d.audience.title} onChange={(e) => setBlock("audience", { ...d.audience!, title: e.target.value })} />
                                    </Field>
                                    <TextList id="aud" items={d.audience.items} onChange={(items) => setBlock("audience", { ...d.audience!, items })} what="label" addLabel="Add label" />
                                </>
                            ) : (
                                notUsed("audience", "who uses it")
                            )}
                        </Panel>
                    )}

                    {/* Figures */}
                    {panel === "stats" && (
                        <Panel title="Figures" hint="Number cards under the introduction, e.g. 95,000+ m drilled." actions={blockActions("stats")}>
                            {d.stats ? (
                                <div className="space-y-2.5">
                                    {d.stats.map((s, i, all) => (
                                        <div key={i} className="flex items-start gap-2">
                                            <Input className="w-40 flex-none" aria-label={`Figure ${i + 1} number`} placeholder="95,000+ m" value={s.value} onChange={(e) => setBlock("stats", replaceAt(all, i, { ...s, value: e.target.value }))} />
                                            <Input aria-label={`Figure ${i + 1} label`} placeholder="What the number counts" value={s.label} onChange={(e) => setBlock("stats", replaceAt(all, i, { ...s, label: e.target.value }))} />
                                            <RowTools i={i} count={all.length} what="figure" onMove={(to) => setBlock("stats", move(all, i, to))} onRemove={() => setBlock("stats", removeAt(all, i))} />
                                        </div>
                                    ))}
                                    <AddButton onClick={() => setBlock("stats", [...(d.stats ?? []), { value: "", label: "" }])}>Add figure</AddButton>
                                </div>
                            ) : (
                                notUsed("stats", "figures")
                            )}
                        </Panel>
                    )}

                    {/* Tags */}
                    {panel === "chips" && (
                        <Panel title="Tags" hint="Short labels under the introduction, e.g. the samples the laboratory analyses." actions={blockActions("chips")}>
                            {d.chips ? (
                                <>
                                    <Field id="chips-title" label="Heading">
                                        <Input id="chips-title" placeholder="Samples we analyse" value={d.chips.title} onChange={(e) => setBlock("chips", { ...d.chips!, title: e.target.value })} />
                                    </Field>
                                    <TextList id="chip" items={d.chips.items} onChange={(items) => setBlock("chips", { ...d.chips!, items })} what="tag" addLabel="Add tag" />
                                </>
                            ) : (
                                notUsed("chips", "tags")
                            )}
                        </Panel>
                    )}

                    {/* Photos */}
                    {panel === "gallery" && (
                        <Panel
                            title="Photos"
                            hint="Shown in a row that scrolls sideways; visitors can open each one larger. The first three show on a wide screen."
                            actions={blockActions("gallery")}
                        >
                            {d.gallery ? (
                                <>
                                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                        {d.gallery.map((g, i, all) => (
                                            <figure key={`${i}-${g.src}`} className="overflow-hidden rounded-lg border border-[#E6E8EC]">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img src={resolveSiteImage(g.src)} alt="" className="h-40 w-full bg-slate-100 object-cover" />
                                                <figcaption className="space-y-2 p-3">
                                                    <Label htmlFor={`photo-${i}`} className="text-xs">
                                                        Photo {i + 1}: description
                                                    </Label>
                                                    <Input id={`photo-${i}`} placeholder="e.g. Drilling crew working on a rig" value={g.alt} onChange={(e) => setBlock("gallery", replaceAt(all, i, { ...g, alt: e.target.value }))} />
                                                    <div className="flex justify-between">
                                                        <div className="flex gap-0.5">
                                                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" disabled={i === 0} onClick={() => setBlock("gallery", move(all, i, i - 1))} aria-label={`Move photo ${i + 1} earlier`}>
                                                                <ArrowLeft className="h-4 w-4" />
                                                            </Button>
                                                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" disabled={i === all.length - 1} onClick={() => setBlock("gallery", move(all, i, i + 1))} aria-label={`Move photo ${i + 1} later`}>
                                                                <ArrowRight className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            className="text-[#B42318] hover:text-[#B42318]"
                                                            onClick={() => {
                                                                dropUpload(g);
                                                                setBlock("gallery", removeAt(all, i));
                                                            }}
                                                        >
                                                            <Trash2 className="mr-1 h-4 w-4" /> Remove
                                                        </Button>
                                                    </div>
                                                </figcaption>
                                            </figure>
                                        ))}
                                    </div>
                                    {!d.gallery.length && <p className="text-sm text-[#5B6672]">No photos yet. Add some below; the row stays hidden until it has at least one.</p>}
                                    <input ref={galleryInput} type="file" accept="image/*" multiple hidden onChange={(e) => { upload(e.target.files, "gallery"); e.target.value = ""; }} />
                                    <Button type="button" variant="outline" disabled={uploading === "gallery"} onClick={() => galleryInput.current?.click()} className="text-[#7A5418]">
                                        {uploading === "gallery" ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-1 h-4 w-4" />}
                                        {uploading === "gallery" ? "Uploading…" : "Add photos"}
                                    </Button>
                                </>
                            ) : (
                                notUsed("gallery", "photos")
                            )}
                        </Panel>
                    )}

                    {/* Cards */}
                    {panel === "cards" && (
                        <Panel title="Cards" hint="A grid of cards, each with an icon, a title and a sentence." actions={blockActions("cards")}>
                            {d.cards ? (
                                <>
                                    <Field id="cards-title" label="Heading">
                                        <Input id="cards-title" placeholder="Laboratory desks" value={d.cards.title} onChange={(e) => setBlock("cards", { ...d.cards!, title: e.target.value })} />
                                    </Field>
                                    <div className="space-y-3">
                                        {d.cards.items.map((c, i, all) => {
                                            const { Icon } = CARD_ICONS[c.icon];
                                            const put = (v: typeof c) => setBlock("cards", { ...d.cards!, items: replaceAt(all, i, v) });
                                            return (
                                                <div key={i} className="flex items-start gap-3 rounded-lg border border-[#E6E8EC] p-3">
                                                    <span className="mt-1 flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-secondary text-golden-dark">
                                                        <Icon className="h-5 w-5" aria-hidden />
                                                    </span>
                                                    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_10rem]">
                                                        <Input aria-label={`Card ${i + 1} title`} placeholder="Title" value={c.title} onChange={(e) => put({ ...c, title: e.target.value })} />
                                                        <select aria-label={`Card ${i + 1} icon`} className={selectClass} value={c.icon} onChange={(e) => put({ ...c, icon: e.target.value as SectionIcon })}>
                                                            {Object.entries(CARD_ICONS).map(([k, v]) => (
                                                                <option key={k} value={k}>{v.label}</option>
                                                            ))}
                                                        </select>
                                                        <Textarea aria-label={`Card ${i + 1} text`} placeholder="One or two sentences" rows={2} className="sm:col-span-2" value={c.text} onChange={(e) => put({ ...c, text: e.target.value })} />
                                                    </div>
                                                    <RowTools
                                                        i={i}
                                                        count={all.length}
                                                        what="card"
                                                        onMove={(to) => setBlock("cards", { ...d.cards!, items: move(all, i, to) })}
                                                        onRemove={() => setBlock("cards", { ...d.cards!, items: removeAt(all, i) })}
                                                    />
                                                </div>
                                            );
                                        })}
                                        <AddButton onClick={() => setBlock("cards", { ...d.cards!, items: [...d.cards!.items, { title: "", text: "", icon: "flask" }] })}>Add card</AddButton>
                                    </div>
                                </>
                            ) : (
                                notUsed("cards", "cards")
                            )}
                        </Panel>
                    )}

                    {/* Table */}
                    {panel === "table" && (
                        <Panel title="Table" hint="The first column names each row. Leave a cell empty if the value isn't known." actions={blockActions("table")}>
                            {d.table ? (
                                (() => {
                                    const tb = d.table!;
                                    const put = (v: Partial<typeof tb>) => setBlock("table", { ...tb, ...v });
                                    return (
                                        <>
                                            <div className="grid gap-4 md:grid-cols-2">
                                                <Field id="table-title" label="Heading">
                                                    <Input id="table-title" placeholder="Major drilling activities" value={tb.title} onChange={(e) => put({ title: e.target.value })} />
                                                </Field>
                                                <Field id="table-intro" label="Text above the table (optional)">
                                                    <Input id="table-intro" value={tb.intro ?? ""} onChange={(e) => put({ intro: e.target.value })} />
                                                </Field>
                                            </div>
                                            <div className="overflow-x-auto rounded-lg border border-[#E6E8EC]">
                                                <table className="w-full min-w-[560px] text-sm">
                                                    <thead className="bg-[#FAFBFC]">
                                                        <tr>
                                                            {tb.columns.map((col, c) => (
                                                                <th key={c} scope="col" className="p-2 text-left align-bottom">
                                                                    <div className="flex items-center gap-1">
                                                                        <Input aria-label={`Column ${c + 1} name`} placeholder={`Column ${c + 1}`} className="font-semibold" value={col} onChange={(e) => put({ columns: replaceAt(tb.columns, c, e.target.value) })} />
                                                                        {tb.columns.length > 1 && (
                                                                            <Button
                                                                                type="button"
                                                                                variant="ghost"
                                                                                size="icon"
                                                                                className="h-8 w-8 flex-none text-[#B42318] hover:text-[#B42318]"
                                                                                aria-label={`Remove column ${c + 1}`}
                                                                                onClick={() => put({ columns: removeAt(tb.columns, c), rows: tb.rows.map((r) => removeAt(r, c)) })}
                                                                            >
                                                                                <Trash2 className="h-4 w-4" />
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                </th>
                                                            ))}
                                                            <th scope="col" className="w-[7.5rem] p-2">
                                                                <span className="sr-only">Row tools</span>
                                                            </th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-[#EEF0F3]">
                                                        {tb.rows.map((row, r) => (
                                                            <tr key={r}>
                                                                {tb.columns.map((_, c) => (
                                                                    <td key={c} className="p-2">
                                                                        <Input
                                                                            aria-label={`Row ${r + 1}, ${tb.columns[c] || `column ${c + 1}`}`}
                                                                            value={row[c] ?? ""}
                                                                            onChange={(e) => put({ rows: replaceAt(tb.rows, r, replaceAt(row, c, e.target.value)) })}
                                                                        />
                                                                    </td>
                                                                ))}
                                                                <td className="p-2">
                                                                    <RowTools i={r} count={tb.rows.length} what="row" onMove={(to) => put({ rows: move(tb.rows, r, to) })} onRemove={() => put({ rows: removeAt(tb.rows, r) })} />
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                <AddButton onClick={() => put({ rows: [...tb.rows, tb.columns.map(() => "")] })}>Add row</AddButton>
                                                {tb.columns.length < 6 && (
                                                    <AddButton onClick={() => put({ columns: [...tb.columns, ""], rows: tb.rows.map((r) => [...r, ""]) })}>Add column</AddButton>
                                                )}
                                            </div>
                                        </>
                                    );
                                })()
                            ) : (
                                notUsed("table", "a table")
                            )}
                        </Panel>
                    )}

                    {/* Checklist */}
                    {panel === "checklist" && (
                        <Panel title="Checklist" hint="A numbered list in a cream panel, e.g. what a request letter must include." actions={blockActions("checklist")}>
                            {d.checklist ? (
                                <>
                                    <div className="grid gap-4 md:grid-cols-2">
                                        <Field id="check-title" label="Heading">
                                            <Input id="check-title" placeholder="Requesting the service" value={d.checklist.title} onChange={(e) => setBlock("checklist", { ...d.checklist!, title: e.target.value })} />
                                        </Field>
                                        <Field id="check-intro" label="Text above the list (optional)">
                                            <Input id="check-intro" value={d.checklist.intro ?? ""} onChange={(e) => setBlock("checklist", { ...d.checklist!, intro: e.target.value })} />
                                        </Field>
                                    </div>
                                    <TextList id="step" items={d.checklist.items} onChange={(items) => setBlock("checklist", { ...d.checklist!, items })} what="step" addLabel="Add step" />
                                </>
                            ) : (
                                notUsed("checklist", "a checklist")
                            )}
                        </Panel>
                    )}

                    {/* Contact */}
                    {panel === "contact" && (
                        <Panel title="Contact" hint="Only add details the service really uses. A page without them shows no contact box." actions={blockActions("contact")}>
                            {d.contact ? (
                                <>
                                    <Field id="contact-title" label="Heading">
                                        <Input id="contact-title" value={d.contact.title} onChange={(e) => setBlock("contact", { ...d.contact!, title: e.target.value })} />
                                    </Field>
                                    <div className="space-y-3">
                                        {d.contact.items.map((c, i, all) => {
                                            const put = (v: typeof c) => setBlock("contact", { ...d.contact!, items: replaceAt(all, i, v) });
                                            return (
                                                <div key={i} className="flex items-start gap-2 rounded-lg border border-[#E6E8EC] p-3">
                                                    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[9rem_10rem_1fr]">
                                                        <select aria-label={`Line ${i + 1} icon`} className={selectClass} value={c.icon} onChange={(e) => put({ ...c, icon: e.target.value as typeof c.icon })}>
                                                            {Object.entries(CONTACT_ICONS).map(([k, v]) => (
                                                                <option key={k} value={k}>{v.label}</option>
                                                            ))}
                                                        </select>
                                                        <Input aria-label={`Line ${i + 1} label`} placeholder="Label, e.g. Tel." value={c.label} onChange={(e) => put({ ...c, label: e.target.value })} />
                                                        <Input aria-label={`Line ${i + 1} value`} placeholder="Value, e.g. 0913 033 156" value={c.value} onChange={(e) => put({ ...c, value: e.target.value })} />
                                                        <Input
                                                            aria-label={`Line ${i + 1} link`}
                                                            placeholder="Link (optional): tel:+251…, mailto:… or https://…"
                                                            className="sm:col-span-3"
                                                            value={c.href ?? ""}
                                                            onChange={(e) => put({ ...c, href: e.target.value })}
                                                        />
                                                    </div>
                                                    <RowTools
                                                        i={i}
                                                        count={all.length}
                                                        what="line"
                                                        onMove={(to) => setBlock("contact", { ...d.contact!, items: move(all, i, to) })}
                                                        onRemove={() => setBlock("contact", { ...d.contact!, items: removeAt(all, i) })}
                                                    />
                                                </div>
                                            );
                                        })}
                                        <AddButton onClick={() => setBlock("contact", { ...d.contact!, items: [...d.contact!.items, { label: "", value: "", href: "", icon: "phone" }] })}>Add line</AddButton>
                                    </div>
                                </>
                            ) : (
                                notUsed("contact", "contact details")
                            )}
                        </Panel>
                    )}

                    {/* List with image */}
                    {panel === "sideList" && (
                        <Panel title="List with image" hint="A ticked list in a cream panel beside a photo, e.g. who uses the service." actions={blockActions("sideList")}>
                            {d.sideList ? (
                                (() => {
                                    const sl = d.sideList!;
                                    const put = (v: Partial<typeof sl>) => setBlock("sideList", { ...sl, ...v });
                                    return (
                                        <>
                                            <Field id="side-title" label="Heading">
                                                <Input id="side-title" placeholder="Who uses the laboratory" value={sl.title} onChange={(e) => put({ title: e.target.value })} />
                                            </Field>
                                            <TextList id="side" items={sl.items} onChange={(items) => put({ items })} what="line" addLabel="Add line" />
                                            <div className="rounded-lg border border-[#E6E8EC] p-3">
                                                <p className="text-sm font-bold text-[#1F2933]">Image</p>
                                                <div className="mt-2 flex flex-wrap items-start gap-4">
                                                    {sl.image ? (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img src={resolveSiteImage(sl.image.src)} alt="" className="h-32 w-48 rounded-md bg-slate-100 object-cover" />
                                                    ) : (
                                                        <div className="flex h-32 w-48 items-center justify-center rounded-md border border-dashed border-[#D5D9DF] text-xs text-[#5B6672]">No image</div>
                                                    )}
                                                    <div className="min-w-[220px] flex-1 space-y-2">
                                                        {sl.image && (
                                                            <Field id="side-alt" label="Description">
                                                                <Input id="side-alt" value={sl.image.alt} onChange={(e) => put({ image: { ...sl.image!, alt: e.target.value } })} />
                                                            </Field>
                                                        )}
                                                        <input ref={sideInput} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files, "sideList"); e.target.value = ""; }} />
                                                        <div className="flex flex-wrap gap-2">
                                                            <Button type="button" variant="outline" size="sm" disabled={uploading === "sideList"} onClick={() => sideInput.current?.click()} className="text-[#7A5418]">
                                                                {uploading === "sideList" ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-1 h-4 w-4" />}
                                                                {sl.image ? "Replace image" : "Add image"}
                                                            </Button>
                                                            {sl.image && (
                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="text-[#B42318] hover:text-[#B42318]"
                                                                    onClick={() => {
                                                                        dropUpload(sl.image);
                                                                        put({ image: null });
                                                                    }}
                                                                >
                                                                    <Trash2 className="mr-1 h-4 w-4" /> Remove image
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    );
                                })()
                            ) : (
                                notUsed("sideList", "a list with an image")
                            )}
                        </Panel>
                    )}
                </div>

                {showPreview && (
                    <div className="min-w-0 flex-[1.25_1_480px] lg:sticky lg:top-4">
                        <ServicePagePreview slug={slug} draft={draft} part={panel} onHide={() => setShowPreview(false)} />
                    </div>
                )}
            </div>
        </div>
    );
}
