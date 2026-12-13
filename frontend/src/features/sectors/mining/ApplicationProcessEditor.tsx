"use client";

import { useRef, useState } from "react";
import { FileWarning, ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    useCreateMiningApplicationProcessMutation,
    useGetMiningApplicationProcessByIdQuery,
    useUpdateMiningApplicationProcessMutation,
} from "@/redux/api/miningApplicationProcessApi";
import { useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import type { MiningApplicationProcess, MiningApplicationType } from "@/redux/types/miningApplicationProcess";
import { getImageUrl, isImageAttachment } from "@/utils/fileUrl";
import { FieldLabel } from "@/components/common/EditWithPreview";
import { AddRowButton, PartsEditorLayout, type PartNavGroup } from "@/components/common/PartsEditorLayout";
import { LucideIconPicker } from "@/components/common/LucideIconPicker";
import { ApplicationTypeCard, HeroSlider, MiningApplicationPortalView, PortalIntro } from "./MiningApplicationPortal";
import { ColorField, RemovePartButton, StringListField, localId } from "./editorFields";

/* ---------------- Draft shape ---------------- */
type Slide = { id: string; attachment_id: string; file_name: string; file_path?: string; overlay_text: string; overlay_icon: string };
type AppType = { id: string; title: string; icon: string; action_label: string; action_url: string; color: string; requirements: string[]; steps: string[] };
type Draft = { title: string; description: string; publish: boolean; objectives: string[]; slides: Slide[]; types: AppType[] };

type SavedAttachment = { attachment_id: string; overlay_text?: string; overlay_icon?: string; attachment?: { file_name?: string; file_path?: string } };

const toDraft = (p?: MiningApplicationProcess): Draft => ({
    title: p?.title ?? "",
    description: p?.description ?? "",
    publish: Boolean(p?.publish),
    objectives: p?.objectives ?? [],
    slides: ((p?.attachments ?? []) as SavedAttachment[]).map((a) => ({
        id: localId(),
        attachment_id: a.attachment_id,
        file_name: a.attachment?.file_name ?? "Image",
        file_path: a.attachment?.file_path,
        overlay_text: a.overlay_text ?? "",
        overlay_icon: a.overlay_icon ?? "",
    })),
    types: (p?.application_types ?? []).map((t) => ({
        id: localId(),
        title: t.title ?? "",
        icon: t.icon ?? "",
        action_label: t.action_label ?? "",
        action_url: t.action_url ?? "",
        color: t.color ?? "",
        requirements: t.requirements ?? [],
        steps: t.steps ?? [],
    })),
});

const asType = (t: AppType): MiningApplicationType => ({
    title: t.title,
    icon: t.icon || "FileText",
    action_label: t.action_label,
    action_url: t.action_url,
    color: t.color || null,
    requirements: t.requirements.filter((r) => r.trim()),
    steps: t.steps.filter((s) => s.trim()),
});
const asSlides = (slides: Slide[]) =>
    slides.map((s) => ({ attachment_id: s.attachment_id, overlay_text: s.overlay_text, overlay_icon: s.overlay_icon, attachment: { file_path: s.file_path } }));

const isUrl = (v: string) => {
    try {
        new URL(v);
        return true;
    } catch {
        return false;
    }
};

/* Same rules as the server, so a problem points at the right part before saving. */
function findProblem(d: Draft): { part: string; message: string } | null {
    if (d.title.trim().length < 3) return { part: "basic", message: "The page title needs at least 3 characters." };
    for (const s of d.slides) {
        if (!s.overlay_text.trim()) return { part: "slides", message: "Every slide needs a caption." };
        if (!s.overlay_icon.trim()) return { part: "slides", message: "Every slide needs an icon." };
    }
    for (const t of d.types) {
        const at = `t:${t.id}`;
        if (!t.title.trim()) return { part: at, message: "Every application type needs a title." };
        if (!t.action_label.trim()) return { part: at, message: `“${t.title}” needs a button label.` };
        if (!isUrl(t.action_url.trim())) return { part: at, message: `“${t.title}” needs a full link, starting with https://` };
    }
    return null;
}

/**
 * Add or edit the Application Portal page, one part at a time, with a preview of
 * the part being edited. `id` is the process to edit, or "new".
 */
export default function ApplicationProcessEditor({ id, onClose }: { id: string; onClose: () => void }) {
    const isNew = id === "new";
    const { data, isLoading, isError } = useGetMiningApplicationProcessByIdQuery(id, { skip: isNew });

    if (!isNew && isLoading) {
        return (
            <div className="flex items-center justify-center gap-2 py-20 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
        );
    }
    if (!isNew && (isError || !data)) {
        return (
            <div className="space-y-3 py-16 text-center">
                <p className="text-sm text-gray-600">This process could not be loaded. It may have been deleted.</p>
                <Button variant="outline" onClick={onClose}>Back to list</Button>
            </div>
        );
    }
    return <Editor key={id} process={isNew ? undefined : data} onClose={onClose} />;
}

function Editor({ process, onClose }: { process?: MiningApplicationProcess; onClose: () => void }) {
    const [createProcess, { isLoading: isCreating }] = useCreateMiningApplicationProcessMutation();
    const [updateProcess, { isLoading: isUpdating }] = useUpdateMiningApplicationProcessMutation();
    const [uploadAttachments, { isLoading: isUploading }] = useUploadAttachmentsMutation();
    const fileInput = useRef<HTMLInputElement>(null);

    const [initial] = useState(() => toDraft(process));
    const [d, setD] = useState(initial);
    const [part, setPart] = useState("basic");
    const dirty = JSON.stringify(d) !== JSON.stringify(initial);

    const patchType = (id: string, p: Partial<AppType>) => setD((x) => ({ ...x, types: x.types.map((t) => (t.id === id ? { ...t, ...p } : t)) }));
    const patchSlide = (id: string, p: Partial<Slide>) => setD((x) => ({ ...x, slides: x.slides.map((s) => (s.id === id ? { ...s, ...p } : s)) }));

    const addType = () => {
        const t: AppType = { id: localId(), title: "", icon: "FileText", action_label: "Start Application", action_url: "", color: "", requirements: [], steps: [] };
        setD((x) => ({ ...x, types: [...x.types, t] }));
        setPart(`t:${t.id}`);
    };

    const uploadSlides = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
        try {
            const result = await uploadAttachments({ files: Array.from(files) }).unwrap();
            const added: Slide[] = (result.attachments ?? []).map((a) => ({
                id: localId(),
                attachment_id: a.attachment_id,
                file_name: a.file_name,
                file_path: a.file_path,
                overlay_text: "",
                overlay_icon: "Image",
            }));
            setD((x) => ({ ...x, slides: [...x.slides, ...added] }));
        } catch {
            toast.error("Could not upload the images");
        }
    };

    const select = (key: string) => {
        if (key === "types" && d.types[0]) return setPart(`t:${d.types[0].id}`);
        setPart(key);
    };

    const save = async () => {
        const problem = findProblem(d);
        if (problem) {
            setPart(problem.part);
            return void toast.error(problem.message);
        }
        const payload = {
            title: d.title.trim(),
            description: d.description.trim(),
            publish: d.publish,
            objectives: d.objectives.filter((o) => o.trim()),
            application_types: d.types.map((t) => ({ ...asType(t), title: t.title.trim(), action_label: t.action_label.trim(), action_url: t.action_url.trim(), color: t.color.trim() || undefined })),
            attachments: d.slides.map((s) => ({ attachment_id: s.attachment_id, overlay_text: s.overlay_text.trim(), overlay_icon: s.overlay_icon.trim() })),
        };
        try {
            if (process) await updateProcess({ id: process.mining_application_process_id, data: payload }).unwrap();
            else await createProcess(payload).unwrap();
            toast.success(process ? "Saved" : "Process added");
            onClose();
        } catch (err) {
            const message = (err as { data?: { message?: string } })?.data?.message;
            toast.error(message || "Could not save. Please try again.");
        }
    };

    const nav: PartNavGroup[] = [
        { key: "basic", label: "Basic information" },
        { key: "slides", label: `Slides (${d.slides.length})` },
        { key: "types", label: "Application types", items: d.types.map((t, i) => ({ key: `t:${t.id}`, label: t.title || `Type ${i + 1}` })), addLabel: "Add application type", onAdd: addType },
    ];

    const whole = {
        ...(process ?? { mining_application_process_id: "new", created_at: "", updated_at: "" }),
        title: d.title,
        description: d.description,
        publish: d.publish,
        objectives: d.objectives.filter((o) => o.trim()),
        attachments: asSlides(d.slides),
        application_types: d.types.map(asType),
    } as MiningApplicationProcess;

    let partTitle = "Basic information";
    let form: React.ReactNode;
    let preview: { node: React.ReactNode; width: number } = {
        node: <PortalIntro process={{ title: d.title || "Page title", description: d.description, objectives: whole.objectives }} />,
        width: 600,
    };

    const type = part.startsWith("t:") ? d.types.find((t) => `t:${t.id}` === part) : undefined;

    if (type) {
        const i = d.types.indexOf(type);
        partTitle = type.title || `Type ${i + 1}`;
        preview = { node: <ApplicationTypeCard type={asType(type)} />, width: 390 };
        const urlProblem = type.action_url.trim() !== "" && !isUrl(type.action_url.trim());
        form = (
            <>
                <div>
                    <FieldLabel htmlFor="t-title" required>Title</FieldLabel>
                    <Input id="t-title" value={type.title} onChange={(e) => patchType(type.id, { title: e.target.value })} placeholder="E.g., Large scale mining" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <FieldLabel>Icon</FieldLabel>
                        <LucideIconPicker value={type.icon} onChange={(icon) => patchType(type.id, { icon })} />
                    </div>
                    <ColorField id="t-color" label="Top stripe colour" value={type.color} fallback="#094C81" onChange={(color) => patchType(type.id, { color })} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <FieldLabel htmlFor="t-label" required>Button label</FieldLabel>
                        <Input id="t-label" value={type.action_label} onChange={(e) => patchType(type.id, { action_label: e.target.value })} />
                    </div>
                    <div>
                        <FieldLabel htmlFor="t-url" required>Button link</FieldLabel>
                        <Input
                            id="t-url"
                            type="url"
                            value={type.action_url}
                            onChange={(e) => patchType(type.id, { action_url: e.target.value })}
                            placeholder="https://"
                            aria-invalid={urlProblem}
                            aria-describedby={urlProblem ? "t-url-err" : undefined}
                            className={urlProblem ? "border-red-400" : ""}
                        />
                        {urlProblem && <p id="t-url-err" className="mt-1 text-sm text-red-600">Use a full link, starting with https://</p>}
                    </div>
                </div>
                <StringListField label="Key requirements" hint="the first 3 show on the card" items={type.requirements} onChange={(requirements) => patchType(type.id, { requirements })} addLabel="Add requirement" itemLabel="Requirement" />
                <StringListField label="Steps" items={type.steps} onChange={(steps) => patchType(type.id, { steps })} addLabel="Add step" itemLabel="Step" numbered />
                <RemovePartButton
                    onClick={() => {
                        setD((x) => ({ ...x, types: x.types.filter((t) => t.id !== type.id) }));
                        setPart("types");
                    }}
                >
                    Remove this application type
                </RemovePartButton>
            </>
        );
    } else if (part === "types") {
        partTitle = "Application types";
        preview = { node: <p className="py-10 text-center text-gray-500">Nothing here yet.</p>, width: 320 };
        form = (
            <div className="space-y-3 text-center">
                <p className="text-sm text-gray-600">There are no application types yet.</p>
                <AddRowButton onClick={addType}>Add application type</AddRowButton>
            </div>
        );
    } else if (part === "slides") {
        partTitle = "Slides";
        preview = {
            node: d.slides.length ? <HeroSlider attachments={asSlides(d.slides)} /> : <p className="py-10 text-center text-gray-500">No slides yet.</p>,
            width: 600,
        };
        form = (
            <>
                <p className="text-sm text-gray-600">Photos that slide at the top right of the page, each with a caption and an icon.</p>
                <ul className="space-y-3">
                    {d.slides.map((s, i) => (
                        <li key={s.id} className="flex gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
                            <div className="h-16 w-20 flex-none overflow-hidden rounded-md bg-gray-200">
                                {s.file_path && !isImageAttachment({ file_path: s.file_path }) ? (
                                    <FileWarning className="m-auto mt-5 h-6 w-6 text-red-600" aria-hidden />
                                ) : s.file_path ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={getImageUrl({ file_path: s.file_path }, "thumb")} alt="" className="h-full w-full object-cover" />
                                ) : (
                                    <ImageIcon className="m-auto mt-5 h-6 w-6 text-gray-400" aria-hidden />
                                )}
                            </div>
                            <div className="min-w-0 flex-1 space-y-2">
                                {s.file_path && !isImageAttachment({ file_path: s.file_path }) && (
                                    <p className="rounded-md bg-red-50 px-2 py-1.5 text-sm text-red-800 [overflow-wrap:anywhere]">
                                        “{s.file_name}” is not a photo, so this slide shows a broken image. Remove it and add a photo.
                                    </p>
                                )}
                                <div>
                                    <FieldLabel htmlFor={`s-text-${s.id}`} required>Caption</FieldLabel>
                                    <Input id={`s-text-${s.id}`} value={s.overlay_text} onChange={(e) => patchSlide(s.id, { overlay_text: e.target.value })} className="h-9 bg-white text-sm" />
                                </div>
                                <div>
                                    <FieldLabel required>Icon</FieldLabel>
                                    <LucideIconPicker value={s.overlay_icon} onChange={(overlay_icon) => patchSlide(s.id, { overlay_icon })} />
                                </div>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 flex-none text-red-600 hover:bg-red-50 hover:text-red-700"
                                aria-label={`Remove slide ${i + 1}`}
                                onClick={() => setD((x) => ({ ...x, slides: x.slides.filter((y) => y.id !== s.id) }))}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </li>
                    ))}
                </ul>
                <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    disabled={isUploading}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#E2CF8C] text-sm font-bold text-[#6B5108] hover:bg-[#FBF6E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6A0A] disabled:opacity-60"
                >
                    {isUploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
                    {isUploading ? "Uploading…" : "Add photos"}
                </button>
                <input
                    ref={fileInput}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                        uploadSlides(e.target.files);
                        e.target.value = "";
                    }}
                />
            </>
        );
    } else {
        form = (
            <>
                <div>
                    <FieldLabel htmlFor="p-title" required>Page title</FieldLabel>
                    <Input id="p-title" value={d.title} onChange={(e) => setD((x) => ({ ...x, title: e.target.value }))} placeholder="E.g., Mining Application Portal" />
                </div>
                <div>
                    <FieldLabel htmlFor="p-desc">Introduction</FieldLabel>
                    <Textarea id="p-desc" value={d.description} onChange={(e) => setD((x) => ({ ...x, description: e.target.value }))} rows={4} />
                </div>
                <StringListField label="Objectives" hint="ticked boxes under the text" items={d.objectives} onChange={(objectives) => setD((x) => ({ ...x, objectives }))} addLabel="Add objective" itemLabel="Objective" />
                <label className="flex items-start gap-2 rounded-lg border border-gray-200 p-3 text-sm">
                    <input type="checkbox" checked={d.publish} onChange={(e) => setD((x) => ({ ...x, publish: e.target.checked }))} className="mt-0.5 h-4 w-4 accent-[#8C6A0A]" />
                    <span>
                        <strong>Published</strong>
                        <span className="block text-gray-500">Only one process can be published at a time. Publishing this one takes the other offline.</span>
                    </span>
                </label>
            </>
        );
    }

    return (
        <PartsEditorLayout
            heading={process ? "Edit application process" : "New application process"}
            subtitle={`${d.title || "Untitled"} · ${d.publish ? "Published" : "Draft"}`}
            itemName={d.title || process?.title || "this process"}
            nav={nav}
            current={part}
            onSelect={select}
            partTitle={partTitle}
            form={form}
            partPreview={preview}
            // The public page is at least one screen tall; in the preview that is just empty space.
            wholePreview={{ node: <div className="[&_.min-h-screen]:min-h-0"><MiningApplicationPortalView process={whole} /></div>, width: 1280 }}
            previewNote="Application Portal page"
            dirty={dirty}
            saving={isCreating || isUpdating}
            saveLabel={process ? "Save" : "Add process"}
            onSave={save}
            onClose={onClose}
        />
    );
}
