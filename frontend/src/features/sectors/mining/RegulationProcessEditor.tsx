"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    useCreateMiningRegulationProcessMutation,
    useGetMiningRegulationProcessByIdQuery,
    useUpdateMiningRegulationProcessMutation,
} from "@/redux/api/miningRegulationProcessApi";
import type {
    Attachment,
    MiningFramework,
    MiningGuideline,
    MiningRegulationProcess,
    MiningService,
} from "@/redux/types/miningRegulationProcess";
import { FieldLabel } from "@/components/common/EditWithPreview";
import { AddRowButton, PartsEditorLayout, type PartNavGroup } from "@/components/common/PartsEditorLayout";
import { ImageUploadField } from "@/components/common/ImageUploadField";
import { LucideIconPicker } from "@/components/common/LucideIconPicker";
import {
    MiningRegulationProcessView,
    RegulationFramework,
    RegulationGuideline,
    RegulationHeader,
    RegulationServiceGroup,
} from "./MiningLegislationAndRegulationProcess";
import { DocumentsField, type DocFile } from "./DocumentsField";
import { documentDisplayName } from "@/utils/documentName";
import { ColorField, RemovePartButton, StringListField, SubItem, localId } from "./editorFields";

/* ---------------- Draft shape ---------------- */
type Framework = {
    id: string;
    title: string;
    description: string;
    objectives: string[];
    attachment_id: string | null;
    attachment?: Attachment;
    overlay_text: string;
    overlay_color: string;
};
type Block = { id: string; type: "card" | "bullet" | "others"; bg_color: string | null; icon: string; stamp: string | null; title: string; description: string };
type Guideline = { id: string; icon: string; title: string; description: string; contents: Block[]; docs: DocFile[] };
type Card = { id: string; title: string; sub_title: string; sub_title_color: string; icon: string; description: string; requirements: string[] };
type Service = { id: string; title: string; description: string; cards: Card[] };
type Draft = { title: string; description: string; publish: boolean; frameworks: Framework[]; guidelines: Guideline[]; services: Service[] };

const toDraft = (p?: MiningRegulationProcess): Draft => ({
    title: p?.title ?? "",
    description: p?.description ?? "",
    publish: Boolean(p?.publish),
    frameworks: (p?.frameworks ?? []).map((f) => ({
        id: f.mining_framework_id || localId(),
        title: f.title ?? "",
        description: f.description ?? "",
        objectives: f.objectives ?? [],
        attachment_id: f.attachment_id,
        attachment: f.attachment,
        overlay_text: f.attachment_overlay_text ?? "",
        overlay_color: f.attachment_overlay_color || "#ffffff",
    })),
    guidelines: (p?.guidelines ?? []).map((g) => ({
        id: g.mining_guideline_id || localId(),
        icon: g.icon ?? "",
        title: g.title ?? "",
        description: g.description ?? "",
        contents: (g.contents ?? []).map((c) => ({
            id: c.mining_guideline_content_id || localId(),
            type: c.type || "others",
            bg_color: c.bg_color,
            icon: c.icon ?? "",
            stamp: c.stamp,
            title: c.title ?? "",
            description: c.description ?? "",
        })),
        docs: (g.attachments ?? []).map((a) => ({
            attachment_id: a.attachment_id,
            file_name: a.attachment?.file_name ?? "Document",
            file_path: a.attachment?.file_path,
            label: a.label ?? "",
        })),
    })),
    services: (p?.services ?? []).map((s) => ({
        id: s.mining_service_id || localId(),
        title: s.title ?? "",
        description: s.description ?? "",
        cards: (s.service_cards ?? []).map((c) => ({
            id: c.mining_service_card_id || localId(),
            title: c.title ?? "",
            sub_title: c.sub_title ?? "",
            sub_title_color: c.sub_title_color || "#f8f521ff",
            icon: c.icon ?? "",
            description: c.description ?? "",
            requirements: c.requirements ?? [],
        })),
    })),
});

/* What the page would show with these changes. */
const asFramework = (f: Framework): MiningFramework => ({
    mining_framework_id: f.id,
    mining_regulation_process_id: "",
    title: f.title,
    description: f.description,
    objectives: f.objectives,
    attachment_id: f.attachment_id,
    attachment: f.attachment,
    attachment_overlay_text: f.overlay_text,
    attachment_overlay_color: f.overlay_color,
    created_at: "",
    updated_at: "",
});
const asGuideline = (g: Guideline): MiningGuideline => ({
    mining_guideline_id: g.id,
    mining_regulation_process_id: "",
    icon: g.icon || null,
    title: g.title,
    description: g.description || null,
    contents: g.contents.map((c) => ({ ...c, icon: c.icon || null, mining_guideline_content_id: c.id, mining_guideline_id: g.id, created_at: "", updated_at: "" })),
    attachments: g.docs.map((d) => ({
        mining_guideline_attachment_id: d.attachment_id,
        mining_guideline_id: g.id,
        attachment_id: d.attachment_id,
        label: d.label || d.file_name,
        attachment: { attachment_id: d.attachment_id, file_name: d.file_name, file_path: d.file_path },
        created_at: "",
    })),
    created_at: "",
    updated_at: "",
});
const asService = (s: Service): MiningService => ({
    mining_service_id: s.id,
    mining_regulation_process_id: "",
    title: s.title,
    description: s.description || null,
    service_cards: s.cards.map((c) => ({
        mining_service_card_id: c.id,
        mining_service_id: s.id,
        title: c.title,
        sub_title: c.sub_title || null,
        sub_title_color: c.sub_title_color,
        icon: c.icon || null,
        description: c.description,
        requirements: c.requirements,
        created_at: "",
        updated_at: "",
    })),
    created_at: "",
    updated_at: "",
});

/* Same rules as the server, so a problem points at the right part before saving. */
function findProblem(d: Draft): { part: string; message: string } | null {
    const short = (v: string, n: number) => v.trim().length < n;
    if (short(d.title, 3)) return { part: "basic", message: "The page title needs at least 3 characters." };
    if (short(d.description, 3)) return { part: "basic", message: "The introduction needs at least 3 characters." };
    for (const f of d.frameworks) {
        if (short(f.title, 3)) return { part: `fw:${f.id}`, message: "A framework title needs at least 3 characters." };
        if (short(f.description, 3)) return { part: `fw:${f.id}`, message: `“${f.title}” needs a description (at least 3 characters).` };
    }
    for (const g of d.guidelines) {
        if (short(g.title, 3)) return { part: `g:${g.id}`, message: "A guideline title needs at least 3 characters." };
        if (g.contents.some((c) => !c.title.trim())) return { part: `g:${g.id}`, message: `Every block in “${g.title}” needs a title.` };
    }
    for (const s of d.services) {
        if (short(s.title, 3)) return { part: `sv:${s.id}`, message: "A service group title needs at least 3 characters." };
        for (const c of s.cards) {
            if (short(c.title, 3)) return { part: `sv:${s.id}`, message: `Every card in “${s.title}” needs a title (at least 3 characters).` };
            if (short(c.description, 3)) return { part: `sv:${s.id}`, message: `“${c.title}” needs a description (at least 3 characters).` };
        }
    }
    return null;
}

/**
 * Add or edit a Licensing and Legislation page, one part at a time, with a
 * preview of the part being edited. `id` is the process to edit, or "new".
 */
export default function RegulationProcessEditor({ id, onClose }: { id: string; onClose: () => void }) {
    const isNew = id === "new";
    const { data, isLoading, isError } = useGetMiningRegulationProcessByIdQuery(id, { skip: isNew });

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

function Editor({ process, onClose }: { process?: MiningRegulationProcess; onClose: () => void }) {
    const [createProcess, { isLoading: isCreating }] = useCreateMiningRegulationProcessMutation();
    const [updateProcess, { isLoading: isUpdating }] = useUpdateMiningRegulationProcessMutation();

    const [initial] = useState(() => toDraft(process));
    const [d, setD] = useState(initial);
    const [part, setPart] = useState("basic");
    const dirty = JSON.stringify(d) !== JSON.stringify(initial);

    /* Update helpers */
    const patchFw = (id: string, p: Partial<Framework>) => setD((x) => ({ ...x, frameworks: x.frameworks.map((f) => (f.id === id ? { ...f, ...p } : f)) }));
    const patchG = (id: string, p: Partial<Guideline>) => setD((x) => ({ ...x, guidelines: x.guidelines.map((g) => (g.id === id ? { ...g, ...p } : g)) }));
    const patchSv = (id: string, p: Partial<Service>) => setD((x) => ({ ...x, services: x.services.map((s) => (s.id === id ? { ...s, ...p } : s)) }));

    const addFramework = () => {
        const f: Framework = { id: localId(), title: "", description: "", objectives: [], attachment_id: null, overlay_text: "Mining Framework", overlay_color: "#ffffff" };
        setD((x) => ({ ...x, frameworks: [...x.frameworks, f] }));
        setPart(`fw:${f.id}`);
    };
    const addGuideline = () => {
        const g: Guideline = { id: localId(), icon: "", title: "", description: "", contents: [], docs: [] };
        setD((x) => ({ ...x, guidelines: [...x.guidelines, g] }));
        setPart(`g:${g.id}`);
    };
    const addService = () => {
        const s: Service = { id: localId(), title: "", description: "", cards: [] };
        setD((x) => ({ ...x, services: [...x.services, s] }));
        setPart(`sv:${s.id}`);
    };

    // Choosing a group shows its first item, if it has one.
    const select = (key: string) => {
        if (key === "frameworks" && d.frameworks[0]) return setPart(`fw:${d.frameworks[0].id}`);
        if (key === "guidelines" && d.guidelines[0]) return setPart(`g:${d.guidelines[0].id}`);
        if (key === "services" && d.services[0]) return setPart(`sv:${d.services[0].id}`);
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
            frameworks: d.frameworks.map((f) => ({
                title: f.title.trim(),
                description: f.description.trim(),
                objectives: f.objectives.filter((o) => o.trim()),
                attachment_id: f.attachment_id,
                attachment_overlay_text: f.overlay_text,
                attachment_overlay_color: f.overlay_color,
            })),
            guidelines: d.guidelines.map((g) => ({
                icon: g.icon || null,
                title: g.title.trim(),
                description: g.description || null,
                contents: g.contents.map((c) => ({ type: c.type, bg_color: c.bg_color, icon: c.icon || null, stamp: c.stamp, title: c.title.trim(), description: c.description || null })),
                attachments: g.docs.map((a) => ({ attachment_id: a.attachment_id, label: a.label?.trim() || documentDisplayName("", a.file_name) })),
            })),
            services: d.services.map((s) => ({
                title: s.title.trim(),
                description: s.description || null,
                service_cards: s.cards.map((c) => ({
                    title: c.title.trim(),
                    sub_title: c.sub_title || null,
                    sub_title_color: c.sub_title_color,
                    icon: c.icon || null,
                    description: c.description,
                    requirements: c.requirements.filter((r) => r.trim()),
                })),
            })),
        };
        try {
            if (process) await updateProcess({ id: process.mining_regulation_process_id, data: payload }).unwrap();
            else await createProcess(payload).unwrap();
            toast.success(process ? "Saved" : "Process added");
            onClose();
        } catch (err) {
            const message = (err as { data?: { message?: string } })?.data?.message;
            toast.error(message || "Could not save. Please try again.");
        }
    };

    /* Navigation */
    const nav: PartNavGroup[] = [
        { key: "basic", label: "Basic information" },
        { key: "frameworks", label: "Frameworks", items: d.frameworks.map((f, i) => ({ key: `fw:${f.id}`, label: f.title || `Framework ${i + 1}` })), addLabel: "Add framework", onAdd: addFramework },
        { key: "guidelines", label: "Guidelines", items: d.guidelines.map((g, i) => ({ key: `g:${g.id}`, label: g.title || `Guideline ${i + 1}` })), addLabel: "Add guideline", onAdd: addGuideline },
        { key: "services", label: "Services", items: d.services.map((s, i) => ({ key: `sv:${s.id}`, label: s.title || `Service group ${i + 1}` })), addLabel: "Add service group", onAdd: addService },
    ];

    const whole: MiningRegulationProcess = {
        mining_regulation_process_id: process?.mining_regulation_process_id ?? "new",
        title: d.title,
        description: d.description,
        publish: d.publish,
        frameworks: d.frameworks.map(asFramework),
        guidelines: d.guidelines.map(asGuideline),
        services: d.services.map(asService),
        created_at: "",
        updated_at: "",
    };

    /* The chosen part: title, form and preview */
    let partTitle = "Basic information";
    let form: React.ReactNode = null;
    let preview: { node: React.ReactNode; width: number } = { node: <RegulationHeader title={d.title || "Page title"} description={d.description} />, width: 640 };

    const [kind, pid] = part.split(":");
    const fw = kind === "fw" ? d.frameworks.find((f) => f.id === pid) : undefined;
    const gl = kind === "g" ? d.guidelines.find((g) => g.id === pid) : undefined;
    const sv = kind === "sv" ? d.services.find((s) => s.id === pid) : undefined;

    if (fw) {
        const i = d.frameworks.indexOf(fw);
        partTitle = fw.title || `Framework ${i + 1}`;
        preview = { node: <RegulationFramework framework={asFramework(fw)} />, width: 640 };
        form = (
            <>
                <div>
                    <FieldLabel htmlFor="fw-title" required>Title</FieldLabel>
                    <Input id="fw-title" value={fw.title} onChange={(e) => patchFw(fw.id, { title: e.target.value })} placeholder="E.g., Mining Operations Legal Framework" />
                </div>
                <div>
                    <FieldLabel htmlFor="fw-desc" required>Description</FieldLabel>
                    <Textarea id="fw-desc" value={fw.description} onChange={(e) => patchFw(fw.id, { description: e.target.value })} rows={5} />
                </div>
                <div>
                    <FieldLabel hint="the large photo at the top">Photo</FieldLabel>
                    <ImageUploadField
                        id={`fw-image-${fw.id}`}
                        label=""
                        value={fw.attachment_id ? [fw.attachment_id] : []}
                        onChange={(_ids, files) => {
                            const f = files?.[0];
                            patchFw(fw.id, { attachment_id: f?.attachment_id ?? null, attachment: f?.file_path ? { attachment_id: f.attachment_id, file_path: f.file_path } : undefined });
                        }}
                        category="profile"
                        deferDelete
                    />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <FieldLabel htmlFor="fw-overlay" hint="top right of the photo">Photo label</FieldLabel>
                        <Input id="fw-overlay" value={fw.overlay_text} onChange={(e) => patchFw(fw.id, { overlay_text: e.target.value })} />
                    </div>
                    <ColorField id="fw-color" label="Label colour" value={fw.overlay_color} fallback="#ffffff" onChange={(v) => patchFw(fw.id, { overlay_color: v })} />
                </div>
                <StringListField label="Objectives" hint="ticked boxes under the text" items={fw.objectives} onChange={(objectives) => patchFw(fw.id, { objectives })} addLabel="Add objective" itemLabel="Objective" />
                <RemovePartButton
                    onClick={() => {
                        setD((x) => ({ ...x, frameworks: x.frameworks.filter((f) => f.id !== fw.id) }));
                        setPart("frameworks");
                    }}
                >
                    Remove this framework
                </RemovePartButton>
            </>
        );
    } else if (gl) {
        const i = d.guidelines.indexOf(gl);
        partTitle = gl.title || `Guideline ${i + 1}`;
        preview = { node: <RegulationGuideline guideline={asGuideline(gl)} />, width: 400 };
        const setBlock = (bid: string, p: Partial<Block>) => patchG(gl.id, { contents: gl.contents.map((c) => (c.id === bid ? { ...c, ...p } : c)) });
        form = (
            <>
                <div>
                    <FieldLabel htmlFor="g-title" required>Title</FieldLabel>
                    <Input id="g-title" value={gl.title} onChange={(e) => patchG(gl.id, { title: e.target.value })} placeholder="E.g., Proclamations" />
                </div>
                <div>
                    <FieldLabel>Icon</FieldLabel>
                    <LucideIconPicker value={gl.icon} onChange={(icon) => patchG(gl.id, { icon })} />
                </div>
                <div>
                    <FieldLabel htmlFor="g-desc">Short description</FieldLabel>
                    <Textarea id="g-desc" value={gl.description} onChange={(e) => patchG(gl.id, { description: e.target.value })} rows={2} />
                </div>
                <fieldset className="space-y-3">
                    <legend className="mb-1.5 text-sm font-semibold text-gray-800">
                        Text blocks <span className="font-normal text-gray-500">optional</span>
                    </legend>
                    {gl.contents.map((c, j) => (
                        <SubItem key={c.id} title={c.title || `Block ${j + 1}`} removeLabel={`Remove block ${j + 1}`} onRemove={() => patchG(gl.id, { contents: gl.contents.filter((x) => x.id !== c.id) })}>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <FieldLabel htmlFor={`b-type-${c.id}`}>Style</FieldLabel>
                                    <select
                                        id={`b-type-${c.id}`}
                                        value={c.type}
                                        onChange={(e) => setBlock(c.id, { type: e.target.value as Block["type"] })}
                                        className="h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                                    >
                                        <option value="others">Plain</option>
                                        <option value="card">Card</option>
                                        <option value="bullet">Bullet</option>
                                    </select>
                                </div>
                                <div>
                                    <FieldLabel>Icon</FieldLabel>
                                    <LucideIconPicker value={c.icon} onChange={(icon) => setBlock(c.id, { icon })} />
                                </div>
                            </div>
                            <div>
                                <FieldLabel htmlFor={`b-title-${c.id}`} required>Title</FieldLabel>
                                <Input id={`b-title-${c.id}`} value={c.title} onChange={(e) => setBlock(c.id, { title: e.target.value })} className="h-9 bg-white text-sm" />
                            </div>
                            <div>
                                <FieldLabel htmlFor={`b-desc-${c.id}`}>Text</FieldLabel>
                                <Textarea id={`b-desc-${c.id}`} value={c.description} onChange={(e) => setBlock(c.id, { description: e.target.value })} rows={2} className="bg-white text-sm" />
                            </div>
                        </SubItem>
                    ))}
                    <AddRowButton
                        onClick={() =>
                            patchG(gl.id, { contents: [...gl.contents, { id: localId(), type: "others", bg_color: null, icon: "", stamp: null, title: "", description: "" }] })
                        }
                    >
                        Add text block
                    </AddRowButton>
                </fieldset>
                <DocumentsField label="Documents" value={gl.docs} onChange={(docs) => patchG(gl.id, { docs })} withLabels />
                <RemovePartButton
                    onClick={() => {
                        setD((x) => ({ ...x, guidelines: x.guidelines.filter((g) => g.id !== gl.id) }));
                        setPart("guidelines");
                    }}
                >
                    Remove this guideline
                </RemovePartButton>
            </>
        );
    } else if (sv) {
        const i = d.services.indexOf(sv);
        partTitle = sv.title || `Service group ${i + 1}`;
        preview = { node: <RegulationServiceGroup service={asService(sv)} />, width: 680 };
        const setCard = (cid: string, p: Partial<Card>) => patchSv(sv.id, { cards: sv.cards.map((c) => (c.id === cid ? { ...c, ...p } : c)) });
        form = (
            <>
                <div>
                    <FieldLabel htmlFor="sv-title" required>Group title</FieldLabel>
                    <Input id="sv-title" value={sv.title} onChange={(e) => patchSv(sv.id, { title: e.target.value })} placeholder="E.g., Licensing services" />
                </div>
                <div>
                    <FieldLabel htmlFor="sv-desc">Description</FieldLabel>
                    <Textarea id="sv-desc" value={sv.description} onChange={(e) => patchSv(sv.id, { description: e.target.value })} rows={2} />
                </div>
                <fieldset className="space-y-3">
                    <legend className="mb-1.5 text-sm font-semibold text-gray-800">Cards</legend>
                    {sv.cards.map((c, j) => (
                        <SubItem key={c.id} title={c.title || `Card ${j + 1}`} removeLabel={`Remove card ${j + 1}`} onRemove={() => patchSv(sv.id, { cards: sv.cards.filter((x) => x.id !== c.id) })}>
                            <div>
                                <FieldLabel htmlFor={`c-title-${c.id}`} required>Title</FieldLabel>
                                <Input id={`c-title-${c.id}`} value={c.title} onChange={(e) => setCard(c.id, { title: e.target.value })} placeholder="E.g., Exploration licence" className="h-9 bg-white text-sm" />
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <FieldLabel htmlFor={`c-sub-${c.id}`} hint="the tag">Tag</FieldLabel>
                                    <Input id={`c-sub-${c.id}`} value={c.sub_title} onChange={(e) => setCard(c.id, { sub_title: e.target.value })} placeholder="E.g., Exploration stage" className="h-9 bg-white text-sm" />
                                </div>
                                <ColorField id={`c-color-${c.id}`} label="Tag colour" value={c.sub_title_color} fallback="#f8f521" onChange={(v) => setCard(c.id, { sub_title_color: v })} />
                            </div>
                            <div>
                                <FieldLabel>Icon</FieldLabel>
                                <LucideIconPicker value={c.icon} onChange={(icon) => setCard(c.id, { icon })} />
                            </div>
                            <div>
                                <FieldLabel htmlFor={`c-desc-${c.id}`} required>Description</FieldLabel>
                                <Textarea id={`c-desc-${c.id}`} value={c.description} onChange={(e) => setCard(c.id, { description: e.target.value })} rows={2} className="bg-white text-sm" />
                            </div>
                            <StringListField label="Key requirements" items={c.requirements} onChange={(requirements) => setCard(c.id, { requirements })} addLabel="Add requirement" itemLabel="Requirement" />
                        </SubItem>
                    ))}
                    <AddRowButton
                        onClick={() =>
                            patchSv(sv.id, { cards: [...sv.cards, { id: localId(), title: "", sub_title: "", sub_title_color: "#f8f521ff", icon: "", description: "", requirements: [] }] })
                        }
                    >
                        Add card
                    </AddRowButton>
                </fieldset>
                <RemovePartButton
                    onClick={() => {
                        setD((x) => ({ ...x, services: x.services.filter((s) => s.id !== sv.id) }));
                        setPart("services");
                    }}
                >
                    Remove this service group
                </RemovePartButton>
            </>
        );
    } else if (part === "frameworks" || part === "guidelines" || part === "services") {
        const what = { frameworks: ["Frameworks", "framework", addFramework], guidelines: ["Guidelines", "guideline", addGuideline], services: ["Services", "service group", addService] } as const;
        const [title, noun, add] = what[part];
        partTitle = title;
        preview = { node: <p className="py-10 text-center text-gray-500">Nothing here yet.</p>, width: 320 };
        form = (
            <div className="space-y-3 text-center">
                <p className="text-sm text-gray-600">There are no {noun}s yet.</p>
                <AddRowButton onClick={add}>Add {noun}</AddRowButton>
            </div>
        );
    } else {
        form = (
            <>
                <div>
                    <FieldLabel htmlFor="p-title" required>Page title</FieldLabel>
                    <Input id="p-title" value={d.title} onChange={(e) => setD((x) => ({ ...x, title: e.target.value }))} placeholder="E.g., Mining Licensing and Legislation" />
                </div>
                <div>
                    <FieldLabel htmlFor="p-desc" required>Introduction</FieldLabel>
                    <Textarea id="p-desc" value={d.description} onChange={(e) => setD((x) => ({ ...x, description: e.target.value }))} rows={4} />
                </div>
                <label className="flex items-start gap-2 rounded-lg border border-gray-200 p-3 text-sm">
                    <input type="checkbox" checked={d.publish} onChange={(e) => setD((x) => ({ ...x, publish: e.target.checked }))} className="mt-0.5 h-4 w-4 accent-[#9A6B1F]" />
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
            heading={process ? "Edit regulation process" : "New regulation process"}
            subtitle={`${d.title || "Untitled"} · ${d.publish ? "Published" : "Draft"}`}
            itemName={d.title || process?.title || "this process"}
            nav={nav}
            current={part}
            onSelect={select}
            partTitle={partTitle}
            form={form}
            partPreview={preview}
            wholePreview={{ node: <MiningRegulationProcessView processData={whole} />, width: 1280 }}
            previewNote="Licensing and Legislation page"
            dirty={dirty}
            saving={isCreating || isUpdating}
            saveLabel={process ? "Save" : "Add process"}
            onSave={save}
            onClose={onClose}
        />
    );
}
