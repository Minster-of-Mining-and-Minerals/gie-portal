"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { FileWarning, ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import "quill/dist/quill.snow.css";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    useCreatePetroleumObjectiveMutation,
    useGetPetroleumObjectiveByIdQuery,
    useGetPetroleumObjectivesQuery,
    useUpdatePetroleumObjectiveMutation,
} from "@/redux/api/petroleumObjectiveApi";
import { useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import type { PetroleumObjective } from "@/redux/types/petroleumObjective";
import { getImageUrl, isImageAttachment } from "@/utils/fileUrl";
import { cleanRichText } from "@/utils/richText";
import { FieldLabel } from "@/components/common/EditWithPreview";
import { PartsEditorLayout, type PartNavGroup } from "@/components/common/PartsEditorLayout";
import { StringListField, localId } from "@/features/sectors/mining/editorFields";
import { PetroleumObjectivesView } from "@/components/pages/sector/PetroleumObjectivePage";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

const LIST = "/admin/sectors/petroleum/objectives";
const toolbar = {
    toolbar: [[{ header: [2, 3, false] }], ["bold", "italic", "underline"], [{ list: "ordered" }, { list: "bullet" }], ["link", "blockquote"], ["clean"]],
};

/* ---------------- Draft shape ---------------- */
type Image = { id: string; attachment_id: string; file_name: string; file_path?: string; label: string };
type Draft = { title: string; summary: string; type: "headline" | "others"; content: string; points: string[]; images: Image[] };

type SavedAttachment = { attachment_id: string; label?: string; attachment?: { file_name?: string; file_path?: string } };

const toDraft = (o?: PetroleumObjective): Draft => ({
    title: o?.title ?? "",
    // Older objectives stored the title as their summary; treat that as "no summary yet".
    summary: o?.description && o.description.trim() !== o.title?.trim() ? o.description : "",
    type: o?.type ?? "others",
    content: cleanRichText(o?.content ?? ""),
    points: o?.objectives ?? [],
    images: ((o?.attachments ?? []) as SavedAttachment[]).map((a) => ({
        id: localId(),
        attachment_id: a.attachment_id,
        file_name: a.attachment?.file_name ?? "Image",
        file_path: a.attachment?.file_path,
        label: a.label ?? "",
    })),
});

/** Add (no ?id) or edit (?id=…) a petroleum objective, one part at a time. */
export default function PetroleumObjectiveForm() {
    const router = useRouter();
    const id = useSearchParams().get("id") ?? "new";
    const isNew = id === "new";
    const { data, isLoading, isError } = useGetPetroleumObjectiveByIdQuery(id, { skip: isNew });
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
                <p className="text-sm text-gray-600">This objective could not be loaded. It may have been deleted.</p>
                <Button variant="outline" onClick={onClose}>Back to list</Button>
            </div>
        );
    }
    return <Editor key={id} objective={isNew ? undefined : data} onClose={onClose} />;
}

function Editor({ objective, onClose }: { objective?: PetroleumObjective; onClose: () => void }) {
    const { data: all = [] } = useGetPetroleumObjectivesQuery();
    const [createObjective, { isLoading: isCreating }] = useCreatePetroleumObjectiveMutation();
    const [updateObjective, { isLoading: isUpdating }] = useUpdatePetroleumObjectiveMutation();
    const [uploadAttachments, { isLoading: isUploading }] = useUploadAttachmentsMutation();
    const fileInput = useRef<HTMLInputElement>(null);

    const [initial] = useState(() => toDraft(objective));
    const [d, setD] = useState(initial);
    const [part, setPart] = useState("basic");
    const dirty = JSON.stringify(d) !== JSON.stringify(initial);

    const draftId = objective?.petroleum_objective_id ?? "new-objective";
    const otherHeadline = all.find((o) => o.type === "headline" && o.petroleum_objective_id !== draftId);

    const uploadImages = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
        try {
            const result = await uploadAttachments({ files: Array.from(files) }).unwrap();
            const added: Image[] = (result.attachments ?? []).map((a) => ({
                id: localId(),
                attachment_id: a.attachment_id,
                file_name: a.file_name,
                file_path: a.file_path,
                label: a.file_name,
            }));
            setD((x) => ({ ...x, images: [...x.images, ...added] }));
        } catch {
            toast.error("Could not upload the images");
        }
    };

    const save = async () => {
        if (d.title.trim().length < 5) {
            setPart("basic");
            return void toast.error("The title needs at least 5 characters.");
        }
        if (d.type === "headline" && otherHeadline) {
            setPart("basic");
            return void toast.error(`“${otherHeadline.title}” is already the headline. Change the headline from the list.`);
        }
        const payload = {
            title: d.title.trim(),
            type: d.type,
            description: d.summary.trim() || d.title.trim(),
            content: d.content,
            objectives: d.points.filter((p) => p.trim()).map((p) => p.trim()),
            attachments: d.images.map((img) => ({ attachment_id: img.attachment_id, label: (img.label || img.file_name || "Image").slice(0, 100) })),
        };
        try {
            if (objective) await updateObjective({ id: objective.petroleum_objective_id, data: payload }).unwrap();
            else await createObjective(payload).unwrap();
            toast.success(objective ? "Saved" : "Objective added");
            onClose();
        } catch (err) {
            const message = (err as { data?: { message?: string } })?.data?.message;
            toast.error(message || "Could not save. Please try again.");
        }
    };

    const nav: PartNavGroup[] = [
        { key: "basic", label: "Basic information" },
        { key: "content", label: "Content" },
        { key: "images", label: `Images (${d.images.length})` },
    ];

    // This objective as the page shows it, and the whole page with it in place.
    const asObjective: PetroleumObjective = {
        petroleum_objective_id: draftId,
        type: d.type,
        title: d.title || "Objective title",
        description: d.summary.trim() || d.title,
        content: d.content,
        objectives: d.points.filter((p) => p.trim()),
        attachments: d.images.map((img) => ({
            petroleum_attachment_id: img.id,
            attachment_id: img.attachment_id,
            label: img.label,
            attachment: { attachment_id: img.attachment_id, file_name: img.file_name, file_path: img.file_path },
        })),
        created_at: objective?.created_at ?? "",
        updated_at: objective?.updated_at ?? "",
    };
    const page = (all.some((o) => o.petroleum_objective_id === draftId)
        ? all.map((o) => (o.petroleum_objective_id === draftId ? asObjective : o))
        : [...all, asObjective]
    ).map((o) => (d.type === "headline" && o.petroleum_objective_id !== draftId && o.type === "headline" ? { ...o, type: "others" as const } : o));

    let partTitle = "Basic information";
    let form: React.ReactNode;

    if (part === "content") {
        partTitle = "Content";
        form = (
            <>
                <div>
                    <FieldLabel>Text</FieldLabel>
                    <ReactQuill
                        theme="snow"
                        value={d.content}
                        modules={toolbar}
                        onChange={(v, _delta, source) => source === "user" && setD((x) => ({ ...x, content: cleanRichText(v) }))}
                        className="bg-white [&_.ql-container]:min-h-[240px] [&_.ql-container]:rounded-b-lg [&_.ql-toolbar]:rounded-t-lg"
                    />
                </div>
                <StringListField label="Key points" hint="a list under the text" items={d.points} onChange={(points) => setD((x) => ({ ...x, points }))} addLabel="Add key point" itemLabel="Key point" />
            </>
        );
    } else if (part === "images") {
        partTitle = "Images";
        form = (
            <>
                <p className="text-sm text-gray-600">Photos shown beside the text. With more than one, visitors can slide through them.</p>
                <ul className="space-y-3">
                    {d.images.map((img, i) => {
                        const notPhoto = !!img.file_path && !isImageAttachment({ file_path: img.file_path });
                        return (
                            <li key={img.id} className="flex gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
                                <div className="h-16 w-20 flex-none overflow-hidden rounded-md bg-gray-200">
                                    {notPhoto ? (
                                        <FileWarning className="m-auto mt-5 h-6 w-6 text-red-600" aria-hidden />
                                    ) : img.file_path ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={getImageUrl({ file_path: img.file_path }, "thumb")} alt="" className="h-full w-full object-cover" />
                                    ) : (
                                        <ImageIcon className="m-auto mt-5 h-6 w-6 text-gray-400" aria-hidden />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                    <p className="truncate text-sm font-semibold text-gray-800" title={img.file_name}>{img.file_name}</p>
                                    {notPhoto && (
                                        <p className="rounded-md bg-red-50 px-2 py-1.5 text-sm text-red-800">
                                            This is not a photo, so the page leaves it out. Remove it and add a photo.
                                        </p>
                                    )}
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-9 w-9 flex-none text-red-600 hover:bg-red-50 hover:text-red-700"
                                    aria-label={`Remove image ${i + 1}`}
                                    onClick={() => setD((x) => ({ ...x, images: x.images.filter((y) => y.id !== img.id) }))}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </li>
                        );
                    })}
                </ul>
                <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    disabled={isUploading}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#E8CC96] text-sm font-bold text-[#7A5418] hover:bg-[#FAF3E3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F] disabled:opacity-60"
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
                        uploadImages(e.target.files);
                        e.target.value = "";
                    }}
                />
            </>
        );
    } else {
        form = (
            <>
                <div>
                    <FieldLabel htmlFor="o-title" required>Title</FieldLabel>
                    <Input id="o-title" value={d.title} onChange={(e) => setD((x) => ({ ...x, title: e.target.value }))} placeholder="E.g., Attract responsible investment in exploration" />
                </div>
                <div>
                    <FieldLabel htmlFor="o-summary" hint="if empty, the title is repeated">Summary</FieldLabel>
                    <Textarea id="o-summary" value={d.summary} onChange={(e) => setD((x) => ({ ...x, summary: e.target.value }))} rows={3} />
                </div>
                <fieldset>
                    <legend className="mb-1.5 text-sm font-semibold text-gray-800">Place on the page</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                        {([
                            ["others", "Regular objective", "Listed with the other objectives."],
                            ["headline", "Headline", otherHeadline ? `“${otherHeadline.title}” is the headline. Change it from the list.` : "Leads the page, above the others."],
                        ] as const).map(([value, label, body]) => {
                            const disabled = value === "headline" && !!otherHeadline;
                            return (
                                <label
                                    key={value}
                                    className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${d.type === value ? "border-[#9A6B1F] bg-[#FAF3E3]" : "border-gray-200"}`}
                                >
                                    <input
                                        type="radio"
                                        name="o-type"
                                        checked={d.type === value}
                                        disabled={disabled}
                                        onChange={() => setD((x) => ({ ...x, type: value }))}
                                        className="mt-0.5 h-4 w-4 accent-[#9A6B1F]"
                                    />
                                    <span>
                                        <strong>{label}</strong>
                                        <span className="block text-gray-500">{body}</span>
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                </fieldset>
                <p className="text-sm text-gray-500">Objectives go on the public petroleum page as soon as they are saved.</p>
            </>
        );
    }

    return (
        <PartsEditorLayout
            heading={objective ? "Edit objective" : "New objective"}
            subtitle={`${d.title || "Untitled"} · ${d.type === "headline" ? "Headline" : "Published"}`}
            itemName={d.title || objective?.title || "this objective"}
            nav={nav}
            current={part}
            onSelect={setPart}
            partTitle={partTitle}
            form={form}
            partPreview={{ node: <PetroleumObjectivesView objectives={[asObjective]} />, width: 1280 }}
            wholePreview={{ node: <PetroleumObjectivesView objectives={page} highlightId={draftId} />, width: 1280 }}
            previewNote="Opportunities in Petroleum page"
            dirty={dirty}
            saving={isCreating || isUpdating}
            saveLabel={objective ? "Save" : "Add objective"}
            onSave={save}
            onClose={onClose}
        />
    );
}
