"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    useCreateResourceMutation,
    useGetResourceByIdQuery,
    useUpdateResourceMutation,
} from "@/redux/api/resourceApi";
import type { Resource } from "@/redux/types/resource";
import { EditWithPreview, FieldLabel } from "@/components/common/EditWithPreview";
import { ScaledPreview } from "@/components/common/ScaledPreview";
import { ResourceCategoryCard, toResourceCategories } from "@/components/pages/sector/ResourceCategoryCard";
import { DocumentsField, toDocFiles, type DocFile } from "./DocumentsField";

type Draft = { title: string; description: string; docs: DocFile[] };

const toDraft = (r?: Resource): Draft => ({
    title: r?.title ?? "",
    description: typeof r?.description === "string" ? r.description : "",
    docs: toDocFiles(r?.attachments),
});

/**
 * Add or edit a folder of a Resources Library next to a live preview.
 * `id` is the folder to edit, or "new".
 */
export default function ResourceEditor({
    id,
    sector,
    libraryName,
    onClose,
}: {
    id: string;
    /** The value the server stores: mining, geology (geothermal page) or petroleum. */
    sector: Resource["sector"];
    /** "Mining", "Geology" or "Petroleum". */
    libraryName: string;
    onClose: (savedId?: string) => void;
}) {
    const isNew = id === "new";
    const { data, isLoading, isError } = useGetResourceByIdQuery(id, { skip: isNew });

    if (!isNew && isLoading) {
        return (
            <div className="flex items-center justify-center gap-2 py-20 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading folder…
            </div>
        );
    }
    if (!isNew && (isError || !data)) {
        return (
            <div className="space-y-3 py-16 text-center">
                <p className="text-sm text-gray-600">This folder could not be loaded. It may have been deleted.</p>
                <Button variant="outline" onClick={() => onClose()}>Back to list</Button>
            </div>
        );
    }
    return <ResourceEditorForm key={id} resource={isNew ? undefined : data} sector={sector} libraryName={libraryName} onClose={onClose} />;
}

function ResourceEditorForm({
    resource,
    sector,
    libraryName,
    onClose,
}: {
    resource?: Resource;
    sector: Resource["sector"];
    libraryName: string;
    onClose: (savedId?: string) => void;
}) {
    const [createResource, { isLoading: isCreating }] = useCreateResourceMutation();
    const [updateResource, { isLoading: isUpdating }] = useUpdateResourceMutation();

    const [initial] = useState(() => toDraft(resource));
    const [draft, setDraft] = useState(initial);
    const [tried, setTried] = useState(false);
    const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

    const titleProblem = !draft.title.trim() ? "Give the folder a name." : draft.title.trim().length < 5 ? "Use at least 5 characters." : "";
    const descProblem = !draft.description.trim() ? "Add a short description." : "";
    const unnamed = draft.docs.filter((d) => !d.label?.trim()).length;

    const save = async () => {
        setTried(true);
        const problem = titleProblem || descProblem || (unnamed ? `Name every file (${unnamed} without a name).` : "");
        if (problem) return void toast.error(problem);

        const data = {
            title: draft.title.trim(),
            description: draft.description.trim(),
            sector,
            attachments: draft.docs.map((d) => ({ attachment_id: d.attachment_id, label: d.label!.trim() })),
        };
        try {
            if (resource) {
                await updateResource({ id: resource.resource_id, data }).unwrap();
                toast.success("Folder saved");
                onClose(resource.resource_id);
            } else {
                const created = await createResource(data).unwrap();
                toast.success("Folder added");
                onClose(created?.resource_id);
            }
        } catch (err) {
            const message = (err as { data?: { message?: string } })?.data?.message;
            toast.error(message || "Could not save the folder. Please try again.");
        }
    };

    // What the library would show with these changes.
    const previewResource: Resource = {
        resource_id: resource?.resource_id ?? "new",
        sector,
        title: draft.title || "Folder name",
        description: draft.description,
        attachments: draft.docs.map((d) => ({
            resource_attachment_id: d.attachment_id,
            resource_id: resource?.resource_id ?? "new",
            attachment_id: d.attachment_id,
            label: d.label ?? "",
            attachment: { attachment_id: d.attachment_id, file_name: d.file_name, file_path: d.file_path ?? "", file_type: "", file_size: 0 },
        })),
    };
    const name = draft.title.trim() || resource?.title || "New folder";

    return (
        <EditWithPreview
            heading={`${libraryName} resources`}
            title={resource ? `Edit ${resource.title}` : "New folder"}
            itemName={name}
            dirty={dirty}
            saving={isCreating || isUpdating}
            saveLabel={resource ? "Save" : "Add folder"}
            onSave={save}
            onClose={() => onClose()}
            previewNote={`${libraryName} Resources Library · folder`}
            preview={
                <ScaledPreview width={620}>
                    <ResourceCategoryCard category={toResourceCategories([previewResource])[0]} onDownload={() => {}} />
                </ScaledPreview>
            }
        >
            <div>
                <FieldLabel htmlFor="res-title" required>Folder name</FieldLabel>
                <Input
                    id="res-title"
                    value={draft.title}
                    onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                    placeholder={`E.g., ${libraryName} licensing documents`}
                    aria-invalid={tried && !!titleProblem}
                    aria-describedby={tried && titleProblem ? "res-title-err" : undefined}
                    className={tried && titleProblem ? "border-red-400" : ""}
                />
                {tried && titleProblem && <p id="res-title-err" className="mt-1 text-sm text-red-600">{titleProblem}</p>}
            </div>

            <div>
                <FieldLabel htmlFor="res-desc" required hint="under the folder name">Description</FieldLabel>
                <Textarea
                    id="res-desc"
                    value={draft.description}
                    onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                    rows={4}
                    aria-invalid={tried && !!descProblem}
                    aria-describedby={tried && descProblem ? "res-desc-err" : undefined}
                    className={tried && descProblem ? "border-red-400" : ""}
                />
                {tried && descProblem && <p id="res-desc-err" className="mt-1 text-sm text-red-600">{descProblem}</p>}
            </div>

            <DocumentsField label="Files" value={draft.docs} onChange={(docs) => setDraft((d) => ({ ...d, docs }))} withLabels />
        </EditWithPreview>
    );
}
