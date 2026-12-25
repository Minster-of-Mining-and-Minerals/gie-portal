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
    useCreateReportMutation,
    useDiscardReportPdfMutation,
    useGetAdminReportQuery,
    useGetReportFiltersQuery,
    useUpdateReportMutation,
    useUploadReportPdfMutation,
} from "@/redux/api/reportApi";
import { useDeleteAttachmentMutation, useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import type { AdminReport, ReportPayload } from "@/redux/types/report";
import { ReportCover, sizeText } from "@/components/pages/reports/reportUi";

const EMPTY: ReportPayload = {
    title: "",
    title_am: "",
    slug: "",
    type_id: "",
    area: "",
    area_am: "",
    region: "",
    year: null,
    report_number: "",
    authors: "",
    pages: null,
    abstract: "",
    abstract_am: "",
    contents: "",
    access_mode: "open_access",
    cover_attachment_id: "",
    pdf_file: "",
    pdf_name: "",
    pdf_size: null,
    is_published: false,
};

const fromSaved = (r: AdminReport): ReportPayload => ({
    title: r.title,
    title_am: r.title_am ?? "",
    slug: r.slug,
    type_id: r.type_id ?? "",
    area: r.area ?? "",
    area_am: r.area_am ?? "",
    region: r.region ?? "",
    year: r.year,
    report_number: r.report_number ?? "",
    authors: r.authors ?? "",
    pages: r.pages,
    abstract: r.abstract ?? "",
    abstract_am: r.abstract_am ?? "",
    contents: r.contents ?? "",
    access_mode: r.access_mode,
    cover_attachment_id: r.cover_attachment_id ?? "",
    pdf_file: r.pdf_file ?? "",
    pdf_name: r.pdf_name ?? "",
    pdf_size: r.pdf_size,
    is_published: r.is_published,
});

const errorText = (e: unknown, fallback: string) => (e as { data?: { message?: string } })?.data?.message || fallback;
const select =
    "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const toNumber = (v: string) => (v.trim() === "" ? null : Math.max(0, Math.trunc(Number(v)) || 0));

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

/** Add a report (id omitted) or edit one. */
export default function ReportForm({ id }: { id?: string }) {
    const router = useRouter();
    const { data: saved, isLoading, isError } = useGetAdminReportQuery(id ?? "", { skip: !id });
    const { data: filters } = useGetReportFiltersQuery();
    const types = filters?.data ?? [];
    const regions = filters?.regions ?? [];
    const [createReport, { isLoading: creating }] = useCreateReportMutation();
    const [updateReport, { isLoading: updating }] = useUpdateReportMutation();
    const [uploadPdf, { isLoading: pdfUploading }] = useUploadReportPdfMutation();
    const [discardPdf] = useDiscardReportPdfMutation();
    const [uploadAttachments, { isLoading: coverUploading }] = useUploadAttachmentsMutation();
    const [deleteAttachment] = useDeleteAttachmentMutation();

    const [form, setForm] = useState<ReportPayload>(EMPTY);
    const [base, setBase] = useState<ReportPayload>(EMPTY);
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
                Could not load this report. Go back to{" "}
                <Link href="/admin/reports" className="font-bold text-[#9A6B1F] underline">
                    Reports
                </Link>
                .
            </div>
        );
    }

    const set = <K extends keyof ReportPayload>(key: K, value: ReportPayload[K]) => setForm((f) => ({ ...f, [key]: value }));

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
            toast.error("Could not upload the image. Use a JPG, PNG or WebP image.");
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
        if (form.year !== null && (form.year < 1900 || form.year > 2100)) return toast.error("Enter the year as four digits, for example 2019.");
        if (form.is_published && !form.type_id) return toast.error("Choose a report type before publishing: reports without a type are not shown.");
        try {
            const oldCover = base.cover_attachment_id;
            const result = id ? await updateReport({ id, data: form }).unwrap() : await createReport(form).unwrap();
            freshPdf.current = null;
            freshCover.current = null;
            if (oldCover && oldCover !== form.cover_attachment_id) deleteAttachment(oldCover).catch(() => undefined);
            toast.success(form.is_published ? "Saved. It's live on the reports page." : "Saved as a draft. It's not on the website yet.");
            if (!id) router.replace(`/admin/reports/${result.report_id}`);
        } catch (e) {
            toast.error(errorText(e, "Could not save. Please try again."));
        }
    };

    return (
        <div className="mx-auto max-w-[1280px] space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <Link href="/admin/reports" className="inline-flex items-center gap-1 text-sm font-semibold text-[#5B6672] hover:text-[#1C1F3F]">
                        <ArrowLeft className="h-4 w-4" aria-hidden /> Reports
                    </Link>
                    <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-extrabold text-[#1C1F3F]">
                        {id ? saved?.title : "Add report"}
                        {dirty ? <span className="rounded-full bg-[#FDF1DC] px-2 py-0.5 text-xs font-bold text-[#7A3E00]">Unsaved changes</span> : null}
                    </h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {id && saved?.is_published && saved.type_id ? (
                        <Link
                            href={`/products/reports/${saved.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-lg border border-[#D5D9DF] bg-white px-3.5 py-2 text-sm font-bold text-[#9A6B1F] hover:text-[#7A5418]"
                        >
                            View page <ExternalLink className="h-4 w-4" aria-hidden />
                        </Link>
                    ) : null}
                    <ComponentGuard
                        anyPermissions={[id ? "REPORTS:UPDATE" : "REPORTS:CREATE"]}
                        fallback={<span className="text-sm text-[#5B6672]">You can view this report but not save changes.</span>}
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
                    <Panel title="Report" hint="Shown in the list and on the report's page. Leave Amharic empty to show the English text; leave a field empty to hide it.">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field id="title" label="Title (English)">
                                <Input id="title" value={form.title} onChange={(e) => set("title", e.target.value)} />
                            </Field>
                            <Field id="title-am" label="Title (Amharic)">
                                <Input id="title-am" lang="am" value={form.title_am} onChange={(e) => set("title_am", e.target.value)} />
                            </Field>
                            <Field id="type" label="Report type" hint="Without a type the report is hidden from the website.">
                                <select id="type" className={select} value={form.type_id} onChange={(e) => set("type_id", e.target.value)}>
                                    <option value="">No type</option>
                                    {types.map((ty) => (
                                        <option key={ty.type_id} value={ty.type_id}>
                                            {ty.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field id="number" label="Report number" hint="As printed on the report.">
                                <Input id="number" value={form.report_number} onChange={(e) => set("report_number", e.target.value)} />
                            </Field>
                            <Field id="area" label="Area (English)" hint="The project area, for example a town, district or map sheet.">
                                <Input id="area" value={form.area} onChange={(e) => set("area", e.target.value)} />
                            </Field>
                            <Field id="area-am" label="Area (Amharic)">
                                <Input id="area-am" lang="am" value={form.area_am} onChange={(e) => set("area_am", e.target.value)} />
                            </Field>
                            <Field id="region" label="Region" hint="Used for the Region filter. Pick an existing one or type a new one.">
                                <Input id="region" list="report-regions" value={form.region} onChange={(e) => set("region", e.target.value)} />
                                <datalist id="report-regions">
                                    {regions.map((r) => (
                                        <option key={r.name} value={r.name} />
                                    ))}
                                </datalist>
                            </Field>
                            <Field id="year" label="Year" hint="The year the report was completed. Sorts the list.">
                                <Input id="year" type="number" min={1900} max={2100} inputMode="numeric" value={form.year ?? ""} onChange={(e) => set("year", toNumber(e.target.value))} />
                            </Field>
                            <Field id="authors" label="Authors" hint="As they should appear in the citation, for example: Alemu, T. and Bekele, S.">
                                <Input id="authors" value={form.authors} onChange={(e) => set("authors", e.target.value)} />
                            </Field>
                            <Field id="pages" label="Pages">
                                <Input id="pages" type="number" min={1} inputMode="numeric" value={form.pages ?? ""} onChange={(e) => set("pages", toNumber(e.target.value) || null)} />
                            </Field>
                        </div>
                    </Panel>

                    <Panel title="Abstract and contents" hint="The list shows the start of the abstract; the report's page shows all of it. Leave a blank line between paragraphs.">
                        <Field id="abstract" label="Abstract (English)">
                            <Textarea id="abstract" rows={8} value={form.abstract} onChange={(e) => set("abstract", e.target.value)} />
                        </Field>
                        <Field id="abstract-am" label="Abstract (Amharic)">
                            <Textarea id="abstract-am" lang="am" rows={6} value={form.abstract_am} onChange={(e) => set("abstract_am", e.target.value)} />
                        </Field>
                        <Field id="contents" label="Contents" hint="Optional. One chapter heading per line, for example: 1. Introduction">
                            <Textarea id="contents" rows={6} value={form.contents} onChange={(e) => set("contents", e.target.value)} />
                        </Field>
                    </Panel>

                    <Panel title="PDF and access" hint="Optional. Without a PDF the report's page says it isn't online yet.">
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
                            <input
                                ref={pdfInput}
                                type="file"
                                accept="application/pdf"
                                hidden
                                onChange={(e) => {
                                    onPdf(e.target.files);
                                    e.target.value = "";
                                }}
                            />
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
                                        setForm((f) => ({ ...f, pdf_file: "", pdf_name: "", pdf_size: null }));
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
                                    ["open_access", "Read and download", "Visitors read the report in their browser and can download the PDF."],
                                    ["online_only", "Read only", "Visitors read the report in their browser; no download button."],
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
                                <span className="block text-[13px] text-[#5B6672]">{form.is_published ? "Shown on the reports page once saved." : "A draft: only admins can see it."}</span>
                            </span>
                        </label>
                    </Panel>

                    <Panel title="Cover" hint="Optional: a scan of the report's first page. Without one, a first page is drawn from the title and report number.">
                        <div className="mx-auto w-48 rounded-xl bg-slate-100 p-4">
                            <ReportCover title={form.title || "Report title"} number={form.report_number || null} year={form.year} coverPath={coverPath} lang="en" />
                        </div>
                        <input
                            ref={coverInput}
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) => {
                                onCover(e.target.files);
                                e.target.value = "";
                            }}
                        />
                        <div className="flex flex-wrap justify-center gap-2">
                            <Button type="button" variant="outline" size="sm" disabled={coverUploading} onClick={() => coverInput.current?.click()} className="text-[#7A5418]">
                                {coverUploading ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-1 h-4 w-4" />}
                                {coverPath ? "Replace image" : "Upload image"}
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
