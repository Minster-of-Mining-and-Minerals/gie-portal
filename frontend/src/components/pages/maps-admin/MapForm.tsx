"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ExternalLink, FileText, ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import {
    mapViewUrl,
    useCreateMapMutation,
    useDiscardMapPdfMutation,
    useGetAdminMapQuery,
    useGetMapTypesQuery,
    useUpdateMapMutation,
    useUploadMapPdfMutation,
} from "@/redux/api/geoMapApi";
import { useDeleteAttachmentMutation, useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import type { AdminGeoMap, GeoMapPayload } from "@/redux/types/geoMap";
import MapThumb from "@/components/pages/geological-maps/MapThumb";

const EMPTY: GeoMapPayload = {
    title: "",
    title_am: "",
    slug: "",
    type_id: "",
    scale: "",
    coverage: "",
    coverage_am: "",
    edition: "",
    access_mode: "open_access",
    thumb_attachment_id: "",
    pdf_file: "",
    pdf_name: "",
    pdf_size: null,
    is_sheet_index: false,
    is_published: false,
    sort_order: 0,
};

const fromSaved = (m: AdminGeoMap): GeoMapPayload => ({
    title: m.title,
    title_am: m.title_am ?? "",
    slug: m.slug,
    type_id: m.type_id ?? "",
    scale: m.scale ?? "",
    coverage: m.coverage ?? "",
    coverage_am: m.coverage_am ?? "",
    edition: m.edition ?? "",
    access_mode: m.access_mode,
    thumb_attachment_id: m.thumb_attachment_id ?? "",
    pdf_file: m.pdf_file ?? "",
    pdf_name: m.pdf_name ?? "",
    pdf_size: m.pdf_size,
    is_sheet_index: m.is_sheet_index,
    is_published: m.is_published,
    sort_order: m.sort_order,
});

const sizeText = (n: number | null) => (n == null ? "" : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const errorText = (e: unknown, fallback: string) => (e as { data?: { message?: string } })?.data?.message || fallback;
const select =
    "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
    return (
        <div className="min-w-0 space-y-1.5">
            <Label htmlFor={id}>{label}</Label>
            {children}
            {hint ? <p className="text-xs text-[#5B6672]">{hint}</p> : null}
        </div>
    );
}

function Panel({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
    return (
        <section className="rounded-xl border border-[#E6E8EC] bg-white">
            <div className="border-b border-[#EEF0F3] px-5 py-4">
                <h2 className="text-lg font-bold text-[#1C1F3F]">{title}</h2>
                {hint ? <p className="mt-0.5 text-[13px] text-[#5B6672]">{hint}</p> : null}
            </div>
            <div className="space-y-4 p-5">{children}</div>
        </section>
    );
}

/** Add a map (id omitted) or edit one. */
export default function MapForm({ id }: { id?: string }) {
    const router = useRouter();
    const { data: saved, isLoading, isError } = useGetAdminMapQuery(id ?? "", { skip: !id });
    const { data: typeData } = useGetMapTypesQuery();
    const types = typeData?.data ?? [];
    const [createMap, { isLoading: creating }] = useCreateMapMutation();
    const [updateMap, { isLoading: updating }] = useUpdateMapMutation();
    const [uploadPdf, { isLoading: pdfUploading }] = useUploadMapPdfMutation();
    const [discardPdf] = useDiscardMapPdfMutation();
    const [uploadAttachments, { isLoading: thumbUploading }] = useUploadAttachmentsMutation();
    const [deleteAttachment] = useDeleteAttachmentMutation();

    const [form, setForm] = useState<GeoMapPayload>(EMPTY);
    const [base, setBase] = useState<GeoMapPayload>(EMPTY);
    const [thumbPath, setThumbPath] = useState<string | null>(null);
    const [loadedFor, setLoadedFor] = useState<string | null>(null);
    // Files uploaded in this visit and not saved yet: removed again, they are deleted at once.
    const freshPdf = useRef<string | null>(null);
    const freshThumb = useRef<string | null>(null);
    const pdfInput = useRef<HTMLInputElement>(null);
    const thumbInput = useRef<HTMLInputElement>(null);

    if (saved && loadedFor !== saved.updated_at) {
        setLoadedFor(saved.updated_at);
        setForm(fromSaved(saved));
        setBase(fromSaved(saved));
        setThumbPath(saved.thumb_path);
    }

    const dirty = JSON.stringify(form) !== JSON.stringify(base);
    const saving = creating || updating;
    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    if (id && isLoading) {
        return (
            <div className="flex justify-center rounded-xl border border-[#E6E8EC] bg-white py-24">
                <Loader2 className="h-6 w-6 animate-spin text-[#9A6B1F]" />
            </div>
        );
    }
    if (id && (isError || !saved)) {
        return (
            <div className="rounded-xl border border-[#E6E8EC] bg-white p-10 text-center text-[#5B6672]">
                Could not load this map. Go back to{" "}
                <Link href="/admin/maps" className="font-bold text-[#9A6B1F] underline">
                    Geological Maps
                </Link>
                .
            </div>
        );
    }

    const set = <K extends keyof GeoMapPayload>(key: K, value: GeoMapPayload[K]) => setForm((f) => ({ ...f, [key]: value }));

    const dropFreshPdf = () => {
        if (freshPdf.current) discardPdf(freshPdf.current).catch(() => undefined);
        freshPdf.current = null;
    };
    const dropFreshThumb = () => {
        if (freshThumb.current) deleteAttachment(freshThumb.current).catch(() => undefined);
        freshThumb.current = null;
    };

    const onPdf = async (files: FileList | null) => {
        const file = files?.[0];
        if (!file) return;
        if (file.type !== "application/pdf") return toast.error("Choose a PDF file.");
        try {
            const res = await uploadPdf(file).unwrap();
            dropFreshPdf();
            freshPdf.current = res.file.pdf_file;
            setForm((f) => ({ ...f, ...res.file }));
            toast.success("PDF uploaded. Save to keep it.");
        } catch (e) {
            toast.error(errorText(e, "Could not upload the PDF. Try again."));
        }
    };

    const onThumb = async (files: FileList | null) => {
        const file = files?.[0];
        if (!file || !file.type.startsWith("image/")) return;
        try {
            const res = await uploadAttachments({ files: [file] }).unwrap();
            const a = res.attachments[0];
            dropFreshThumb();
            freshThumb.current = a.attachment_id;
            set("thumb_attachment_id", a.attachment_id);
            setThumbPath(a.file_path_medium || a.file_path_large || a.file_path);
        } catch {
            toast.error("Could not upload the image. Use a JPG, PNG or WebP image.");
        }
    };

    const discard = () => {
        dropFreshPdf();
        dropFreshThumb();
        setForm(base);
        setThumbPath(saved?.thumb_path ?? null);
    };

    const save = async () => {
        if (!form.title.trim()) return toast.error("Add the title in English.");
        if (form.is_sheet_index && !form.pdf_file) return toast.error("Upload the index map PDF before marking it as the sheet index.");
        try {
            const oldThumb = base.thumb_attachment_id;
            const result = id ? await updateMap({ id, data: form }).unwrap() : await createMap(form).unwrap();
            freshPdf.current = null;
            freshThumb.current = null;
            if (oldThumb && oldThumb !== form.thumb_attachment_id) deleteAttachment(oldThumb).catch(() => undefined);
            toast.success(form.is_published ? "Saved. It's live on the maps page." : "Saved as a draft. It's not on the website yet.");
            if (!id) router.replace(`/admin/maps/${result.map_id}`);
        } catch (e) {
            toast.error(errorText(e, "Could not save. Please try again."));
        }
    };

    const type = types.find((ty) => ty.type_id === form.type_id);

    return (
        <div className="mx-auto max-w-[1280px] space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <Link href="/admin/maps" className="inline-flex items-center gap-1 text-sm font-semibold text-[#5B6672] hover:text-[#1C1F3F]">
                        <ArrowLeft className="h-4 w-4" aria-hidden /> Geological Maps
                    </Link>
                    <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-extrabold text-[#1C1F3F]">
                        {id ? saved?.title : "Add map"}
                        {dirty ? <span className="rounded-full bg-[#FDF1DC] px-2 py-0.5 text-xs font-bold text-[#7A3E00]">Unsaved changes</span> : null}
                    </h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {id && saved?.is_published && saved.pdf_file ? (
                        <a
                            href={mapViewUrl(saved.slug)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-lg border border-[#D5D9DF] bg-white px-3.5 py-2 text-sm font-bold text-[#9A6B1F] hover:text-[#7A5418]"
                        >
                            Open PDF <ExternalLink className="h-4 w-4" aria-hidden />
                        </a>
                    ) : null}
                    <ComponentGuard
                        anyPermissions={[id ? "MAPS:UPDATE" : "MAPS:CREATE"]}
                        fallback={<span className="text-sm text-[#5B6672]">You can view this map but not save changes.</span>}
                    >
                        <Button variant="outline" onClick={discard} disabled={!dirty || saving}>
                            Discard
                        </Button>
                        <Button onClick={save} disabled={saving || pdfUploading || thumbUploading || (!!id && !dirty)} className="bg-[#9A6B1F] text-white hover:bg-[#7A5418]">
                            {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
                            {id ? "Save changes" : form.is_published ? "Save and publish" : "Save draft"}
                        </Button>
                    </ComponentGuard>
                </div>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="space-y-6">
                    <Panel title="Map" hint="Shown on the map's card. Leave Amharic empty to show the English text; leave a field empty to hide it.">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field id="title" label="Title (English)">
                                <Input id="title" value={form.title} onChange={(e) => set("title", e.target.value)} />
                            </Field>
                            <Field id="title-am" label="Title (Amharic)">
                                <Input id="title-am" lang="am" value={form.title_am} onChange={(e) => set("title_am", e.target.value)} />
                            </Field>
                            <Field id="type" label="Map type" hint="The tab it appears under. Without a type it is hidden.">
                                <select id="type" className={select} value={form.type_id} onChange={(e) => set("type_id", e.target.value)}>
                                    <option value="">No type</option>
                                    {types.map((ty) => (
                                        <option key={ty.type_id} value={ty.type_id}>
                                            {ty.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field id="scale" label="Scale" hint="For example 1:250,000">
                                <Input id="scale" value={form.scale} onChange={(e) => set("scale", e.target.value)} />
                            </Field>
                            <Field id="coverage" label="Coverage (English)" hint="For example: Whole country, or 100% of the country (2022)">
                                <Input id="coverage" value={form.coverage} onChange={(e) => set("coverage", e.target.value)} />
                            </Field>
                            <Field id="coverage-am" label="Coverage (Amharic)">
                                <Input id="coverage-am" lang="am" value={form.coverage_am} onChange={(e) => set("coverage_am", e.target.value)} />
                            </Field>
                            <Field id="edition" label="Published" hint="Year or edition, for example 2nd edition 1996">
                                <Input id="edition" value={form.edition} onChange={(e) => set("edition", e.target.value)} />
                            </Field>
                            <Field id="order" label="Order within its type" hint="Lower numbers come first.">
                                <Input id="order" type="number" min={0} value={form.sort_order} onChange={(e) => set("sort_order", Math.max(0, Math.trunc(Number(e.target.value)) || 0))} />
                            </Field>
                        </div>
                    </Panel>

                    <Panel title="PDF and access" hint="Optional. Without a PDF the card says the map isn't online yet and to ask the Institute for a printed copy.">
                        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-[#E6E8EC] p-3">
                            <FileText className="h-9 w-9 flex-none text-[#9A6B1F]" aria-hidden />
                            <div className="min-w-[200px] flex-1">
                                {form.pdf_file ? (
                                    <>
                                        <p className="break-all text-sm font-bold text-[#1F2933]">{form.pdf_name || "PDF"}</p>
                                        <p className="text-xs text-[#5B6672]">{sizeText(form.pdf_size)}</p>
                                    </>
                                ) : (
                                    <p className="text-sm text-[#5B6672]">No PDF yet.</p>
                                )}
                            </div>
                            <input ref={pdfInput} type="file" accept="application/pdf" hidden onChange={(e) => { onPdf(e.target.files); e.target.value = ""; }} />
                            <Button type="button" variant="outline" size="sm" disabled={pdfUploading} onClick={() => pdfInput.current?.click()} className="text-[#7A5418]">
                                {pdfUploading ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Upload className="mr-1 h-4 w-4" />}
                                {form.pdf_file ? "Replace PDF" : "Upload PDF"}
                            </Button>
                            {form.pdf_file ? (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="text-[#B42318] hover:text-[#B42318]"
                                    onClick={() => {
                                        dropFreshPdf();
                                        setForm((f) => ({ ...f, pdf_file: "", pdf_name: "", pdf_size: null, is_sheet_index: false }));
                                    }}
                                >
                                    <Trash2 className="mr-1 h-4 w-4" /> Remove
                                </Button>
                            ) : null}
                        </div>
                        <p className="text-xs text-[#5B6672]">PDF only, up to 200 MB.</p>
                        <fieldset className="space-y-2">
                            <legend className="text-sm font-medium">Access</legend>
                            {(
                                [
                                    ["open_access", "View and download", "Visitors open the map in their browser and can download the PDF."],
                                    ["online_only", "View only", "Visitors open the map in their browser; no download button."],
                                ] as const
                            ).map(([v, label, text]) => (
                                <label key={v} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${form.access_mode === v ? "border-[#9A6B1F] bg-[#FAF3E3]" : "border-[#E6E8EC]"}`}>
                                    <input type="radio" name="access" className="mt-1 h-4 w-4 accent-[#9A6B1F]" checked={form.access_mode === v} onChange={() => set("access_mode", v)} />
                                    <span>
                                        <span className="block text-sm font-bold text-[#1F2933]">{label}</span>
                                        <span className="block text-[13px] text-[#5B6672]">{text}</span>
                                    </span>
                                </label>
                            ))}
                        </fieldset>
                    </Panel>
                </div>

                <div className="space-y-6 lg:sticky lg:top-4">
                    <Panel title="Status">
                        <label className="flex cursor-pointer items-start gap-3">
                            <input type="checkbox" className="mt-1 h-4 w-4 accent-[#9A6B1F]" checked={form.is_published} onChange={(e) => set("is_published", e.target.checked)} />
                            <span>
                                <span className="block text-sm font-bold text-[#1F2933]">Published</span>
                                <span className="block text-[13px] text-[#5B6672]">{form.is_published ? "Shown on the maps page once saved." : "A draft: only admins can see it."}</span>
                            </span>
                        </label>
                        <label className="flex cursor-pointer items-start gap-3">
                            <input
                                type="checkbox"
                                className="mt-1 h-4 w-4 accent-[#9A6B1F]"
                                checked={form.is_sheet_index}
                                onChange={(e) => {
                                    if (e.target.checked && !form.pdf_file) return toast.error("Upload the index map PDF first.");
                                    set("is_sheet_index", e.target.checked);
                                }}
                            />
                            <span>
                                <span className="block text-sm font-bold text-[#1F2933]">This is the sheet index</span>
                                <span className="block text-[13px] text-[#5B6672]">
                                    Shown in its own band under the maps instead of as a card. Only one map can be the index.
                                </span>
                            </span>
                        </label>
                    </Panel>

                    <Panel title="Preview image" hint="Optional: a scan or photo of the map. Without one, a map sheet is drawn in the type's style.">
                        <div className="mx-auto w-56">
                            <MapThumb slug={form.slug || form.title || "new"} style={type?.style ?? "geology"} thumbPath={thumbPath} sizes="224px" />
                        </div>
                        <input ref={thumbInput} type="file" accept="image/*" hidden onChange={(e) => { onThumb(e.target.files); e.target.value = ""; }} />
                        <div className="flex flex-wrap justify-center gap-2">
                            <Button type="button" variant="outline" size="sm" disabled={thumbUploading} onClick={() => thumbInput.current?.click()} className="text-[#7A5418]">
                                {thumbUploading ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-1 h-4 w-4" />}
                                {thumbPath ? "Replace image" : "Upload image"}
                            </Button>
                            {thumbPath ? (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="text-[#B42318] hover:text-[#B42318]"
                                    onClick={() => {
                                        dropFreshThumb();
                                        set("thumb_attachment_id", "");
                                        setThumbPath(null);
                                    }}
                                >
                                    <Trash2 className="mr-1 h-4 w-4" /> Remove
                                </Button>
                            ) : null}
                        </div>
                    </Panel>
                </div>
            </div>
        </div>
    );
}
