"use client";

import { useState } from "react";
import { Download, ExternalLink, Eye, FileText, X } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useTranslations } from "next-intl";
import { getFileUrl, getImageUrl, isImageAttachment } from "@/utils/fileUrl";

/* eslint-disable @typescript-eslint/no-explicit-any */

const extensionOf = (attachment: any) =>
    ((attachment?.file_name ?? attachment?.file_path ?? "").match(/\.([a-z0-9]{1,5})$/i)?.[1] ?? "").toLowerCase();

/**
 * Shows an uploaded document inside the page: PDFs in the browser's viewer, images as they are.
 * Other files can't be previewed, so the dialog offers the download instead.
 */
export default function DocumentViewerDialog({
    open,
    onOpenChange,
    name,
    attachment,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    name: string;
    attachment: any;
}) {
    const t = useTranslations("document_viewer");
    if (!attachment?.file_path) return null;

    const url = getFileUrl(attachment.file_path);
    const ext = extensionOf(attachment);
    const image = isImageAttachment(attachment);
    const pdf = ext === "pdf" || attachment.mime_type === "application/pdf";

    return (
        <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
            <DialogPrimitive.Portal>
            {/* Above the site header and the section tabs (z-[999]). */}
            <DialogPrimitive.Overlay className="fixed inset-0 z-[2000] bg-black/60 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
            <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-[2001] flex h-[92vh] w-[calc(100%-1.5rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl focus:outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-golden-dark20 bg-white px-5 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-golden-dark20 text-golden-dark">
                        <FileText className="h-[18px] w-[18px]" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                        <DialogPrimitive.Title className="line-clamp-2 break-words text-base font-semibold leading-snug text-primary">{name}</DialogPrimitive.Title>
                        <DialogPrimitive.Description className="mt-0.5 text-xs font-medium uppercase tracking-wide text-gray-500">
                            {ext || t("document")}
                        </DialogPrimitive.Description>
                    </div>
                    <div className="flex items-center gap-2">
                        <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-gray-700 hover:bg-golden-dark10 hover:text-golden-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-dark"
                        >
                            <ExternalLink className="h-4 w-4" aria-hidden />
                            <span className="hidden sm:inline">{t("open_new_tab")}</span>
                        </a>
                        <a
                            href={url}
                            download={attachment.file_name ?? true}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-golden-dark px-4 text-sm font-semibold text-white shadow-sm hover:bg-golden-darkHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-dark focus-visible:ring-offset-2"
                        >
                            <Download className="h-4 w-4" aria-hidden />
                            {t("download")}
                        </a>
                        <DialogPrimitive.Close
                            aria-label={t("close")}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-500 hover:bg-golden-dark10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-dark"
                        >
                            <X className="h-5 w-5" aria-hidden />
                        </DialogPrimitive.Close>
                    </div>
                </div>

                <div className="min-h-0 flex-1 bg-gray-100">
                    {pdf ? (
                        <iframe src={url} title={name} className="h-full w-full border-0" />
                    ) : image ? (
                        <div className="flex h-full items-center justify-center p-4">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={getImageUrl(attachment, "original")} alt={name} className="mt-0 max-h-full max-w-full object-contain" />
                        </div>
                    ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                            <FileText className="h-12 w-12 text-golden-dark" aria-hidden />
                            <p className="max-w-sm text-gray-700">{t("cannot_preview")}</p>
                            <a
                                href={url}
                                download={attachment.file_name ?? true}
                                className="inline-flex h-10 items-center gap-2 rounded-lg bg-golden-dark px-4 text-sm font-semibold text-white hover:bg-golden-darkHover"
                            >
                                <Download className="h-4 w-4" aria-hidden />
                                {t("download")}
                            </a>
                        </div>
                    )}
                </div>
            </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}

/**
 * A row naming a document; clicking it opens the document in the viewer above, on the same page.
 * `framed` adds side padding for rows inside a bordered list. Plain text when there is no file.
 */
export function DocumentRow({ attachment, name, framed = false }: { attachment: any; name: string; framed?: boolean }) {
    const t = useTranslations("document_viewer");
    const [open, setOpen] = useState(false);
    const hasFile = !!attachment?.file_path;
    const image = hasFile && isImageAttachment(attachment);
    const type = extensionOf(attachment).toUpperCase();
    const pad = framed ? "px-4 py-3" : "py-3";

    const body = (
        <>
            {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={getImageUrl(attachment, "thumb")} alt="" className="mt-0 h-9 w-9 shrink-0 rounded-md object-cover" />
            ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-golden-dark20 text-golden-dark">
                    <FileText className="h-[18px] w-[18px]" aria-hidden />
                </span>
            )}
            <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium leading-snug text-gray-900">{name}</span>
                {type && <span className="mt-0.5 block text-xs font-medium tracking-wide text-gray-500">{type}</span>}
            </span>
            {hasFile && (
                <span className="flex shrink-0 items-center gap-1.5 rounded-lg border border-golden-dark20 bg-golden-dark10 px-3 py-1.5 text-sm font-semibold text-golden-dark transition-colors group-hover:border-golden-dark group-hover:bg-golden-dark group-hover:text-white">
                    <Eye className="h-4 w-4" aria-hidden />
                    {t("view")}
                </span>
            )}
        </>
    );

    if (!hasFile) return <div className={`flex items-center gap-3 ${pad}`}>{body}</div>;
    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                aria-label={t("view_document", { name })}
                className={`group flex w-full items-center gap-3 text-left ${pad} transition-colors hover:bg-golden-dark10 focus-visible:bg-golden-dark10 focus-visible:outline-none`}
            >
                {body}
            </button>
            <DocumentViewerDialog open={open} onOpenChange={setOpen} name={name} attachment={attachment} />
        </>
    );
}
