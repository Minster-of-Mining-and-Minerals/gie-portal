"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import type { HeaderImage } from "@/redux/types/pageHeader";
import { resolveSiteImage } from "@/utils/fileUrl";

type Props = {
    /** The uploaded photo, or null while the page uses its default one. */
    image: HeaderImage | null;
    /** The photo the page shows when none is uploaded. */
    defaultSrc: string;
    /** Called with a newly uploaded photo, or null to go back to the default. */
    onChange: (image: HeaderImage | null) => void;
    onBusyChange?: (busy: boolean) => void;
};

/** The photo that shows through the letters of a page title: upload, replace, or go back to the default. */
export default function HeaderImageField({ image, defaultSrc, onChange, onBusyChange }: Props) {
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [uploadAttachments] = useUploadAttachmentsMutation();

    const upload = async (file: File | undefined) => {
        if (!file) return;
        if (!["image/jpeg", "image/png"].includes(file.type)) {
            toast.error("Use a JPG or PNG image.");
            return;
        }
        setBusy(true);
        onBusyChange?.(true);
        try {
            const res = await uploadAttachments({ files: [file] }).unwrap();
            const a = res.attachments[0];
            onChange({ src: a.file_path_large || a.file_path, attachment_id: a.attachment_id });
        } catch {
            toast.error("Could not upload the image. Please try again.");
        } finally {
            setBusy(false);
            onBusyChange?.(false);
        }
    };

    return (
        <div role="group" aria-label="Title image" className="flex flex-wrap items-start gap-4 rounded-lg border border-[#E6E8EC] p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image ? resolveSiteImage(image.src) : defaultSrc} alt="" className="h-28 w-48 rounded-md bg-slate-100 object-cover" />
            <div className="min-w-[220px] flex-1">
                <p className="text-sm font-bold text-[#1F2933]">Title image</p>
                <p className="mt-1 text-[13px] text-[#5B6672]">
                    Shows through the letters of the page title. {image ? "" : "This page is using its default photo. "}
                    Wide photos with strong colours work best (JPG or PNG). Amharic titles stay plain brown so they are
                    easy to read.
                </p>
                <input
                    ref={input}
                    type="file"
                    accept="image/jpeg,image/png"
                    hidden
                    onChange={(e) => {
                        upload(e.target.files?.[0]);
                        e.target.value = "";
                    }}
                />
                <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()} className="text-[#7A5418]">
                        {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden /> : <ImagePlus className="mr-1 h-4 w-4" aria-hidden />}
                        {image ? "Replace image" : "Upload image"}
                    </Button>
                    {image && (
                        <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => onChange(null)}>
                            <RotateCcw className="mr-1 h-4 w-4" aria-hidden /> Use default photo
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
