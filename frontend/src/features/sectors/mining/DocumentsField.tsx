"use client";

import { useLayoutEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Eye, FileIcon, GripVertical, Loader2, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import { getFileUrl } from "@/utils/fileUrl";
import { documentDisplayName, isGenericLabel } from "@/utils/documentName";

export type DocFile = {
    attachment_id: string;
    file_name: string;
    file_path?: string;
    /** Shown as the file's name on the public page. */
    label?: string;
};

/** "Teams-Page-Guide.pdf" → "Teams Page Guide": the name a new upload starts with. */
const nameFromFile = (fileName: string) => fileName.replace(/\.[^.]+$/, "").replace(/_+/g, " ").trim();

/**
 * The stored file name, readable: without the "<upload time>-<random>_" the server
 * added to older uploads, and with the "_" left where letters were stripped turned into spaces.
 * "1796634244917-187836294_270______________.pdf" → "270.pdf".
 */
const shortFileName = (fileName: string) => {
    const name = fileName.replace(/^\d{10,}-\d+_/, "");
    const dot = name.lastIndexOf(".");
    const base = (dot > 0 ? name.slice(0, dot) : name).replace(/_+/g, " ").trim();
    return (base || "file") + (dot > 0 ? name.slice(dot) : "");
};

const fileKind = (fileName: string) => {
    const ext = (fileName.split(".").pop() ?? "").toLowerCase();
    if (ext === "pdf") return { label: "PDF", className: "bg-red-50 text-red-700" };
    if (ext === "doc" || ext === "docx") return { label: "DOC", className: "bg-blue-50 text-blue-700" };
    if (ext === "xls" || ext === "xlsx" || ext === "csv") return { label: "XLS", className: "bg-green-50 text-green-700" };
    if (ext === "ppt" || ext === "pptx") return { label: "PPT", className: "bg-orange-50 text-orange-700" };
    return { label: ext.slice(0, 4).toUpperCase() || "FILE", className: "bg-gray-100 text-gray-600" };
};

const moveItem = <T,>(list: T[], from: number, to: number) => {
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
};

const ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv";

/** A one-line text box that grows downwards, so a long title is never cut off. */
function NameBox({
    value,
    onChange,
    label,
    missing,
    inputRef,
}: {
    value: string;
    onChange: (value: string) => void;
    label: string;
    missing: boolean;
    inputRef: (el: HTMLTextAreaElement | null) => void;
}) {
    const ref = useRef<HTMLTextAreaElement | null>(null);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.style.height = "auto";
        // scrollHeight leaves out the border, which the box's height includes.
        el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    }, [value, missing]);
    return (
        <textarea
            ref={(el) => {
                ref.current = el;
                inputRef(el);
            }}
            rows={1}
            aria-label={label}
            value={value}
            placeholder="Type the document’s title"
            // A title is one line: Enter does nothing and pasted line breaks become spaces.
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            onChange={(e) => onChange(e.target.value.replace(/\s*\n\s*/g, " "))}
            className={`block w-full resize-none overflow-hidden rounded-lg bg-white px-2.5 py-1.5 text-sm leading-relaxed text-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F] ${
                missing ? "border-2 border-amber-400" : "border border-gray-300"
            }`}
        />
    );
}

/**
 * Downloadable documents for an item, as cards in the order readers see them.
 * New files upload straight away, but the list itself only changes on the website
 * when the item is saved, so removing or replacing a file can still be undone with Cancel.
 */
export function DocumentsField({
    value,
    onChange,
    withLabels = false,
    label = "Documents",
}: {
    value: DocFile[];
    onChange: (files: DocFile[]) => void;
    /** Ask for a public name for each file. */
    withLabels?: boolean;
    label?: string;
}) {
    const [uploadAttachments] = useUploadAttachmentsMutation();
    const [uploading, setUploading] = useState(0);
    const [replacing, setReplacing] = useState<string | null>(null);
    const [previewFile, setPreviewFile] = useState<DocFile | null>(null);
    /** Files added in this visit to the editor, so their filled-in names get checked. */
    const [addedNow, setAddedNow] = useState<Set<string>>(() => new Set());
    const [dragFrom, setDragFrom] = useState<number | null>(null);
    const [dragOver, setDragOver] = useState<number | null>(null);
    const [armed, setArmed] = useState<number | null>(null);
    const [fileDropActive, setFileDropActive] = useState(false);

    const addInput = useRef<HTMLInputElement>(null);
    const replaceInput = useRef<HTMLInputElement>(null);
    const replaceTarget = useRef<number | null>(null);
    const nameRefs = useRef<Map<string, HTMLTextAreaElement>>(new Map());
    const handleRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

    const missing = withLabels ? value.filter((d) => isGenericLabel(d.label)) : [];
    const shownName = (d: DocFile) => documentDisplayName(d.label, d.file_name);

    const upload = async (file: File) => {
        try {
            const result = await uploadAttachments({ files: [file] }).unwrap();
            return result.attachments?.[0] ?? null;
        } catch {
            toast.error(`Could not upload ${file.name}`);
            return null;
        }
    };

    const addFiles = async (list: FileList | null) => {
        if (!list || list.length === 0) return;
        const files = Array.from(list);
        setUploading((n) => n + files.length);
        const uploads = await Promise.all(
            files.map(async (file) => {
                const uploaded = await upload(file);
                setUploading((n) => n - 1);
                if (!uploaded) return null;
                return {
                    attachment_id: uploaded.attachment_id,
                    file_name: uploaded.file_name,
                    file_path: uploaded.file_path,
                    label: withLabels ? nameFromFile(file.name) : undefined,
                } as DocFile;
            })
        );
        const added = uploads.filter(Boolean) as DocFile[];
        if (added.length === 0) return;
        setAddedNow((s) => new Set([...s, ...added.map((d) => d.attachment_id)]));
        onChange([...value, ...added]);
    };

    /** Swaps the file but keeps its name and place; an empty or placeholder name takes the new file's. */
    const replaceFile = async (index: number, file: File) => {
        const doc = value[index];
        if (!doc) return;
        setReplacing(doc.attachment_id);
        const uploaded = await upload(file);
        setReplacing(null);
        if (!uploaded) return;
        const label = withLabels ? (isGenericLabel(doc.label) ? nameFromFile(file.name) : doc.label) : doc.label;
        onChange(value.map((d, i) => (i === index ? { attachment_id: uploaded.attachment_id, file_name: uploaded.file_name, file_path: uploaded.file_path, label } : d)));
        setAddedNow((s) => new Set([...s, uploaded.attachment_id]));
        toast.success(`Replaced with ${file.name}. Save to publish it.`);
    };

    const move = (from: number, to: number) => {
        if (to < 0 || to >= value.length || from === to) return;
        const id = value[from].attachment_id;
        onChange(moveItem(value, from, to));
        // Keep the keyboard on the handle of the card that moved.
        requestAnimationFrame(() => handleRefs.current.get(id)?.focus());
    };

    const onHandleKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
        if (e.key === "ArrowUp") {
            e.preventDefault();
            move(index, index - 1);
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            move(index, index + 1);
        }
    };

    const isFileDrag = (e: DragEvent) => Array.from(e.dataTransfer.types).includes("Files");

    const nameFirstMissing = () => {
        const first = missing[0];
        if (!first) return;
        const el = nameRefs.current.get(first.attachment_id);
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        el?.focus({ preventScroll: true });
        // Select the placeholder ("Document") so typing replaces it.
        el?.select();
    };

    const missingQuote = missing
        .slice(0, 2)
        .map((d) => `“${shownName(d)}”`)
        .join(" and ");

    return (
        <div>
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="text-sm font-semibold text-gray-800">{label}</span>
                {value.length > 0 && (
                    <span className="flex items-center gap-1.5 text-xs text-gray-500">
                        {value.length} {value.length === 1 ? "file" : "files"}
                        {missing.length > 0 && (
                            <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-px font-bold text-amber-800">
                                {missing.length} {missing.length === 1 ? "needs" : "need"} a name
                            </span>
                        )}
                    </span>
                )}
            </div>
            <p className="mb-2 text-xs text-gray-500">
                {withLabels ? "Readers see these names, in this order." : "Readers can download these, in this order."}
            </p>

            {missing.length > 0 && (
                <div role="status" className="mb-3 flex items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5">
                    <p className="text-sm text-amber-900">
                        <strong>
                            {missing.length === 1 ? "1 document has" : `${missing.length} documents have`} no real name.
                        </strong>{" "}
                        Readers see {missingQuote}
                        {missing.length > 2 ? ` and ${missing.length - 2} more` : ""}.
                    </p>
                    <Button type="button" variant="outline" size="sm" className="flex-none whitespace-nowrap border-amber-400 bg-white" onClick={nameFirstMissing}>
                        Name it
                    </Button>
                </div>
            )}

            {value.length > 0 && (
                <ul className="mb-2 space-y-2" onDragLeave={() => setDragOver(null)}>
                    {value.map((doc, i) => {
                        const kind = fileKind(doc.file_name);
                        const needsName = withLabels && isGenericLabel(doc.label);
                        const isNew = withLabels && addedNow.has(doc.attachment_id);
                        const title = withLabels ? shownName(doc) : shortFileName(doc.file_name);
                        const busy = replacing === doc.attachment_id;
                        return (
                            <li
                                key={doc.attachment_id}
                                draggable={armed === i}
                                onDragStart={(e) => {
                                    setDragFrom(i);
                                    e.dataTransfer.effectAllowed = "move";
                                    e.dataTransfer.setData("text/plain", doc.attachment_id);
                                }}
                                onDragOver={(e) => {
                                    if (dragFrom === null) return;
                                    e.preventDefault();
                                    setDragOver(i);
                                }}
                                onDrop={(e) => {
                                    if (dragFrom === null) return;
                                    e.preventDefault();
                                    e.stopPropagation();
                                    move(dragFrom, i);
                                    setDragFrom(null);
                                    setDragOver(null);
                                }}
                                onDragEnd={() => {
                                    setDragFrom(null);
                                    setDragOver(null);
                                    setArmed(null);
                                }}
                                className={`flex items-start gap-2 rounded-xl border py-2.5 pl-1 pr-1.5 transition-colors ${
                                    needsName ? "border-amber-300 border-l-4 border-l-amber-400 bg-amber-50" : "border-gray-200 bg-white"
                                } ${dragFrom === i ? "opacity-50" : ""} ${dragOver === i && dragFrom !== i ? "ring-2 ring-[#9A6B1F]" : ""}`}
                            >
                                <button
                                    type="button"
                                    ref={(el) => {
                                        if (el) handleRefs.current.set(doc.attachment_id, el);
                                        else handleRefs.current.delete(doc.attachment_id);
                                    }}
                                    aria-label={`Move ${title}, position ${i + 1} of ${value.length}. Drag, or use the up and down arrow keys.`}
                                    title="Drag to move, or use the arrow keys"
                                    onPointerDown={() => setArmed(i)}
                                    onPointerUp={() => setArmed(null)}
                                    onKeyDown={(e) => onHandleKey(e, i)}
                                    className="mt-1 flex h-8 w-5 flex-none cursor-grab items-center justify-center rounded text-gray-400 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F] active:cursor-grabbing"
                                >
                                    <GripVertical className="h-4 w-4" aria-hidden />
                                </button>

                                <span
                                    aria-hidden
                                    className={`mt-0.5 flex h-10 w-8 flex-none items-end justify-center rounded-md pb-1 text-[10px] font-extrabold tracking-wide ${kind.className}`}
                                    style={{ clipPath: "polygon(0 0, 72% 0, 100% 22%, 100% 100%, 0 100%)" }}
                                >
                                    {kind.label}
                                </span>

                                <div className="min-w-0 flex-1">
                                    {needsName && (
                                        <span className="mb-1 block text-xs font-bold text-amber-800">
                                            Needs a name · readers now see “{shownName(doc)}”
                                        </span>
                                    )}
                                    {isNew && !needsName && (
                                        <span className="mb-1 flex items-center gap-1.5 text-xs text-gray-500">
                                            <span className="rounded-full border border-[#E8CC96] bg-[#FAF3E3] px-2 py-px font-bold text-[#7A5418]">New</span>
                                            Name taken from the file · check it
                                        </span>
                                    )}
                                    {withLabels ? (
                                        <NameBox
                                            value={doc.label ?? ""}
                                            label={`Name of ${shortFileName(doc.file_name)} on the website`}
                                            missing={needsName}
                                            onChange={(text) => onChange(value.map((d, j) => (j === i ? { ...d, label: text } : d)))}
                                            inputRef={(el) => {
                                                if (el) nameRefs.current.set(doc.attachment_id, el);
                                                else nameRefs.current.delete(doc.attachment_id);
                                            }}
                                        />
                                    ) : (
                                        <span className="block break-words pt-1 text-sm font-semibold text-gray-900">{title}</span>
                                    )}
                                    {withLabels && (
                                        <span className="mt-1 block truncate text-xs text-gray-500" title={shortFileName(doc.file_name)}>
                                            {shortFileName(doc.file_name)}
                                        </span>
                                    )}
                                </div>

                                <div className="flex flex-none flex-col">
                                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-gray-600" aria-label={`Open ${title}`} title="Open" onClick={() => setPreviewFile(doc)}>
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-gray-600"
                                        aria-label={`Replace the file of ${title}`}
                                        title="Replace file (keeps the name and place)"
                                        disabled={busy}
                                        onClick={() => {
                                            replaceTarget.current = i;
                                            replaceInput.current?.click();
                                        }}
                                    >
                                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                                        aria-label={`Remove ${title}`}
                                        title="Remove"
                                        onClick={() => onChange(value.filter((_, j) => j !== i))}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            <button
                type="button"
                onClick={() => addInput.current?.click()}
                onDragOver={(e) => {
                    if (!isFileDrag(e)) return;
                    e.preventDefault();
                    setFileDropActive(true);
                }}
                onDragLeave={() => setFileDropActive(false)}
                onDrop={(e) => {
                    if (!isFileDrag(e)) return;
                    e.preventDefault();
                    setFileDropActive(false);
                    addFiles(e.dataTransfer.files);
                }}
                disabled={uploading > 0}
                className={`flex w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-3 py-3 text-center text-sm text-gray-600 hover:border-[#E8CC96] hover:bg-[#FAF3E3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F] disabled:opacity-70 ${
                    fileDropActive ? "border-[#9A6B1F] bg-[#FAF3E3]" : "border-gray-300"
                }`}
            >
                <span className="flex items-center gap-2 font-semibold text-gray-800">
                    {uploading > 0 ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
                    {uploading > 0 ? (
                        `Uploading ${uploading} ${uploading === 1 ? "file" : "files"}…`
                    ) : (
                        <span>
                            Drop files here or <span className="text-[#9A6B1F] underline">browse</span>
                        </span>
                    )}
                </span>
                <span className="text-xs text-gray-500">
                    PDF, Word or Excel · up to 100 MB each{withLabels ? " · the name is filled in from the file" : ""}
                </span>
            </button>
            <input
                ref={addInput}
                type="file"
                accept={ACCEPT}
                multiple
                className="hidden"
                onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = "";
                }}
            />
            <input
                ref={replaceInput}
                type="file"
                accept={ACCEPT}
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    const index = replaceTarget.current;
                    e.target.value = "";
                    if (file && index !== null) replaceFile(index, file);
                }}
            />

            {/* Open a file */}
            {previewFile && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={previewFile.file_name}>
                    <div className="relative max-h-[90vh] w-full max-w-3xl overflow-auto rounded-xl bg-white p-5 shadow-2xl">
                        <button type="button" className="absolute right-3 top-3 rounded-full p-1.5 hover:bg-gray-100" aria-label="Close" onClick={() => setPreviewFile(null)}>
                            <X className="h-4 w-4" />
                        </button>
                        <h3 className="mb-4 pr-8 text-base font-semibold">{withLabels ? shownName(previewFile) : shortFileName(previewFile.file_name)}</h3>
                        {previewFile.file_path && previewFile.file_name.toLowerCase().endsWith(".pdf") ? (
                            <iframe src={getFileUrl(previewFile.file_path)} className="h-[70vh] w-full rounded" title={previewFile.file_name} />
                        ) : previewFile.file_path ? (
                            <a href={getFileUrl(previewFile.file_path)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[#9A6B1F] hover:underline">
                                <FileIcon className="h-4 w-4" /> Download {shortFileName(previewFile.file_name)}
                            </a>
                        ) : (
                            <p className="text-sm text-gray-500">This file can’t be opened here.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/** Turns an item's saved attachments into DocFiles. */
export function toDocFiles(
    attachments: { attachment_id?: string; label?: string; attachment?: { attachment_id?: string; file_name?: string; file_path?: string } | null }[] | undefined
): DocFile[] {
    return (attachments ?? []).map((a) => ({
        attachment_id: a.attachment?.attachment_id ?? a.attachment_id ?? "",
        file_name: a.attachment?.file_name ?? "Document",
        file_path: a.attachment?.file_path,
        label: a.label ?? "",
    }));
}
