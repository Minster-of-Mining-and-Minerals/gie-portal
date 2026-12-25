"use client";

import { useMemo, useState } from "react";
import { BookOpen, Check, Download, ExternalLink, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import {
    useCreatePublicationCategoryMutation,
    useDeletePublicationCategoryMutation,
    useDeletePublicationMutation,
    useGetAdminPublicationsQuery,
    useGetPublicationCategoriesQuery,
    useUpdatePublicationCategoryMutation,
} from "@/redux/api/publicationApi";
import type { AdminPublication, PublicationCategory } from "@/redux/types/publication";
import PublicationCover from "@/components/pages/publications/PublicationCover";

const errorText = (e: unknown, fallback: string) => (e as { data?: { message?: string } })?.data?.message || fallback;
const dateText = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

type Confirm = { kind: "publication"; item: AdminPublication } | { kind: "series"; item: PublicationCategory } | null;

/** Admin → Publications: every title (drafts included) and the series they belong to. */
export default function PublicationsAdmin() {
    const { data: items = [], isLoading, isError } = useGetAdminPublicationsQuery();
    const [deletePublication, { isLoading: deleting }] = useDeletePublicationMutation();
    const [deleteSeries, { isLoading: deletingSeries }] = useDeletePublicationCategoryMutation();
    const [query, setQuery] = useState("");
    const [confirm, setConfirm] = useState<Confirm>(null);

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return items;
        return items.filter((p) => [p.title, p.title_am, p.authors, p.reference_number, p.category?.name].some((v) => v?.toLowerCase().includes(q)));
    }, [items, query]);

    const runDelete = async () => {
        if (!confirm) return;
        try {
            if (confirm.kind === "publication") {
                await deletePublication(confirm.item.publication_id).unwrap();
                toast.success("Publication deleted. It's no longer on the website.");
            } else {
                await deleteSeries(confirm.item.category_id).unwrap();
                toast.success("Series deleted. Its titles now have no series.");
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
                    <h1 className="text-2xl font-extrabold text-[#1C1F3F]">Publications</h1>
                    <p className="mt-1 text-[15px] text-[#5B6672]">
                        Titles in the library at /products/publications. Drafts stay hidden until you publish them.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href="/products/publications"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D5D9DF] bg-white px-3.5 py-2 text-sm font-bold text-[#9A6B1F] hover:text-[#7A5418]"
                    >
                        View page <ExternalLink className="h-4 w-4" aria-hidden />
                    </Link>
                    <ComponentGuard anyPermissions={["PUBLICATIONS:CREATE"]}>
                        <Button asChild className="bg-[#9A6B1F] text-white hover:bg-[#7A5418]">
                            <Link href="/admin/publications/new">
                                <Plus className="mr-1 h-4 w-4" /> Add publication
                            </Link>
                        </Button>
                    </ComponentGuard>
                </div>
            </div>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
                {/* Titles */}
                <section className="rounded-xl border border-[#E6E8EC] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F3] px-5 py-4">
                        <h2 className="text-lg font-bold text-[#1C1F3F]">
                            Titles <span className="text-sm font-semibold text-[#5B6672]">({items.length})</span>
                        </h2>
                        <div className="relative w-full max-w-xs">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A94A0]" aria-hidden />
                            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a title" aria-label="Find a title" className="pl-9" />
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center py-16">
                            <Loader2 className="h-6 w-6 animate-spin text-[#9A6B1F]" />
                        </div>
                    ) : isError ? (
                        <p className="px-5 py-12 text-center text-[#5B6672]">Could not load the publications. Refresh to try again.</p>
                    ) : items.length === 0 ? (
                        <div className="px-6 py-14 text-center">
                            <BookOpen className="mx-auto h-9 w-9 text-[#9A6B1F]" aria-hidden />
                            <p className="mt-3 text-[15px] text-[#3D4752]">No publications yet. Add the first title with its PDF.</p>
                            <ComponentGuard anyPermissions={["PUBLICATIONS:CREATE"]}>
                                <Button asChild className="mt-4 bg-[#9A6B1F] text-white hover:bg-[#7A5418]">
                                    <Link href="/admin/publications/new">
                                        <Plus className="mr-1 h-4 w-4" /> Add publication
                                    </Link>
                                </Button>
                            </ComponentGuard>
                        </div>
                    ) : shown.length === 0 ? (
                        <p className="px-5 py-12 text-center text-[#5B6672]">No title matches &ldquo;{query}&rdquo;.</p>
                    ) : (
                        <ul className="divide-y divide-[#EEF0F3]">
                            {shown.map((p) => (
                                <li key={p.publication_id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                                    <span className="w-11 flex-none">
                                        <PublicationCover variant="thumb" title={p.title} seriesOrder={p.category?.sort_order} coverPath={p.cover_path} />
                                    </span>
                                    <div className="min-w-[220px] flex-1">
                                        <p className="font-bold leading-snug text-[#1F2933]">{p.title}</p>
                                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#5B6672]">
                                            <span>{p.category?.name ?? "No series"}</span>
                                            {p.year ? <span>{p.year}</span> : null}
                                            <span className="inline-flex items-center gap-1">
                                                {p.access_mode === "open_access" ? <Download className="h-3.5 w-3.5" aria-hidden /> : <BookOpen className="h-3.5 w-3.5" aria-hidden />}
                                                {p.access_mode === "open_access" ? "Open access" : "Read online only"}
                                            </span>
                                            {!p.pdf_file ? <span className="font-semibold text-[#B42318]">No PDF</span> : null}
                                            <span>Saved {dateText(p.updated_at)}{p.editor?.full_name ? ` by ${p.editor.full_name}` : ""}</span>
                                        </p>
                                    </div>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                            p.is_published ? "bg-[#E7F6EC] text-[#1E6B3A]" : "bg-[#F1F3F5] text-[#5B6672]"
                                        }`}
                                    >
                                        {p.is_published ? "Published" : "Draft"}
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <Button asChild variant="outline" size="sm" className="text-[#7A5418]">
                                            <Link href={`/admin/publications/${p.publication_id}`} aria-label={`Edit ${p.title}`}>
                                                <Pencil className="mr-1 h-4 w-4" /> Edit
                                            </Link>
                                        </Button>
                                        <ComponentGuard anyPermissions={["PUBLICATIONS:DELETE"]}>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="h-9 w-9 text-[#B42318] hover:text-[#B42318]"
                                                aria-label={`Delete ${p.title}`}
                                                onClick={() => setConfirm({ kind: "publication", item: p })}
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

                <SeriesPanel onDelete={(item) => setConfirm({ kind: "series", item })} />
            </div>

            <Dialog open={!!confirm} onOpenChange={(open) => !open && setConfirm(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{confirm?.kind === "series" ? "Delete this series?" : "Delete this publication?"}</DialogTitle>
                        <DialogDescription>
                            {confirm?.kind === "series"
                                ? `"${confirm.item.name}" will be removed. Its titles stay in the library without a series.`
                                : confirm
                                  ? `"${confirm.item.title}" and its PDF will be removed from the website. This can't be undone.`
                                  : null}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirm(null)}>
                            Keep it
                        </Button>
                        <Button onClick={runDelete} disabled={deleting || deletingSeries} className="bg-[#B42318] text-white hover:bg-[#8F1C13]">
                            {deleting || deletingSeries ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Trash2 className="mr-1 h-4 w-4" />}
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

/** The series titles are filed under: add, rename, reorder (by number) and delete. */
function SeriesPanel({ onDelete }: { onDelete: (item: PublicationCategory) => void }) {
    const { data } = useGetPublicationCategoriesQuery();
    const series = data?.data ?? [];
    const [createSeries, { isLoading: adding }] = useCreatePublicationCategoryMutation();
    const [updateSeries, { isLoading: saving }] = useUpdatePublicationCategoryMutation();
    const [editing, setEditing] = useState<string | null>(null);
    const [form, setForm] = useState({ name: "", name_am: "", sort_order: 0 });
    const [newName, setNewName] = useState("");

    const startEdit = (c: PublicationCategory) => {
        setEditing(c.category_id);
        setForm({ name: c.name, name_am: c.name_am ?? "", sort_order: c.sort_order });
    };
    const save = async () => {
        if (!editing || !form.name.trim()) return toast.error("Give the series a name.");
        try {
            await updateSeries({ id: editing, data: { ...form, name: form.name.trim(), name_am: form.name_am.trim() } }).unwrap();
            setEditing(null);
            toast.success("Series saved.");
        } catch (e) {
            toast.error(errorText(e, "Could not save the series."));
        }
    };
    const add = async () => {
        if (!newName.trim()) return;
        try {
            const next = series.reduce((m, c) => Math.max(m, c.sort_order), 0) + 1;
            await createSeries({ name: newName.trim(), name_am: "", sort_order: next }).unwrap();
            setNewName("");
            toast.success("Series added.");
        } catch (e) {
            toast.error(errorText(e, "Could not add the series."));
        }
    };

    return (
        <section className="rounded-xl border border-[#E6E8EC] bg-white">
            <div className="border-b border-[#EEF0F3] px-5 py-4">
                <h2 className="text-lg font-bold text-[#1C1F3F]">Series</h2>
                <p className="mt-0.5 text-[13px] text-[#5B6672]">The filter list on the page, in this order. The number counts published titles.</p>
            </div>
            <ul className="divide-y divide-[#EEF0F3]">
                {series.map((c) =>
                    editing === c.category_id ? (
                        <li key={c.category_id} className="space-y-2 px-5 py-3">
                            <Input aria-label="Name (English)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                            <Input aria-label="Name (Amharic)" lang="am" placeholder="Amharic name (optional)" value={form.name_am} onChange={(e) => setForm({ ...form, name_am: e.target.value })} />
                            <div className="flex items-center gap-2">
                                <label className="flex items-center gap-2 text-sm text-[#3D4752]">
                                    Order
                                    <Input type="number" min={0} className="w-20" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) || 0 })} />
                                </label>
                                <span className="flex-1" />
                                <Button type="button" variant="ghost" size="icon" className="h-9 w-9" aria-label="Cancel" onClick={() => setEditing(null)}>
                                    <X className="h-4 w-4" />
                                </Button>
                                <Button type="button" size="icon" className="h-9 w-9 bg-[#9A6B1F] text-white hover:bg-[#7A5418]" aria-label="Save series" disabled={saving} onClick={save}>
                                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                                </Button>
                            </div>
                        </li>
                    ) : (
                        <li key={c.category_id} className="flex items-center gap-3 px-5 py-3">
                            <span className="w-6 text-right text-xs font-bold text-[#8A94A0]">{c.sort_order}</span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[15px] font-semibold text-[#1F2933]">{c.name}</span>
                                {c.name_am ? <span className="block text-[13px] text-[#5B6672]" lang="am">{c.name_am}</span> : null}
                            </span>
                            <span className="text-xs tabular-nums text-[#5B6672]">{c.publication_count ?? 0}</span>
                            <ComponentGuard anyPermissions={["PUBLICATIONS:UPDATE"]}>
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Rename ${c.name}`} onClick={() => startEdit(c)}>
                                    <Pencil className="h-4 w-4" />
                                </Button>
                            </ComponentGuard>
                            <ComponentGuard anyPermissions={["PUBLICATIONS:DELETE"]}>
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-[#B42318] hover:text-[#B42318]" aria-label={`Delete ${c.name}`} onClick={() => onDelete(c)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </ComponentGuard>
                        </li>
                    ),
                )}
            </ul>
            <ComponentGuard anyPermissions={["PUBLICATIONS:UPDATE"]}>
                <form
                    className="flex gap-2 border-t border-[#EEF0F3] px-5 py-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        add();
                    }}
                >
                    <Input aria-label="New series name" placeholder="New series, e.g. Special publications" value={newName} onChange={(e) => setNewName(e.target.value)} />
                    <Button type="submit" variant="outline" disabled={adding || !newName.trim()} className="text-[#7A5418]">
                        {adding ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Plus className="mr-1 h-4 w-4" />} Add
                    </Button>
                </form>
            </ComponentGuard>
        </section>
    );
}
