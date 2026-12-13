"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    useCreateSnapshotMutation,
    useGetSnapshotByIdQuery,
    useUpdateSnapshotMutation,
} from "@/redux/api/snapshotApi";
import type { Snapshot, SnapshotSection } from "@/redux/types/snapshot";
import type { AttachmentLike } from "@/utils/fileUrl";
import { ImageUploadField } from "@/components/common/ImageUploadField";
import { EditWithPreview, FieldLabel } from "@/components/common/EditWithPreview";
import { PreviewNotice } from "@/components/common/PreviewListLayout";
import { ScaledPreview } from "@/components/common/ScaledPreview";
import SectorSnapshotView from "@/components/pages/sector/SectorSnapshotView";

type Sector = Snapshot["sector"];

type Draft = {
    title: string;
    description_one: string;
    description_two: string;
    attachment_id?: string;
    attachment?: AttachmentLike;
    attachment_description: string;
    sections: SnapshotSection[];
};

const toDraft = (s?: Snapshot): Draft => ({
    title: s?.title ?? "",
    description_one: s?.description_one ?? "",
    description_two: s?.description_two ?? "",
    attachment_id: s?.attachment_id ?? undefined,
    attachment: s?.attachment ?? undefined,
    attachment_description: s?.attachment_description ?? "",
    sections: s?.sections?.map(({ section_id, title, content }) => ({ section_id, title, content })) ?? [],
});

/**
 * Add or edit a sector snapshot next to a live preview of the sector page.
 * `id` is the snapshot to edit, or "new".
 */
export default function SnapshotEditor({
    id,
    sector,
    onClose,
}: {
    id: string;
    sector: Sector;
    onClose: (savedId?: string) => void;
}) {
    const isNew = id === "new";
    const { data, isLoading, isError } = useGetSnapshotByIdQuery(id, { skip: isNew });

    if (!isNew && isLoading) {
        return (
            <div className="flex items-center justify-center gap-2 py-20 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading snapshot…
            </div>
        );
    }
    if (!isNew && (isError || !data)) {
        return (
            <div className="space-y-3 py-16 text-center">
                <p className="text-sm text-gray-600">This snapshot could not be loaded. It may have been deleted.</p>
                <Button variant="outline" onClick={() => onClose()}>Back to list</Button>
            </div>
        );
    }
    return <SnapshotEditorForm key={id} snapshot={isNew ? undefined : data} sector={sector} onClose={onClose} />;
}

function SnapshotEditorForm({
    snapshot,
    sector,
    onClose,
}: {
    snapshot?: Snapshot;
    sector: Sector;
    onClose: (savedId?: string) => void;
}) {
    const [createSnapshot, { isLoading: isCreating }] = useCreateSnapshotMutation();
    const [updateSnapshot, { isLoading: isUpdating }] = useUpdateSnapshotMutation();

    const [initial] = useState(() => toDraft(snapshot));
    const [draft, setDraft] = useState(initial);
    const [tried, setTried] = useState(false);
    const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
    const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

    const sectorName = sector.charAt(0).toUpperCase() + sector.slice(1);
    const name = draft.title.trim() || (snapshot ? snapshot.title : "New snapshot");

    const setSection = (i: number, field: "title" | "content", value: string) =>
        set("sections", draft.sections.map((s, j) => (j === i ? { ...s, [field]: value } : s)));

    const save = async () => {
        setTried(true);
        if (!draft.title.trim()) return void toast.error("Give the snapshot a title.");
        if (!draft.attachment_id) return void toast.error("Add a photo.");

        const payload = {
            title: draft.title.trim(),
            sector,
            description_one: draft.description_one,
            description_two: draft.description_two,
            attachment_id: draft.attachment_id,
            attachment_description: draft.attachment_description,
            sections: draft.sections,
        };
        try {
            if (snapshot) {
                await updateSnapshot({ id: snapshot.snapshot_id, data: payload }).unwrap();
                toast.success("Snapshot saved");
                onClose(snapshot.snapshot_id);
            } else {
                const created = await createSnapshot(payload).unwrap();
                toast.success("Snapshot added. Publish it from the list when it’s ready.");
                onClose((created as Partial<Snapshot> | undefined)?.snapshot_id);
            }
        } catch {
            toast.error("Could not save the snapshot. Please try again.");
        }
    };

    // What the sector page would show with these changes.
    const previewSnapshot: Snapshot = {
        snapshot_id: snapshot?.snapshot_id ?? "new",
        sector,
        is_published: snapshot?.is_published ?? false,
        title: draft.title,
        description_one: draft.description_one,
        description_two: draft.description_two,
        attachment_id: draft.attachment_id ?? "",
        attachment: draft.attachment?.file_path ? { ...draft.attachment, file_path: draft.attachment.file_path } : undefined,
        attachment_description: draft.attachment_description,
        sections: draft.sections,
    };

    return (
        <EditWithPreview
            heading={`${sectorName} snapshots`}
            title={snapshot ? `Edit ${snapshot.title}` : "New snapshot"}
            itemName={name}
            dirty={dirty}
            saving={isCreating || isUpdating}
            saveLabel={snapshot ? "Save" : "Add snapshot"}
            onSave={save}
            onClose={() => onClose()}
            previewNote={`${sectorName} page · snapshot section`}
            preview={
                <>
                    {!previewSnapshot.is_published && (
                        <PreviewNotice>
                            {snapshot ? "Offline. Visitors don’t see this snapshot until it is published." : "New snapshots start offline. Publish from the list when ready."}
                        </PreviewNotice>
                    )}
                    <ScaledPreview width={1200}>
                        <div className="py-6">
                            <SectorSnapshotView snapshot={previewSnapshot} imageFit={sector === "geothermal" ? "fill" : "natural"} />
                        </div>
                    </ScaledPreview>
                </>
            }
        >
            <div>
                <FieldLabel htmlFor="snap-title" required hint="for the admin list only">Title</FieldLabel>
                <Input
                    id="snap-title"
                    value={draft.title}
                    onChange={(e) => set("title", e.target.value)}
                    placeholder="E.g., Mining sector overview"
                    aria-invalid={tried && !draft.title.trim()}
                    className={tried && !draft.title.trim() ? "border-red-400" : ""}
                />
            </div>

            <div>
                <FieldLabel htmlFor="snap-one" hint="dark text, top left">Opening text</FieldLabel>
                <Textarea id="snap-one" value={draft.description_one} onChange={(e) => set("description_one", e.target.value)} rows={3} />
            </div>

            <div>
                <FieldLabel htmlFor="snap-two" hint="grey text under it">More text</FieldLabel>
                <Textarea id="snap-two" value={draft.description_two} onChange={(e) => set("description_two", e.target.value)} rows={5} />
            </div>

            <div>
                <FieldLabel required hint="middle of the section">Photo</FieldLabel>
                <ImageUploadField
                    id="snapshot-image"
                    label=""
                    value={draft.attachment_id ? [draft.attachment_id] : []}
                    onChange={(_ids, files) => {
                        const f = files?.[0];
                        setDraft((d) => ({ ...d, attachment_id: f?.attachment_id, attachment: f?.file_path ? { file_path: f.file_path } : undefined }));
                    }}
                    category="profile"
                    deferDelete
                    error={tried && !draft.attachment_id ? "Add a photo." : undefined}
                />
            </div>

            <div>
                <FieldLabel htmlFor="snap-caption" hint="under the photo">Photo caption</FieldLabel>
                <Input id="snap-caption" value={draft.attachment_description} onChange={(e) => set("attachment_description", e.target.value)} placeholder="E.g., Mining site in northern Ethiopia" />
            </div>

            <fieldset className="space-y-3">
                <legend className="mb-1.5 text-sm font-semibold text-gray-800">
                    Highlights <span className="font-normal text-gray-500">right-hand column</span>
                </legend>
                {draft.sections.map((section, i) => (
                    <div key={section.section_id ?? `new-${i}`} className="space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
                        <div className="flex items-center gap-2">
                            <Input
                                aria-label={`Highlight ${i + 1} heading`}
                                value={section.title}
                                onChange={(e) => setSection(i, "title", e.target.value)}
                                placeholder="Heading, e.g. Mandate"
                                className="h-9 bg-white text-sm"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 flex-none text-red-600 hover:bg-red-50 hover:text-red-700"
                                aria-label={`Remove highlight ${i + 1}`}
                                onClick={() => set("sections", draft.sections.filter((_, j) => j !== i))}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                        <Textarea
                            aria-label={`Highlight ${i + 1} text`}
                            value={section.content}
                            onChange={(e) => setSection(i, "content", e.target.value)}
                            rows={3}
                            className="bg-white text-sm"
                        />
                    </div>
                ))}
                <button
                    type="button"
                    onClick={() => set("sections", [...draft.sections, { title: "", content: "" }])}
                    className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-[#E2CF8C] text-sm font-bold text-[#6B5108] hover:bg-[#FBF6E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6A0A]"
                >
                    <Plus className="h-4 w-4" aria-hidden /> Add highlight
                </button>
            </fieldset>
        </EditWithPreview>
    );
}
