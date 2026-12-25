"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import "quill/dist/quill.snow.css";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    useCreatePetroleumProcessMutation,
    useGetPetroleumProcessByIdQuery,
    useTogglePublishPetroleumProcessMutation,
    useUpdatePetroleumProcessMutation,
} from "@/redux/api/petroleumProcessApi";
import type { PetroleumProcess, ProcessBlock, ProcessStep } from "@/redux/types/petroleumProcess";
import { usePermissions } from "@/hooks/usePermissions";
import { FieldLabel } from "@/components/common/EditWithPreview";
import { AddRowButton, PartsEditorLayout, type PartNavGroup } from "@/components/common/PartsEditorLayout";
import { DocumentsField, toDocFiles, type DocFile } from "@/features/sectors/mining/DocumentsField";
import { RemovePartButton, SubItem, localId } from "@/features/sectors/mining/editorFields";
import { cleanRichText } from "@/utils/richText";
import {
    PetroleumApplicationProcessView,
    ProcessBlockSection,
    ProcessHeader,
    ProcessStepCard,
} from "./PetroleumApplicationProcess";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

const LIST = "/admin/sectors/petroleum/processes";
const blockToolbar = {
    toolbar: [[{ header: [2, 3, false] }], ["bold", "italic", "underline"], [{ list: "ordered" }, { list: "bullet" }], ["link", "blockquote"], ["clean"]],
};
const stepToolbar = { toolbar: [["bold", "italic", "underline"], [{ list: "ordered" }, { list: "bullet" }], ["link"]] };
const quillCls = "bg-white [&_.ql-container]:min-h-[160px] [&_.ql-container]:rounded-b-lg [&_.ql-toolbar]:rounded-t-lg";

/* ---------------- Draft shape ---------------- */
type Task = { id: string; description: string; docs: DocFile[] };
type Step = { id: string; title: string; description: string; content: string; tasks: Task[] };
type Block = { title: string; description: string; content: string; docs: DocFile[] };
type Draft = { title: string; description: string; publish: boolean; block: Block; steps: Step[] };

const toDraft = (p?: PetroleumProcess): Draft => {
    const block = p?.process_blocks?.[0];
    return {
        title: p?.title ?? "",
        description: p?.description ?? "",
        publish: Boolean(p?.published),
        block: {
            title: block?.title ?? "",
            description: block?.description ?? "",
            content: cleanRichText(block?.content ?? ""),
            docs: toDocFiles(block?.attachments),
        },
        steps: (p?.process_steps ?? []).map((s) => ({
            id: localId(),
            title: s.title ?? "",
            description: s.description ?? "",
            content: cleanRichText(s.content ?? ""),
            tasks: (s.steps ?? [])
                .slice()
                .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                .map((t) => ({
                    id: localId(),
                    description: t.description ?? "",
                    docs: t.attachment_id ? toDocFiles([{ attachment_id: t.attachment_id, attachment: t.attachment }]) : [],
                })),
        })),
    };
};

/* The draft in the shape the public page reads. */
const asAttachment = (f: DocFile) => ({ attachment_id: f.attachment_id, file_name: f.file_name, file_path: f.file_path ?? "" });
const asBlock = (b: Block): ProcessBlock => ({
    title: b.title,
    description: b.description,
    content: b.content,
    attachments: b.docs.map((f) => ({ attachment_id: f.attachment_id, label: f.label || f.file_name, attachment: asAttachment(f) })),
});
const asStep = (s: Step): ProcessStep => ({
    process_step_id: s.id,
    title: s.title,
    description: s.description,
    content: s.content,
    steps: s.tasks.map((t, i) => ({
        step_id: t.id,
        description: t.description,
        attachment_id: t.docs[0]?.attachment_id ?? "",
        attachment: t.docs[0] ? asAttachment(t.docs[0]) : undefined,
        order: i + 1,
    })),
});

/* Same rules as the server, so a problem points at the right part before saving. */
function findProblem(d: Draft): { part: string; message: string } | null {
    if (!d.title.trim()) return { part: "basic", message: "Give the process a title." };
    for (const [i, s] of d.steps.entries()) {
        const at = `s:${s.id}`;
        if (!s.title.trim()) return { part: at, message: `Step ${i + 1} needs a title.` };
        if (s.tasks.some((t) => !t.description.trim())) return { part: at, message: `A task in step ${i + 1} has no text.` };
        if (s.tasks.some((t) => !t.docs.length)) return { part: at, message: `Every task in step ${i + 1} needs its document.` };
    }
    return null;
}

/** Add (no ?id) or edit (?id=…) the petroleum application process, one part at a time. */
export default function PetroleumProcessForm() {
    const router = useRouter();
    const id = useSearchParams().get("id") ?? "new";
    const isNew = id === "new";
    const { data, isLoading, isError } = useGetPetroleumProcessByIdQuery(id, { skip: isNew });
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
                <p className="text-sm text-gray-600">This process could not be loaded. It may have been deleted.</p>
                <Button variant="outline" onClick={onClose}>Back to list</Button>
            </div>
        );
    }
    return <Editor key={id} process={isNew ? undefined : data} onClose={onClose} />;
}

function Editor({ process, onClose }: { process?: PetroleumProcess; onClose: () => void }) {
    const [createProcess, { isLoading: isCreating }] = useCreatePetroleumProcessMutation();
    const [updateProcess, { isLoading: isUpdating }] = useUpdatePetroleumProcessMutation();
    const [togglePublish, { isLoading: isToggling }] = useTogglePublishPetroleumProcessMutation();
    const { check } = usePermissions();
    const canPublish = check({ anyPermissions: ["PETROLEUM_PROCESSES:PUBLISH"] });

    const [initial] = useState(() => toDraft(process));
    const [d, setD] = useState(initial);
    const [part, setPart] = useState("basic");
    const dirty = JSON.stringify(d) !== JSON.stringify(initial);

    const patchBlock = (p: Partial<Block>) => setD((x) => ({ ...x, block: { ...x.block, ...p } }));
    const patchStep = (id: string, p: Partial<Step>) => setD((x) => ({ ...x, steps: x.steps.map((s) => (s.id === id ? { ...s, ...p } : s)) }));
    const patchTask = (stepId: string, taskId: string, p: Partial<Task>) =>
        setD((x) => ({
            ...x,
            steps: x.steps.map((s) => (s.id === stepId ? { ...s, tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, ...p } : t)) } : s)),
        }));
    const moveStep = (id: string, dir: -1 | 1) =>
        setD((x) => {
            const i = x.steps.findIndex((s) => s.id === id);
            const j = i + dir;
            if (j < 0 || j >= x.steps.length) return x;
            const steps = x.steps.slice();
            [steps[i], steps[j]] = [steps[j], steps[i]];
            return { ...x, steps };
        });
    const addStep = () => {
        const s: Step = { id: localId(), title: "", description: "", content: "", tasks: [] };
        setD((x) => ({ ...x, steps: [...x.steps, s] }));
        setPart(`s:${s.id}`);
    };

    const select = (key: string) => {
        if (key === "steps" && d.steps[0]) return setPart(`s:${d.steps[0].id}`);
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
            description: d.description.trim() || null,
            process_blocks: d.block.title.trim()
                ? [
                      {
                          title: d.block.title.trim(),
                          description: d.block.description.trim() || null,
                          content: d.block.content || null,
                          attachments: d.block.docs.map((f) => ({ attachment_id: f.attachment_id, label: (f.label || f.file_name || "Attachment").trim() })),
                      },
                  ]
                : [],
            process_steps: d.steps.map((s) => ({
                title: s.title.trim(),
                description: s.description.trim() || null,
                content: s.content || null,
                steps: s.tasks.map((t, i) => ({ description: t.description.trim(), attachment_id: t.docs[0]?.attachment_id ?? "", order: i + 1 })),
            })),
        };
        try {
            const saved = process
                ? await updateProcess({ id: process.petroleum_process_id, data: payload }).unwrap()
                : await createProcess(payload).unwrap();
            const savedId = process?.petroleum_process_id ?? saved?.petroleum_process_id;
            // Publishing is its own request; it takes the other process off the website.
            if (canPublish && savedId && d.publish !== Boolean(process?.published)) await togglePublish(savedId).unwrap();
            toast.success(process ? "Saved" : "Process added");
            onClose();
        } catch (err) {
            const message = (err as { data?: { message?: string } })?.data?.message;
            toast.error(message || "Could not save. Please try again.");
        }
    };

    const nav: PartNavGroup[] = [
        { key: "basic", label: "Basic information" },
        { key: "block", label: "Information block" },
        {
            key: "steps",
            label: "Steps",
            items: d.steps.map((s, i) => ({ key: `s:${s.id}`, label: s.title || `Step ${i + 1}` })),
            addLabel: "Add step",
            onAdd: addStep,
        },
    ];

    const whole: PetroleumProcess = {
        petroleum_process_id: process?.petroleum_process_id ?? "new",
        title: d.title,
        description: d.description,
        published: d.publish,
        process_blocks: d.block.title.trim() ? [asBlock(d.block)] : [],
        process_steps: d.steps.map(asStep),
    };

    let partTitle = "Basic information";
    let form: React.ReactNode;
    let preview: { node: React.ReactNode; width: number } = {
        node: <ProcessHeader title={d.title || "Process title"} description={d.description} />,
        width: 900,
    };

    const step = part.startsWith("s:") ? d.steps.find((s) => `s:${s.id}` === part) : undefined;

    if (step) {
        const i = d.steps.indexOf(step);
        partTitle = step.title || `Step ${i + 1}`;
        preview = {
            node: (
                <ol className="p-2">
                    <ProcessStepCard step={asStep(step)} index={i} />
                </ol>
            ),
            width: 620,
        };
        form = (
            <>
                <div className="flex items-center justify-between gap-2">
                    <p className="text-sm text-gray-600">Step {i + 1} of {d.steps.length}. Visitors see the steps in this order.</p>
                    <span className="flex gap-1">
                        <Button type="button" variant="outline" size="icon" className="h-9 w-9" aria-label="Move step up" disabled={i === 0} onClick={() => moveStep(step.id, -1)}>
                            <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="outline" size="icon" className="h-9 w-9" aria-label="Move step down" disabled={i === d.steps.length - 1} onClick={() => moveStep(step.id, 1)}>
                            <ArrowDown className="h-4 w-4" />
                        </Button>
                    </span>
                </div>
                <div>
                    <FieldLabel htmlFor="s-title" required>Title</FieldLabel>
                    <Input id="s-title" value={step.title} onChange={(e) => patchStep(step.id, { title: e.target.value })} placeholder="E.g., Submit your application" />
                </div>
                <div>
                    <FieldLabel htmlFor="s-desc">Short description</FieldLabel>
                    <Textarea id="s-desc" value={step.description} onChange={(e) => patchStep(step.id, { description: e.target.value })} rows={3} />
                </div>
                <div>
                    <FieldLabel hint="shown under the step cards">More detail</FieldLabel>
                    <ReactQuill theme="snow" value={step.content} modules={stepToolbar} onChange={(v, _delta, source) => source === "user" && patchStep(step.id, { content: cleanRichText(v) })} className={quillCls} />
                </div>
                <fieldset className="space-y-3">
                    <legend className="mb-1.5 text-sm font-semibold text-gray-800">
                        Tasks <span className="ml-1.5 font-normal text-gray-500">what the applicant does, each with its document</span>
                    </legend>
                    {step.tasks.map((t, ti) => (
                        <SubItem
                            key={t.id}
                            title={t.description || `Task ${ti + 1}`}
                            removeLabel={`Remove task ${ti + 1}`}
                            onRemove={() => patchStep(step.id, { tasks: step.tasks.filter((x) => x.id !== t.id) })}
                        >
                            <div>
                                <FieldLabel htmlFor={`t-${t.id}`} required>Task</FieldLabel>
                                <Input
                                    id={`t-${t.id}`}
                                    value={t.description}
                                    onChange={(e) => patchTask(step.id, t.id, { description: e.target.value })}
                                    placeholder="E.g., Attach a certified copy of your business licence"
                                    className="bg-white"
                                />
                            </div>
                            {/* One document per task: a new upload replaces the old one. */}
                            <DocumentsField label="Document (one file) *" value={t.docs} onChange={(docs) => patchTask(step.id, t.id, { docs: docs.slice(-1) })} />
                        </SubItem>
                    ))}
                    <AddRowButton onClick={() => patchStep(step.id, { tasks: [...step.tasks, { id: localId(), description: "", docs: [] }] })}>Add task</AddRowButton>
                </fieldset>
                <RemovePartButton
                    onClick={() => {
                        setD((x) => ({ ...x, steps: x.steps.filter((s) => s.id !== step.id) }));
                        setPart("steps");
                    }}
                >
                    Remove this step
                </RemovePartButton>
            </>
        );
    } else if (part === "steps") {
        partTitle = "Steps";
        preview = { node: <p className="py-10 text-center text-gray-500">Nothing here yet.</p>, width: 320 };
        form = (
            <div className="space-y-3 text-center">
                <p className="text-sm text-gray-600">There are no steps yet.</p>
                <AddRowButton onClick={addStep}>Add step</AddRowButton>
            </div>
        );
    } else if (part === "block") {
        partTitle = "Information block";
        preview = {
            node: d.block.title.trim() ? (
                <ProcessBlockSection block={asBlock(d.block)} />
            ) : (
                <p className="py-10 text-center text-gray-500">Without a title this block is left off the page.</p>
            ),
            width: 900,
        };
        form = (
            <>
                <p className="text-sm text-gray-600">Optional. Requirements, fees or forms that sit above the steps. Leave the title empty to leave it off the page.</p>
                <div>
                    <FieldLabel htmlFor="b-title">Title</FieldLabel>
                    <Input id="b-title" value={d.block.title} onChange={(e) => patchBlock({ title: e.target.value })} placeholder="E.g., What you need before you apply" />
                </div>
                <div>
                    <FieldLabel htmlFor="b-desc">Short summary</FieldLabel>
                    <Textarea id="b-desc" value={d.block.description} onChange={(e) => patchBlock({ description: e.target.value })} rows={3} />
                </div>
                <div>
                    <FieldLabel>Body</FieldLabel>
                    <ReactQuill theme="snow" value={d.block.content} modules={blockToolbar} onChange={(v, _delta, source) => source === "user" && patchBlock({ content: cleanRichText(v) })} className={quillCls} />
                </div>
                <DocumentsField label="Downloads" value={d.block.docs} onChange={(docs) => patchBlock({ docs })} withLabels />
            </>
        );
    } else {
        form = (
            <>
                <div>
                    <FieldLabel htmlFor="p-title" required>Title</FieldLabel>
                    <Input id="p-title" value={d.title} onChange={(e) => setD((x) => ({ ...x, title: e.target.value }))} placeholder="E.g., Applying for a petroleum exploration licence" />
                </div>
                <div>
                    <FieldLabel htmlFor="p-desc">Introduction</FieldLabel>
                    <Textarea id="p-desc" value={d.description} onChange={(e) => setD((x) => ({ ...x, description: e.target.value }))} rows={4} />
                </div>
                {canPublish && (
                    <label className="flex items-start gap-2 rounded-lg border border-gray-200 p-3 text-sm">
                        <input type="checkbox" checked={d.publish} onChange={(e) => setD((x) => ({ ...x, publish: e.target.checked }))} className="mt-0.5 h-4 w-4 accent-[#9A6B1F]" />
                        <span>
                            <strong>Published</strong>
                            <span className="block text-gray-500">Only one process can be published at a time. Publishing this one takes the other offline.</span>
                        </span>
                    </label>
                )}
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
            wholePreview={{ node: <PetroleumApplicationProcessView process={whole} />, width: 1280 }}
            previewNote="Applying for Petroleum page"
            dirty={dirty}
            saving={isCreating || isUpdating || isToggling}
            saveLabel={process ? "Save" : "Add process"}
            onSave={save}
            onClose={onClose}
        />
    );
}
