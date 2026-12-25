"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ExternalLink, FileText, ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import {
    publicationViewUrl,
    useCreatePublicationMutation,
    useDiscardPublicationPdfMutation,
    useGetAdminPublicationQuery,
    useGetPublicationCategoriesQuery,
    useUpdatePublicationMutation,
    useUploadPublicationPdfMutation,
} from "@/redux/api/publicationApi";
import { useDeleteAttachmentMutation, useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import type { AdminPublication, PublicationPayload } from "@/redux/types/publication";
import PublicationCover from "@/components/pages/publications/PublicationCover";

const EMPTY: PublicationPayload = {
    title: "",
    title_am: "",
    slug: "",
    summary: "",
    summary_am: "",
    category_id: "",
    year: null,
    page_count: null,
    language: "en",
    authors: "",
    reference_number: "",
    access_mode: "open_access",
    cover_attachment_id: "",
    pdf_file: "",
    pdf_name: "",
    pdf_size: null,
    is_published: false,
};

const fromSaved = (p: AdminPublication): PublicationPayload => ({
    title: p.title,
    title_am: p.title_am ?? "",
    slug: p.slug,
    summary: p.summary ?? "",
    summary_am: p.summary_am ?? "",
    category_id: p.category_id ?? "",
    year: p.year,
    page_count: p.page_count,
    language: p.language,
    authors: p.authors ?? "",
    reference_number: p.reference_number ?? "",
    access_mode: p.access_mode,
    cover_attachment_id: p.cover_attachment_id ?? "",
    pdf_file: p.pdf_file ?? "",
    pdf_name: p.pdf_name ?? "",
    pdf_size: p.pdf_size,
    is_published: p.is_published,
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

/** Add a publication (id omitted) or edit one. */
export default function PublicationForm({ id }: { id?: string }) {
    const router = useRouter();
    const { data: saved, isLoading, isError } = useGetAdminPublicationQuery(id ?? "", { skip: !id });
    const { data: catData } = useGetPublicationCategoriesQuery();
    const series = catData?.data ?? [];
    const [createPublication, { isLoading: creating }] = useCreatePublicationMutation();
    const [updatePublication, { isLoading: updating }] = useUpdatePublicationMutation();
    const [uploadPdf, { isLoading: pdfUploading }] = useUploadPublicationPdfMutation();
    const [discardPdf] = useDiscardPublicationPdfMutation();
    const [uploadAttachments, { isLoading: coverUploading }] = useUploadAttachmentsMutation();
    const [deleteAttachment] = useDeleteAttachmentMutation();

    const [form, setForm] = useState<PublicationPayload>(EMPTY);
    const [base, setBase] = useState<PublicationPayload>(EMPTY);
    const [coverPath, setCoverPath] = useState<string | null>(null);
    const [loadedFor, setLoadedFor] = useState<string | null>(null);
    // Files uploaded in this visit and not saved yet: removed again, they are deleted at once.
    const freshPdf = useRef<string | null>(null);
    const freshCover = useRef<string | null>(null);
    const pdfInput = useRef<HTMLInputElement>(null);
    const coverInput = useRef<HTMLInputElement>(null);

    if (saved && loadedFor !== saved.updated_at) {
        setLoadedFor(saved.updated_at);
        setForm(fromSaved(saved));
        setBase(fromSaved(saved));
        setCoverPath(saved.cover_path);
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
                Could not load this publication. Go back to{" "}
                <Link href="/admin/publications" className="font-bold text-[#9A6B1F] underline">
                    Publications
                </Link>
                .
            </div>
        );
    }

    const set = <K extends keyof PublicationPayload>(key: K, value: PublicationPayload[K]) => setForm((f) => ({ ...f, [key]: value }));
    const num = (v: string) => (v.trim() === "" ? null : Math.trunc(Number(v)) || null);

    const dropFreshPdf = () => {
        if (freshPdf.current) discardPdf(freshPdf.current).catch(() => undefined);
        freshPdf.current = null;
    };
    const dropFreshCover = () => {
        if (freshCover.current) deleteAttachment(freshCover.current).catch(() => undefined);
        freshCover.current = null;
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

    const onCover = async (files: FileList | null) => {
        const file = files?.[0];
        if (!file || !file.type.startsWith("image/")) return;
        try {
            const res = await uploadAttachments({ files: [file] }).unwrap();
            const a = res.attachments[0];
            dropFreshCover();
            freshCover.current = a.attachment_id;
            set("cover_attachment_id", a.attachment_id);
            setCoverPath(a.file_path_medium || a.file_path_large || a.file_path);
        } catch {
            toast.error("Could not upload the cover. Use a JPG, PNG or WebP image.");
        }
    };

    const discard = () => {
        dropFreshPdf();
        dropFreshCover();
        setForm(base);
        setCoverPath(saved?.cover_path ?? null);
    };

    const save = async () => {
        if (!form.title.trim()) return toast.error("Add the title in English.");
        if (form.is_published && !form.pdf_file) return toast.error("Upload the PDF before publishing, or save it as a draft.");
        const thisYear = new Date().getFullYear();
        if (form.year != null && (form.year < 1900 || form.year > thisYear + 1)) return toast.error(`The year must be between 1900 and ${thisYear + 1}.`);
        try {
            const oldCover = base.cover_attachment_id;
            const result = id ? await updatePublication({ id, data: form }).unwrap() : await createPublication(form).unwrap();
            freshPdf.current = null;
            freshCover.current = null;
            // The old cover is no longer used by this title.
            if (oldCover && oldCover !== form.cover_attachment_id) deleteAttachment(oldCover).catch(() => undefined);
            toast.success(form.is_published ? "Saved. It's live in the library." : "Saved as a draft. It's not on the website yet.");
            if (!id) router.replace(`/admin/publications/${result.publication_id}`);
        } catch (e) {
            toast.error(errorText(e, "Could not save. Please try again."));
        }
    };

    const seriesItem = series.find((c) => c.category_id === form.category_id);

    return (
        <div className="mx-auto max-w-[1280px] space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <Link href="/admin/publications" className="inline-flex items-center gap-1 text-sm font-semibold text-[#5B6672] hover:text-[#1C1F3F]">
                        <ArrowLeft className="h-4 w-4" aria-hidden /> Publications
                    </Link>
                    <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-extrabold text-[#1C1F3F]">
                        {id ? saved?.title : "Add publication"}
                        {dirty ? <span className="rounded-full bg-[#FDF1DC] px-2 py-0.5 text-xs font-bold text-[#7A3E00]">Unsaved changes</span> : null}
                    </h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {id && saved?.is_published && saved.pdf_file ? (
                        <a
                            href={publicationViewUrl(saved.slug)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-lg border border-[#D5D9DF] bg-white px-3.5 py-2 text-sm font-bold text-[#9A6B1F] hover:text-[#7A5418]"
                        >
                            Open PDF <ExternalLink className="h-4 w-4" aria-hidden />
                        </a>
                    ) : null}
                    <ComponentGuard
                        anyPermissions={[id ? "PUBLICATIONS:UPDATE" : "PUBLICATIONS:CREATE"]}
                        fallback={<span className="text-sm text-[#5B6672]">You can view this publication but not save changes.</span>}
                    >
                        <Button variant="outline" onClick={discard} disabled={!dirty || saving}>
                            Discard
                        </Button>
                        <Button onClick={save} disabled={saving || pdfUploading || coverUploading || (!!id && !dirty)} className="bg-[#9A6B1F] text-white hover:bg-[#7A5418]">
                            {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
                            {id ? "Save changes" : form.is_published ? "Save and publish" : "Save draft"}
                        </Button>
                    </ComponentGuard>
                </div>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="space-y-6">
                    <Panel title="Title and summary" hint="The summary shows in the detail panel. Leave Amharic empty to show the English text.">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field id="title" label="Title (English)">
                                <Input id="title" value={form.title} onChange={(e) => set("title", e.target.value)} />
                            </Field>
                            <Field id="title-am" label="Title (Amharic)">
                                <Input id="title-am" lang="am" value={form.title_am} onChange={(e) => set("title_am", e.target.value)} />
                            </Field>
                            <Field id="summary" label="Summary (English)">
                                <Textarea id="summary" rows={5} value={form.summary} onChange={(e) => set("summary", e.target.value)} />
                            </Field>
                            <Field id="summary-am" label="Summary (Amharic)">
                                <Textarea id="summary-am" lang="am" rows={5} value={form.summary_am} onChange={(e) => set("summary_am", e.target.value)} />
                            </Field>
                        </div>
                    </Panel>

                    <Panel title="Details" hint="Shown under the summary. Leave a field empty if it isn't known; it won't be shown.">
                        <div className="grid gap-4 md:grid-cols-3">
                            <Field id="series" label="Series">
                                <select id="series" className={select} value={form.category_id} onChange={(e) => set("category_id", e.target.value)}>
                                    <option value="">No series</option>
                                    {series.map((c) => (
                                        <option key={c.category_id} value={c.category_id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field id="year" label="Year">
                                <Input id="year" type="number" inputMode="numeric" min={1900} value={form.year ?? ""} onChange={(e) => set("year", num(e.target.value))} />
                            </Field>
                            <Field id="pages" label="Pages">
                                <Input id="pages" type="number" inputMode="numeric" min={1} value={form.page_count ?? ""} onChange={(e) => set("page_count", num(e.target.value))} />
                            </Field>
                            <Field id="language" label="Language">
                                <select id="language" className={select} value={form.language} onChange={(e) => set("language", e.target.value as PublicationPayload["language"])}>
                                    <option value="en">English</option>
                                    <option value="am">Amharic</option>
                                    <option value="en/am">English and Amharic</option>
                                </select>
                            </Field>
                            <Field id="reference" label="Reference number">
                                <Input id="reference" value={form.reference_number} onChange={(e) => set("reference_number", e.target.value)} />
                            </Field>
                            <Field id="authors" label="Authors">
                                <Input id="authors" value={form.authors} onChange={(e) => set("authors", e.target.value)} />
                            </Field>
                        </div>
                    </Panel>

                    <Panel title="PDF and access" hint="Visitors read the PDF in their browser. Choose whether they may also download it.">
                        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-[#E6E8EC] p-3">
                            <FileText className="h-9 w-9 flex-none text-[#9A6B1F]" aria-hidden />
                            <div className="min-w-[200px] flex-1">
                                {form.pdf_file ? (
                                    <>
                                        <p className="break-all text-sm font-bold text-[#1F2933]">{form.pdf_name || "PDF"}</p>
                                        <p className="text-xs text-[#5B6672]">{sizeText(form.pdf_size)}</p>
                                    </>
                                ) : (
                                    <p className="text-sm text-[#5B6672]">No PDF yet. A title can be published only with its PDF.</p>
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
                                        setForm((f) => ({ ...f, pdf_file: "", pdf_name: "", pdf_size: null, is_published: false }));
                                    }}
                                >
                                    <Trash2 className="mr-1 h-4 w-4" /> Remove
                                </Button>
                            ) : null}
                        </div>
                        <p className="text-xs text-[#5B6672]">PDF only, up to 100 MB.</p>
                        <fieldset className="space-y-2">
                            <legend className="text-sm font-medium">Access</legend>
                            {(
                                [
                                    ["open_access", "Open access", "Read online and download the PDF."],
                                    ["online_only", "Read online only", "Read in the browser; no download button."],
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
                            <input
                                type="checkbox"
                                className="mt-1 h-4 w-4 accent-[#9A6B1F]"
                                checked={form.is_published}
                                onChange={(e) => {
                                    if (e.target.checked && !form.pdf_file) return toast.error("Upload the PDF first.");
                                    set("is_published", e.target.checked);
                                }}
                            />
                            <span>
                                <span className="block text-sm font-bold text-[#1F2933]">Published</span>
                                <span className="block text-[13px] text-[#5B6672]">
                                    {form.is_published ? "Shown in the library once saved." : "A draft: only admins can see it."}
                                </span>
                            </span>
                        </label>
                    </Panel>

                    <Panel title="Cover" hint="Optional. Without a cover, a GIE cover in the series colour is drawn.">
                        <div className="mx-auto w-44">
                            <PublicationCover
                                title={form.title || "Title"}
                                seriesName={seriesItem?.name}
                                seriesOrder={seriesItem?.sort_order}
                                coverPath={coverPath}
                            />
                        </div>
                        <input ref={coverInput} type="file" accept="image/*" hidden onChange={(e) => { onCover(e.target.files); e.target.value = ""; }} />
                        <div className="flex flex-wrap justify-center gap-2">
                            <Button type="button" variant="outline" size="sm" disabled={coverUploading} onClick={() => coverInput.current?.click()} className="text-[#7A5418]">
                                {coverUploading ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-1 h-4 w-4" />}
                                {coverPath ? "Replace cover" : "Upload cover"}
                            </Button>
                            {coverPath ? (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="text-[#B42318] hover:text-[#B42318]"
                                    onClick={() => {
                                        dropFreshCover();
                                        set("cover_attachment_id", "");
                                        setCoverPath(null);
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
