"use client";

import { useMemo, useState } from "react";
import { Check, ExternalLink, Loader2, Pencil, Plus, ScrollText, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import {
    useCreateReportTypeMutation,
    useDeleteReportMutation,
    useDeleteReportTypeMutation,
    useGetAdminReportsQuery,
    useGetReportFiltersQuery,
    useUpdateReportTypeMutation,
} from "@/redux/api/reportApi";
import type { AdminReport, ReportColor, ReportType, ReportTypePayload } from "@/redux/types/report";
import { REPORT_COLORS } from "@/components/pages/reports/reportUi";

const errorText = (e: unknown, fallback: string) => (e as { data?: { message?: string } })?.data?.message || fallback;
const dateText = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const COLOR_LABELS: Record<ReportColor, string> = { gold: "Gold", indigo: "Indigo", earth: "Brown", dark: "Dark brown", slate: "Grey" };

type Confirm = { kind: "report"; item: AdminReport } | { kind: "type"; item: ReportType } | null;

/** Admin → Reports: every report (drafts included) and the report types used in the type list. */
export default function ReportsAdmin() {
    const { data: items = [], isLoading, isError } = useGetAdminReportsQuery();
    const [deleteReport, { isLoading: deleting }] = useDeleteReportMutation();
    const [deleteType, { isLoading: deletingType }] = useDeleteReportTypeMutation();
    const [query, setQuery] = useState("");
    const [confirm, setConfirm] = useState<Confirm>(null);

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return items;
        return items.filter((r) =>
            [r.title, r.title_am, r.area, r.region, r.report_number, r.authors, r.type?.name, r.year ? String(r.year) : null].some((v) => v?.toLowerCase().includes(q)),
        );
    }, [items, query]);

    const runDelete = async () => {
        if (!confirm) return;
        try {
            if (confirm.kind === "report") {
                await deleteReport(confirm.item.report_id).unwrap();
                toast.success("Report deleted. It's no longer on the website.");
            } else {
                await deleteType(confirm.item.type_id).unwrap();
                toast.success("Report type deleted. Its reports now have no type and are hidden until you give them one.");
            }
            setConfirm(null);
        } catch (e) {
            toast.error(errorText(e, "Could not delete. Please try again."));
        }
    };

    return (
        <div className="mx-auto max-w-[1280px] space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-[#1C1F3F]">Reports</h1>
                    <p className="mt-1 text-[15px] text-[#5B6672]">
                        Reports on the page at /products/reports. Each one has its own page with the abstract and the PDF. Drafts stay hidden until you publish them.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href="/products/reports"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D5D9DF] bg-white px-3.5 py-2 text-sm font-bold text-[#9A6B1F] hover:text-[#7A5418]"
                    >
                        View page <ExternalLink className="h-4 w-4" aria-hidden />
                    </Link>
                    <ComponentGuard anyPermissions={["REPORTS:CREATE"]}>
                        <Button asChild className="bg-[#9A6B1F] text-white hover:bg-[#7A5418]">
                            <Link href="/admin/reports/new">
                                <Plus className="mr-1 h-4 w-4" /> Add report
                            </Link>
                        </Button>
                    </ComponentGuard>
                </div>
            </div>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
                <section className="rounded-xl border border-[#E6E8EC] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F3] px-5 py-4">
                        <h2 className="text-lg font-bold text-[#1C1F3F]">
                            Reports <span className="text-sm font-semibold text-[#5B6672]">({items.length})</span>
                        </h2>
                        <div className="relative w-full max-w-xs">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A94A0]" aria-hidden />
                            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a report" aria-label="Find a report" className="pl-9" />
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center py-16">
                            <Loader2 className="h-6 w-6 animate-spin text-[#9A6B1F]" />
                        </div>
                    ) : isError ? (
                        <p className="px-5 py-12 text-center text-[#5B6672]">Could not load the reports. Refresh to try again.</p>
                    ) : items.length === 0 ? (
                        <div className="px-6 py-14 text-center">
                            <ScrollText className="mx-auto h-9 w-9 text-[#9A6B1F]" aria-hidden />
                            <p className="mt-3 text-[15px] text-[#3D4752]">No reports yet. Add the first one.</p>
                        </div>
                    ) : shown.length === 0 ? (
                        <p className="px-5 py-12 text-center text-[#5B6672]">No report matches &ldquo;{query}&rdquo;.</p>
                    ) : (
                        <ul className="divide-y divide-[#EEF0F3]">
                            {shown.map((r) => (
                                <li key={r.report_id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                                    <div className="min-w-[220px] flex-1">
                                        <p className="font-bold leading-snug text-[#1F2933]">{r.title}</p>
                                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#5B6672]">
                                            <span>{r.type?.name ?? <span className="font-semibold text-[#B42318]">No type (hidden)</span>}</span>
                                            {r.year ? <span>{r.year}</span> : null}
                                            {r.report_number ? <span>No. {r.report_number}</span> : null}
                                            {r.pdf_file ? (
                                                <span>{r.access_mode === "open_access" ? "PDF, downloadable" : "PDF, read only"}</span>
                                            ) : (
                                                <span className="font-semibold text-[#7A3E00]">No PDF yet</span>
                                            )}
                                            <span>
                                                Saved {dateText(r.updated_at)}
                                                {r.editor?.full_name ? ` by ${r.editor.full_name}` : ""}
                                            </span>
                                        </p>
                                    </div>
                                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${r.is_published ? "bg-[#E7F6EC] text-[#1E6B3A]" : "bg-[#F1F3F5] text-[#5B6672]"}`}>
                                        {r.is_published ? "Published" : "Draft"}
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <Button asChild variant="outline" size="sm" className="text-[#7A5418]">
                                            <Link href={`/admin/reports/${r.report_id}`} aria-label={`Edit ${r.title}`}>
                                                <Pencil className="mr-1 h-4 w-4" /> Edit
                                            </Link>
                                        </Button>
                                        <ComponentGuard anyPermissions={["REPORTS:DELETE"]}>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="h-9 w-9 text-[#B42318] hover:text-[#B42318]"
                                                aria-label={`Delete ${r.title}`}
                                                onClick={() => setConfirm({ kind: "report", item: r })}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </ComponentGuard>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <TypesPanel onDelete={(item) => setConfirm({ kind: "type", item })} />
            </div>

            <Dialog open={!!confirm} onOpenChange={(open) => !open && setConfirm(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{confirm?.kind === "type" ? "Delete this report type?" : "Delete this report?"}</DialogTitle>
                        <DialogDescription>
                            {confirm?.kind === "type"
                                ? `"${confirm.item.name}" will be removed from the type list. Its reports are kept but hidden from the page until you give them another type.`
                                : confirm
                                  ? `"${confirm.item.title}", its page and its PDF will be removed from the website. This can't be undone.`
                                  : null}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirm(null)}>
                            Keep it
                        </Button>
                        <Button onClick={runDelete} disabled={deleting || deletingType} className="bg-[#B42318] text-white hover:bg-[#8F1C13]">
                            {deleting || deletingType ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Trash2 className="mr-1 h-4 w-4" />}
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

const blankType = (order: number): ReportTypePayload => ({ name: "", name_am: "", description: "", description_am: "", color: "gold", sort_order: order });

/** The report types in the page's type list: add, rename, describe, colour, reorder and delete. */
function TypesPanel({ onDelete }: { onDelete: (item: ReportType) => void }) {
    const { data } = useGetReportFiltersQuery();
    const types = data?.data ?? [];
    const [createType, { isLoading: adding }] = useCreateReportTypeMutation();
    const [updateType, { isLoading: saving }] = useUpdateReportTypeMutation();
    const [editing, setEditing] = useState<string | null>(null); // a type id, or "new"
    const [form, setForm] = useState<ReportTypePayload>(blankType(0));

    const startEdit = (ty: ReportType) => {
        setEditing(ty.type_id);
        setForm({
            name: ty.name,
            name_am: ty.name_am ?? "",
            description: ty.description ?? "",
            description_am: ty.description_am ?? "",
            color: ty.color,
            sort_order: ty.sort_order,
        });
    };
    const startNew = () => {
        setEditing("new");
        setForm(blankType(types.reduce((m, ty) => Math.max(m, ty.sort_order), 0) + 1));
    };
    const save = async () => {
        if (!form.name.trim()) return toast.error("Give the report type a name.");
        const body = { ...form, name: form.name.trim(), name_am: form.name_am.trim(), description: form.description.trim(), description_am: form.description_am.trim() };
        try {
            if (editing === "new") await createType(body).unwrap();
            else if (editing) await updateType({ id: editing, data: body }).unwrap();
            setEditing(null);
            toast.success(editing === "new" ? "Report type added." : "Report type saved.");
        } catch (e) {
            toast.error(errorText(e, "Could not save the report type."));
        }
    };

    const editor = (
        <div className="space-y-2 px-5 py-4">
            <Input aria-label="Name (English)" placeholder="Name, e.g. Exploration reports" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input aria-label="Name (Amharic)" lang="am" placeholder="Amharic name (optional)" value={form.name_am} onChange={(e) => setForm({ ...form, name_am: e.target.value })} />
            <Textarea aria-label="Description (English)" rows={2} placeholder="One line on what these reports cover" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <Textarea aria-label="Description (Amharic)" lang="am" rows={2} placeholder="Amharic description (optional)" value={form.description_am} onChange={(e) => setForm({ ...form, description_am: e.target.value })} />
            <fieldset>
                <legend className="mb-1.5 text-sm text-[#3D4752]">Tag colour</legend>
                <div className="flex flex-wrap gap-2">
                    {(Object.keys(REPORT_COLORS) as ReportColor[]).map((c) => (
                        <label key={c} className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-xs ${form.color === c ? "border-[#9A6B1F] bg-[#FAF3E3]" : "border-[#E6E8EC]"}`}>
                            <input type="radio" name="type-color" className="sr-only" checked={form.color === c} onChange={() => setForm({ ...form, color: c })} />
                            <span aria-hidden className="h-3 w-3 rounded-sm" style={{ background: REPORT_COLORS[c] }} />
                            {COLOR_LABELS[c]}
                        </label>
                    ))}
                </div>
            </fieldset>
            <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-sm text-[#3D4752]">
                    Order
                    <Input type="number" min={0} className="w-20" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) || 0 })} />
                </label>
                <span className="flex-1" />
                <Button type="button" variant="ghost" size="icon" className="h-9 w-9" aria-label="Cancel" onClick={() => setEditing(null)}>
                    <X className="h-4 w-4" />
                </Button>
                <Button type="button" size="icon" className="h-9 w-9 bg-[#9A6B1F] text-white hover:bg-[#7A5418]" aria-label="Save report type" disabled={saving || adding} onClick={save}>
                    {saving || adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                </Button>
            </div>
        </div>
    );

    return (
        <section className="rounded-xl border border-[#E6E8EC] bg-white">
            <div className="border-b border-[#EEF0F3] px-5 py-4">
                <h2 className="text-lg font-bold text-[#1C1F3F]">Report types</h2>
                <p className="mt-0.5 text-[13px] text-[#5B6672]">
                    The type list on the page, in this order. A type shows only when it has published reports; the number counts them.
                </p>
            </div>
            <ul className="divide-y divide-[#EEF0F3]">
                {types.map((ty) =>
                    editing === ty.type_id ? (
                        <li key={ty.type_id}>{editor}</li>
                    ) : (
                        <li key={ty.type_id} className="flex items-center gap-3 px-5 py-3">
                            <span aria-hidden className="h-3 w-3 flex-none rounded-sm" style={{ background: REPORT_COLORS[ty.color] ?? REPORT_COLORS.gold }} />
                            <span className="min-w-0 flex-1">
                                <span className="block text-[15px] font-semibold text-[#1F2933]">{ty.name}</span>
                                {ty.name_am ? (
                                    <span className="block text-[13px] text-[#5B6672]" lang="am">
                                        {ty.name_am}
                                    </span>
                                ) : null}
                            </span>
                            <span className="text-xs tabular-nums text-[#5B6672]">{ty.report_count ?? 0}</span>
                            <ComponentGuard anyPermissions={["REPORTS:UPDATE"]}>
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Edit ${ty.name}`} onClick={() => startEdit(ty)}>
                                    <Pencil className="h-4 w-4" />
                                </Button>
                            </ComponentGuard>
                            <ComponentGuard anyPermissions={["REPORTS:DELETE"]}>
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-[#B42318] hover:text-[#B42318]" aria-label={`Delete ${ty.name}`} onClick={() => onDelete(ty)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </ComponentGuard>
                        </li>
                    ),
                )}
                {editing === "new" ? <li>{editor}</li> : null}
            </ul>
            {editing !== "new" ? (
                <ComponentGuard anyPermissions={["REPORTS:UPDATE"]}>
                    <div className="border-t border-[#EEF0F3] px-5 py-4">
                        <Button type="button" variant="outline" onClick={startNew} className="text-[#7A5418]">
                            <Plus className="mr-1 h-4 w-4" /> Add report type
                        </Button>
                    </div>
                </ComponentGuard>
            ) : null}
        </section>
    );
}
