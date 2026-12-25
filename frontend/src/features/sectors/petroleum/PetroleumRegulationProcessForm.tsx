"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    useCreatePetroleumRegulationProcessMutation,
    useGetPetroleumRegulationProcessByIdQuery,
    useTogglePublishPetroleumRegulationProcessMutation,
    useUpdatePetroleumRegulationProcessMutation,
} from "@/redux/api/petroleumRegulationProcessApi";
import type { PetroleumRegulationProcess } from "@/redux/types/petroleumRegulationProcess";
import { usePermissions } from "@/hooks/usePermissions";
import { FieldLabel } from "@/components/common/EditWithPreview";
import { AddRowButton, PartsEditorLayout, type PartNavGroup } from "@/components/common/PartsEditorLayout";
import { DocumentsField, toDocFiles, type DocFile } from "@/features/sectors/mining/DocumentsField";
import { RemovePartButton, StringListField, SubItem, localId } from "@/features/sectors/mining/editorFields";
import { regulationProfileName } from "./components/profileName";
import {
    ImportantDocuments,
    MainDirective,
    PetroleumLegislationView,
    RegulationSection,
    SubDirective,
    type LegislationViewData,
} from "./PetroleumLegislationAndRegulationProcess";

const LIST = "/admin/sectors/petroleum/regulation-processes";

/* ---------------- Draft shape ---------------- */
type Pair = { id: string; title: string; description: string };
type Regulation = {
    id: string;
    title: string;
    description: string;
    /** Not edited here; kept so saving does not drop it. */
    content: unknown[];
    objectives: Pair[];
    steps: Pair[];
    bullets: string[];
};
type Directive = { id: string; title: string; description: string; type: "main" | "sub"; action_label: string; action: string };
type Draft = { publish: boolean; regulations: Regulation[]; directives: Directive[]; docs: DocFile[] };

type SavedPair = { title?: string; description?: string; order?: number };

const emptyRegulation = (): Regulation => ({ id: localId(), title: "", description: "", content: [], objectives: [], steps: [], bullets: [] });

const toDraft = (p?: PetroleumRegulationProcess): Draft => ({
    publish: Boolean(p?.published),
    regulations: p
        ? (p.regulations ?? [])
              .slice()
              .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
              .map((r) => ({
                  id: localId(),
                  title: r.title ?? "",
                  description: r.description ?? "",
                  content: Array.isArray(r.content) ? r.content : [],
                  objectives: ((r.objectives ?? []) as SavedPair[]).map((o) => ({ id: localId(), title: o.title ?? "", description: o.description ?? "" })),
                  steps: ((r.steps ?? []) as SavedPair[])
                      .slice()
                      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                      .map((s) => ({ id: localId(), title: s.title ?? "", description: s.description ?? "" })),
                  bullets: ((r.bullet_points ?? []) as (string | { text?: string })[]).map((b) => (typeof b === "string" ? b : b.text ?? "")),
              }))
        : [emptyRegulation()],
    directives: (p?.directives ?? [])
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((d) => ({
            id: localId(),
            title: d.title ?? "",
            description: d.description ?? "",
            type: d.type === "main" ? "main" : "sub",
            action_label: d.action_label ?? "",
            action: d.action ?? "",
        })),
    docs: toDocFiles(p?.attachments),
});

/* The draft in the shape the public page reads. */
const asRegulation = (r: Regulation, i: number) => ({
    petroleum_regulation_id: r.id,
    title: r.title,
    description: r.description,
    order: i + 1,
    objectives: r.objectives.map((o) => ({ title: o.title, description: o.description })),
    bullet_points: r.bullets.filter((b) => b.trim()).map((text) => ({ text })),
    steps: r.steps.map((s, idx) => ({ order: idx + 1, title: s.title, description: s.description })),
});
const asDirective = (d: Directive, i: number) => ({ ...d, petroleum_directive_id: d.id, order: i + 1 });
const asDocs = (docs: DocFile[]) =>
    docs.map((f) => ({
        petroleum_regulation_attachment_id: f.attachment_id,
        label: f.label || f.file_name,
        attachment: { file_name: f.file_name, file_path: f.file_path },
    }));

/* Same rules as the server, so a problem points at the right part before saving. */
function findProblem(d: Draft): { part: string; message: string } | null {
    if (d.regulations.length === 0 && d.directives.length === 0) return { part: "regulations", message: "Add at least one regulation or directive." };
    for (const [i, r] of d.regulations.entries()) {
        if (!r.title.trim()) return { part: `r:${r.id}`, message: `Regulation ${i + 1} needs a title.` };
        if (!r.description.trim()) return { part: `r:${r.id}`, message: `“${r.title}” needs a description.` };
    }
    for (const [i, x] of d.directives.entries()) {
        if (!x.title.trim()) return { part: `d:${x.id}`, message: `Directive ${i + 1} needs a title.` };
        if (!x.description.trim()) return { part: `d:${x.id}`, message: `“${x.title}” needs a description.` };
    }
    return null;
}

/** Add (no ?id) or edit (?id=…) a legislation & regulation profile, one part at a time. */
export default function PetroleumRegulationProcessForm() {
    const router = useRouter();
    const id = useSearchParams().get("id") ?? "new";
    const isNew = id === "new";
    const { data, isLoading, isError } = useGetPetroleumRegulationProcessByIdQuery(id, { skip: isNew });
    const onClose = () => router.push(LIST);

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
                <p className="text-sm text-gray-600">This profile could not be loaded. It may have been deleted.</p>
                <Button variant="outline" onClick={onClose}>Back to list</Button>
            </div>
        );
    }
    return <Editor key={id} profile={isNew ? undefined : data} onClose={onClose} />;
}

/** Two short fields (title and text) for an objective or a workflow step. */
function PairList({
    label,
    hint,
    items,
    onChange,
    itemLabel,
    addLabel,
}: {
    label: string;
    hint: string;
    items: Pair[];
    onChange: (items: Pair[]) => void;
    itemLabel: string;
    addLabel: string;
}) {
    const patch = (id: string, p: Partial<Pair>) => onChange(items.map((x) => (x.id === id ? { ...x, ...p } : x)));
    return (
        <fieldset className="space-y-3">
            <legend className="mb-1.5 text-sm font-semibold text-gray-800">
                {label} <span className="ml-1.5 font-normal text-gray-500">{hint}</span>
            </legend>
            {items.map((item, i) => (
                <SubItem key={item.id} title={item.title || `${itemLabel} ${i + 1}`} removeLabel={`Remove ${itemLabel.toLowerCase()} ${i + 1}`} onRemove={() => onChange(items.filter((x) => x.id !== item.id))}>
                    <Input aria-label={`${itemLabel} ${i + 1} title`} value={item.title} onChange={(e) => patch(item.id, { title: e.target.value })} placeholder="Title" className="bg-white" />
                    <Textarea aria-label={`${itemLabel} ${i + 1} text`} value={item.description} onChange={(e) => patch(item.id, { description: e.target.value })} rows={2} placeholder="Text" className="bg-white" />
                </SubItem>
            ))}
            <AddRowButton onClick={() => onChange([...items, { id: localId(), title: "", description: "" }])}>{addLabel}</AddRowButton>
        </fieldset>
    );
}

function Editor({ profile, onClose }: { profile?: PetroleumRegulationProcess; onClose: () => void }) {
    const [createProfile, { isLoading: isCreating }] = useCreatePetroleumRegulationProcessMutation();
    const [updateProfile, { isLoading: isUpdating }] = useUpdatePetroleumRegulationProcessMutation();
    const [togglePublish, { isLoading: isToggling }] = useTogglePublishPetroleumRegulationProcessMutation();
    const { check } = usePermissions();
    const canPublish = check({ anyPermissions: ["PETROLEUM_REGULATION_PROCESSES:UPDATE"] });

    const [initial] = useState(() => toDraft(profile));
    const [d, setD] = useState(initial);
    const [part, setPart] = useState(() => (initial.regulations[0] ? `r:${initial.regulations[0].id}` : "basic"));
    const dirty = JSON.stringify(d) !== JSON.stringify(initial);
    const name = regulationProfileName({ regulations: d.regulations as never, directives: d.directives as never });

    const patchReg = (id: string, p: Partial<Regulation>) => setD((x) => ({ ...x, regulations: x.regulations.map((r) => (r.id === id ? { ...r, ...p } : r)) }));
    const patchDir = (id: string, p: Partial<Directive>) => setD((x) => ({ ...x, directives: x.directives.map((r) => (r.id === id ? { ...r, ...p } : r)) }));
    const moveReg = (id: string, dir: -1 | 1) =>
        setD((x) => {
            const i = x.regulations.findIndex((r) => r.id === id);
            const j = i + dir;
            if (j < 0 || j >= x.regulations.length) return x;
            const regulations = x.regulations.slice();
            [regulations[i], regulations[j]] = [regulations[j], regulations[i]];
            return { ...x, regulations };
        });
    const addRegulation = () => {
        const r = emptyRegulation();
        setD((x) => ({ ...x, regulations: [...x.regulations, r] }));
        setPart(`r:${r.id}`);
    };
    const addDirective = () => {
        const dir: Directive = { id: localId(), title: "", description: "", type: "sub", action_label: "", action: "" };
        setD((x) => ({ ...x, directives: [...x.directives, dir] }));
        setPart(`d:${dir.id}`);
    };

    const select = (key: string) => {
        if (key === "regulations" && d.regulations[0]) return setPart(`r:${d.regulations[0].id}`);
        if (key === "directives" && d.directives[0]) return setPart(`d:${d.directives[0].id}`);
        setPart(key);
    };

    const save = async () => {
        const problem = findProblem(d);
        if (problem) {
            setPart(problem.part);
            return void toast.error(problem.message);
        }
        const payload = {
            regulations: d.regulations.map((r, i) => ({
                title: r.title.trim(),
                description: r.description.trim(),
                order: i + 1,
                content: r.content,
                objectives: r.objectives.map((o) => ({ title: o.title.trim(), description: o.description.trim() })),
                bullet_points: r.bullets.filter((b) => b.trim()).map((text) => ({ text: text.trim() })),
                steps: r.steps.map((s, idx) => ({ order: idx + 1, title: s.title.trim(), description: s.description.trim() })),
            })),
            directives: d.directives.map((x, i) => ({
                title: x.title.trim(),
                description: x.description.trim(),
                order: i + 1,
                type: x.type,
                action_label: x.action_label.trim(),
                action: x.action.trim(),
            })),
            attachments: d.docs.map((f) => ({ attachment_id: f.attachment_id, label: (f.label || f.file_name).trim() })),
        };
        try {
            const saved = profile
                ? await updateProfile({ id: profile.petroleum_regulation_process_id, data: payload }).unwrap()
                : await createProfile(payload).unwrap();
            const savedId = profile?.petroleum_regulation_process_id ?? saved?.petroleum_regulation_process_id;
            // Publishing is its own request; it takes the other profile off the website.
            if (canPublish && savedId && d.publish !== Boolean(profile?.published)) await togglePublish(savedId).unwrap();
            toast.success(profile ? "Saved" : "Profile added");
            onClose();
        } catch (err) {
            const message = (err as { data?: { message?: string } })?.data?.message;
            toast.error(message || "Could not save. Please try again.");
        }
    };

    const nav: PartNavGroup[] = [
        { key: "basic", label: "Basic information" },
        {
            key: "regulations",
            label: "Regulations",
            items: d.regulations.map((r, i) => ({ key: `r:${r.id}`, label: r.title || `Regulation ${i + 1}` })),
            addLabel: "Add regulation",
            onAdd: addRegulation,
        },
        {
            key: "directives",
            label: "Directives",
            items: d.directives.map((x, i) => ({ key: `d:${x.id}`, label: x.title || `Directive ${i + 1}` })),
            addLabel: "Add directive",
            onAdd: addDirective,
        },
        { key: "downloads", label: `Downloads (${d.docs.length})` },
    ];

    const whole: LegislationViewData = {
        regulations: d.regulations.map(asRegulation),
        directives: d.directives.map(asDirective),
        attachments: asDocs(d.docs),
    };

    let partTitle = "Basic information";
    let form: React.ReactNode;
    let preview: { node: React.ReactNode; width: number } = {
        node: <PetroleumLegislationView profile={whole} />,
        width: 1280,
    };

    const reg = part.startsWith("r:") ? d.regulations.find((r) => `r:${r.id}` === part) : undefined;
    const dir = part.startsWith("d:") ? d.directives.find((x) => `d:${x.id}` === part) : undefined;

    if (reg) {
        const i = d.regulations.indexOf(reg);
        partTitle = reg.title || `Regulation ${i + 1}`;
        preview = { node: <RegulationSection regulation={asRegulation(reg, i)} first={i === 0} />, width: 850 };
        form = (
            <>
                <div className="flex items-center justify-between gap-2">
                    <p className="text-sm text-gray-600">Regulation {i + 1} of {d.regulations.length}. The first one has the large heading.</p>
                    <span className="flex gap-1">
                        <Button type="button" variant="outline" size="icon" className="h-9 w-9" aria-label="Move regulation up" disabled={i === 0} onClick={() => moveReg(reg.id, -1)}>
                            <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="outline" size="icon" className="h-9 w-9" aria-label="Move regulation down" disabled={i === d.regulations.length - 1} onClick={() => moveReg(reg.id, 1)}>
                            <ArrowDown className="h-4 w-4" />
                        </Button>
                    </span>
                </div>
                <div>
                    <FieldLabel htmlFor="r-title" required>Title</FieldLabel>
                    <Input id="r-title" value={reg.title} onChange={(e) => patchReg(reg.id, { title: e.target.value })} placeholder="E.g., Petroleum Operations Proclamation" />
                </div>
                <div>
                    <FieldLabel htmlFor="r-desc" required hint="a blank line starts a new paragraph">Description</FieldLabel>
                    <Textarea id="r-desc" value={reg.description} onChange={(e) => patchReg(reg.id, { description: e.target.value })} rows={4} />
                </div>
                <PairList label="Objectives" hint="cards: what the regulation sets out to do" items={reg.objectives} onChange={(objectives) => patchReg(reg.id, { objectives })} itemLabel="Objective" addLabel="Add objective" />
                <StringListField label="Key points" hint="a bulleted list" items={reg.bullets} onChange={(bullets) => patchReg(reg.id, { bullets })} addLabel="Add key point" itemLabel="Key point" />
                <PairList label="Workflow steps" hint="numbered, in this order" items={reg.steps} onChange={(steps) => patchReg(reg.id, { steps })} itemLabel="Step" addLabel="Add step" />
                <RemovePartButton
                    onClick={() => {
                        setD((x) => ({ ...x, regulations: x.regulations.filter((r) => r.id !== reg.id) }));
                        setPart("regulations");
                    }}
                >
                    Remove this regulation
                </RemovePartButton>
            </>
        );
    } else if (dir) {
        const i = d.directives.indexOf(dir);
        partTitle = dir.title || `Directive ${i + 1}`;
        preview =
            dir.type === "main"
                ? { node: <MainDirective directive={asDirective(dir, i)} />, width: 850 }
                : { node: <SubDirective directive={asDirective(dir, i)} />, width: 400 };
        form = (
            <>
                <div>
                    <FieldLabel htmlFor="d-title" required>Title</FieldLabel>
                    <Input id="d-title" value={dir.title} onChange={(e) => patchDir(dir.id, { title: e.target.value })} />
                </div>
                <div>
                    <FieldLabel htmlFor="d-desc" required>Description</FieldLabel>
                    <Textarea id="d-desc" value={dir.description} onChange={(e) => patchDir(dir.id, { description: e.target.value })} rows={3} />
                </div>
                <fieldset>
                    <legend className="mb-1.5 text-sm font-semibold text-gray-800">Where it shows</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                        {([
                            ["main", "Main", "A dark card under the regulations."],
                            ["sub", "Supporting", "A card in the sidebar, with a link button."],
                        ] as const).map(([value, label, body]) => (
                            <label key={value} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm ${dir.type === value ? "border-[#9A6B1F] bg-[#FAF3E3]" : "border-gray-200"}`}>
                                <input type="radio" name="d-type" checked={dir.type === value} onChange={() => patchDir(dir.id, { type: value })} className="mt-0.5 h-4 w-4 accent-[#9A6B1F]" />
                                <span>
                                    <strong>{label}</strong>
                                    <span className="block text-gray-500">{body}</span>
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
                {dir.type === "sub" && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <FieldLabel htmlFor="d-al">Button label</FieldLabel>
                            <Input id="d-al" value={dir.action_label} onChange={(e) => patchDir(dir.id, { action_label: e.target.value })} placeholder="E.g., Read the directive" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="d-a">Button link</FieldLabel>
                            <Input id="d-a" value={dir.action} onChange={(e) => patchDir(dir.id, { action: e.target.value })} placeholder="https://" />
                        </div>
                    </div>
                )}
                <RemovePartButton
                    onClick={() => {
                        setD((x) => ({ ...x, directives: x.directives.filter((y) => y.id !== dir.id) }));
                        setPart("directives");
                    }}
                >
                    Remove this directive
                </RemovePartButton>
            </>
        );
    } else if (part === "regulations" || part === "directives") {
        const isReg = part === "regulations";
        partTitle = isReg ? "Regulations" : "Directives";
        preview = { node: <p className="py-10 text-center text-gray-500">Nothing here yet.</p>, width: 320 };
        form = (
            <div className="space-y-3 text-center">
                <p className="text-sm text-gray-600">{isReg ? "There are no regulations yet." : "There are no directives yet. They are optional."}</p>
                <AddRowButton onClick={isReg ? addRegulation : addDirective}>{isReg ? "Add regulation" : "Add directive"}</AddRowButton>
            </div>
        );
    } else if (part === "downloads") {
        partTitle = "Downloads";
        preview = {
            node: d.docs.length ? <ImportantDocuments attachments={asDocs(d.docs)} /> : <p className="py-10 text-center text-gray-500">No downloads yet.</p>,
            width: 400,
        };
        form = (
            <>
                <p className="text-sm text-gray-600">Laws, guidelines and forms, in the “Important Documents” box. Visitors see the name you give each one.</p>
                <DocumentsField label="Documents" value={d.docs} onChange={(docs) => setD((x) => ({ ...x, docs }))} withLabels />
            </>
        );
    } else {
        form = (
            <>
                <p className="text-sm text-gray-600">
                    This profile is listed as <strong>{name}</strong>, after its first regulation. Edit the regulations, directives and downloads from the list on the left.
                </p>
                {canPublish && (
                    <label className="flex items-start gap-2 rounded-lg border border-gray-200 p-3 text-sm">
                        <input type="checkbox" checked={d.publish} onChange={(e) => setD((x) => ({ ...x, publish: e.target.checked }))} className="mt-0.5 h-4 w-4 accent-[#9A6B1F]" />
                        <span>
                            <strong>Published</strong>
                            <span className="block text-gray-500">Only one profile can be published at a time. Publishing this one takes the other offline.</span>
                        </span>
                    </label>
                )}
            </>
        );
    }

    return (
        <PartsEditorLayout
            heading={profile ? "Edit legislation & regulation" : "New legislation & regulation profile"}
            subtitle={`${name} · ${d.publish ? "Published" : "Draft"}`}
            itemName={name}
            nav={nav}
            current={part}
            onSelect={select}
            partTitle={partTitle}
            form={form}
            partPreview={preview}
            wholePreview={{ node: <PetroleumLegislationView profile={whole} />, width: 1280 }}
            previewNote="Legislation and Regulation page"
            dirty={dirty}
            saving={isCreating || isUpdating || isToggling}
            saveLabel={profile ? "Save" : "Add profile"}
            onSave={save}
            onClose={onClose}
        />
    );
}
