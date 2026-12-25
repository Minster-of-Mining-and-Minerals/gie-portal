"use client";

import { useMemo, useState } from "react";
import { Check, ExternalLink, Loader2, Map as MapIcon, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import {
    useCreateMapTypeMutation,
    useDeleteMapMutation,
    useDeleteMapTypeMutation,
    useGetAdminMapsQuery,
    useGetMapTypesQuery,
    useUpdateMapTypeMutation,
} from "@/redux/api/geoMapApi";
import type { AdminGeoMap, MapStyle, MapType, MapTypePayload } from "@/redux/types/geoMap";
import MapThumb, { DrawnSheet, hashSeed } from "@/components/pages/geological-maps/MapThumb";

const errorText = (e: unknown, fallback: string) => (e as { data?: { message?: string } })?.data?.message || fallback;
const dateText = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const select =
    "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export const STYLE_LABELS: Record<MapStyle, string> = {
    geology: "Geology (coloured rock units)",
    hydro: "Groundwater (blues)",
    hazard: "Hazard (oranges, fault lines)",
    geophys: "Geophysics (colour bands)",
    geochem: "Geochemistry (dots)",
    mineral: "Minerals (symbols)",
};

type Confirm = { kind: "map"; item: AdminGeoMap } | { kind: "type"; item: MapType } | null;

/** Admin → Geological maps: every map (drafts included) and the map types used as tabs. */
export default function MapsAdmin() {
    const { data: items = [], isLoading, isError } = useGetAdminMapsQuery();
    const [deleteMap, { isLoading: deleting }] = useDeleteMapMutation();
    const [deleteType, { isLoading: deletingType }] = useDeleteMapTypeMutation();
    const [query, setQuery] = useState("");
    const [confirm, setConfirm] = useState<Confirm>(null);

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return items;
        return items.filter((m) => [m.title, m.title_am, m.scale, m.coverage, m.type?.name].some((v) => v?.toLowerCase().includes(q)));
    }, [items, query]);

    const runDelete = async () => {
        if (!confirm) return;
        try {
            if (confirm.kind === "map") {
                await deleteMap(confirm.item.map_id).unwrap();
                toast.success("Map deleted. It's no longer on the website.");
            } else {
                await deleteType(confirm.item.type_id).unwrap();
                toast.success("Map type deleted. Its maps now have no type and are hidden until you give them one.");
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
                    <h1 className="text-2xl font-extrabold text-[#1C1F3F]">Geological Maps</h1>
                    <p className="mt-1 text-[15px] text-[#5B6672]">
                        Maps on the page at /products/geological-maps, one tab per map type. Drafts stay hidden until you publish them.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href="/products/geological-maps"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D5D9DF] bg-white px-3.5 py-2 text-sm font-bold text-[#9A6B1F] hover:text-[#7A5418]"
                    >
                        View page <ExternalLink className="h-4 w-4" aria-hidden />
                    </Link>
                    <ComponentGuard anyPermissions={["MAPS:CREATE"]}>
                        <Button asChild className="bg-[#9A6B1F] text-white hover:bg-[#7A5418]">
                            <Link href="/admin/maps/new">
                                <Plus className="mr-1 h-4 w-4" /> Add map
                            </Link>
                        </Button>
                    </ComponentGuard>
                </div>
            </div>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
                <section className="rounded-xl border border-[#E6E8EC] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F3] px-5 py-4">
                        <h2 className="text-lg font-bold text-[#1C1F3F]">
                            Maps <span className="text-sm font-semibold text-[#5B6672]">({items.length})</span>
                        </h2>
                        <div className="relative w-full max-w-xs">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A94A0]" aria-hidden />
                            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a map" aria-label="Find a map" className="pl-9" />
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center py-16">
                            <Loader2 className="h-6 w-6 animate-spin text-[#9A6B1F]" />
                        </div>
                    ) : isError ? (
                        <p className="px-5 py-12 text-center text-[#5B6672]">Could not load the maps. Refresh to try again.</p>
                    ) : items.length === 0 ? (
                        <div className="px-6 py-14 text-center">
                            <MapIcon className="mx-auto h-9 w-9 text-[#9A6B1F]" aria-hidden />
                            <p className="mt-3 text-[15px] text-[#3D4752]">No maps yet. Add the first one.</p>
                        </div>
                    ) : shown.length === 0 ? (
                        <p className="px-5 py-12 text-center text-[#5B6672]">No map matches &ldquo;{query}&rdquo;.</p>
                    ) : (
                        <ul className="divide-y divide-[#EEF0F3]">
                            {shown.map((m) => (
                                <li key={m.map_id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                                    <span className="w-16 flex-none">
                                        <MapThumb slug={m.slug} style={m.type?.style ?? "geology"} thumbPath={m.thumb_path} sizes="64px" />
                                    </span>
                                    <div className="min-w-[220px] flex-1">
                                        <p className="font-bold leading-snug text-[#1F2933]">{m.title}</p>
                                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#5B6672]">
                                            <span>{m.type?.name ?? <span className="font-semibold text-[#B42318]">No type (hidden)</span>}</span>
                                            {m.scale ? <span>{m.scale}</span> : null}
                                            {m.pdf_file ? (
                                                <span>{m.access_mode === "open_access" ? "PDF, downloadable" : "PDF, view only"}</span>
                                            ) : (
                                                <span className="font-semibold text-[#7A3E00]">No PDF yet</span>
                                            )}
                                            {m.is_sheet_index ? <span className="font-semibold text-[#9A6B1F]">Sheet index</span> : null}
                                            <span>Saved {dateText(m.updated_at)}{m.editor?.full_name ? ` by ${m.editor.full_name}` : ""}</span>
                                        </p>
                                    </div>
                                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${m.is_published ? "bg-[#E7F6EC] text-[#1E6B3A]" : "bg-[#F1F3F5] text-[#5B6672]"}`}>
                                        {m.is_published ? "Published" : "Draft"}
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <Button asChild variant="outline" size="sm" className="text-[#7A5418]">
                                            <Link href={`/admin/maps/${m.map_id}`} aria-label={`Edit ${m.title}`}>
                                                <Pencil className="mr-1 h-4 w-4" /> Edit
                                            </Link>
                                        </Button>
                                        <ComponentGuard anyPermissions={["MAPS:DELETE"]}>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="h-9 w-9 text-[#B42318] hover:text-[#B42318]"
                                                aria-label={`Delete ${m.title}`}
                                                onClick={() => setConfirm({ kind: "map", item: m })}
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
                        <DialogTitle>{confirm?.kind === "type" ? "Delete this map type?" : "Delete this map?"}</DialogTitle>
                        <DialogDescription>
                            {confirm?.kind === "type"
                                ? `The "${confirm.item.name}" tab will be removed. Its maps are kept but hidden from the page until you give them another type.`
                                : confirm
                                  ? `"${confirm.item.title}" and its PDF will be removed from the website. This can't be undone.`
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

const blankType = (order: number): MapTypePayload => ({ name: "", name_am: "", description: "", description_am: "", style: "geology", sort_order: order });

/** The map types shown as tabs: add, rename, describe, reorder and delete. */
function TypesPanel({ onDelete }: { onDelete: (item: MapType) => void }) {
    const { data } = useGetMapTypesQuery();
    const types = data?.data ?? [];
    const [createType, { isLoading: adding }] = useCreateMapTypeMutation();
    const [updateType, { isLoading: saving }] = useUpdateMapTypeMutation();
    const [editing, setEditing] = useState<string | null>(null); // a type id, or "new"
    const [form, setForm] = useState<MapTypePayload>(blankType(0));

    const startEdit = (ty: MapType) => {
        setEditing(ty.type_id);
        setForm({
            name: ty.name,
            name_am: ty.name_am ?? "",
            description: ty.description ?? "",
            description_am: ty.description_am ?? "",
            style: ty.style,
            sort_order: ty.sort_order,
        });
    };
    const startNew = () => {
        setEditing("new");
        setForm(blankType(types.reduce((m, ty) => Math.max(m, ty.sort_order), 0) + 1));
    };
    const save = async () => {
        if (!form.name.trim()) return toast.error("Give the map type a name.");
        const data = { ...form, name: form.name.trim(), name_am: form.name_am.trim(), description: form.description.trim(), description_am: form.description_am.trim() };
        try {
            if (editing === "new") await createType(data).unwrap();
            else if (editing) await updateType({ id: editing, data }).unwrap();
            setEditing(null);
            toast.success(editing === "new" ? "Map type added." : "Map type saved.");
        } catch (e) {
            toast.error(errorText(e, "Could not save the map type."));
        }
    };

    const editor = (
        <div className="space-y-2 px-5 py-4">
            <Input aria-label="Name (English)" placeholder="Name, e.g. Geological maps" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input aria-label="Name (Amharic)" lang="am" placeholder="Amharic name (optional)" value={form.name_am} onChange={(e) => setForm({ ...form, name_am: e.target.value })} />
            <Textarea aria-label="Description (English)" rows={2} placeholder="One line on what these maps show" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <Textarea aria-label="Description (Amharic)" lang="am" rows={2} placeholder="Amharic description (optional)" value={form.description_am} onChange={(e) => setForm({ ...form, description_am: e.target.value })} />
            <label className="block space-y-1 text-sm text-[#3D4752]">
                <span>Drawn preview style (used when a map has no preview image)</span>
                <select className={select} value={form.style} onChange={(e) => setForm({ ...form, style: e.target.value as MapStyle })}>
                    {(Object.keys(STYLE_LABELS) as MapStyle[]).map((s) => (
                        <option key={s} value={s}>
                            {STYLE_LABELS[s]}
                        </option>
                    ))}
                </select>
            </label>
            <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-sm text-[#3D4752]">
                    Order
                    <Input type="number" min={0} className="w-20" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) || 0 })} />
                </label>
                <span className="flex-1" />
                <Button type="button" variant="ghost" size="icon" className="h-9 w-9" aria-label="Cancel" onClick={() => setEditing(null)}>
                    <X className="h-4 w-4" />
                </Button>
                <Button type="button" size="icon" className="h-9 w-9 bg-[#9A6B1F] text-white hover:bg-[#7A5418]" aria-label="Save map type" disabled={saving || adding} onClick={save}>
                    {saving || adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                </Button>
            </div>
        </div>
    );

    return (
        <section className="rounded-xl border border-[#E6E8EC] bg-white">
            <div className="border-b border-[#EEF0F3] px-5 py-4">
                <h2 className="text-lg font-bold text-[#1C1F3F]">Map types</h2>
                <p className="mt-0.5 text-[13px] text-[#5B6672]">
                    The tabs on the page, in this order. A type shows only when it has published maps; the number counts them.
                </p>
            </div>
            <ul className="divide-y divide-[#EEF0F3]">
                {types.map((ty) =>
                    editing === ty.type_id ? (
                        <li key={ty.type_id}>{editor}</li>
                    ) : (
                        <li key={ty.type_id} className="flex items-center gap-3 px-5 py-3">
                            <span className="h-7 w-10 flex-none overflow-hidden rounded">
                                <DrawnSheet style={ty.style} seed={hashSeed(ty.slug)} id={`admin-${ty.slug}`} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[15px] font-semibold text-[#1F2933]">{ty.name}</span>
                                {ty.name_am ? <span className="block text-[13px] text-[#5B6672]" lang="am">{ty.name_am}</span> : null}
                            </span>
                            <span className="text-xs tabular-nums text-[#5B6672]">{ty.map_count ?? 0}</span>
                            <ComponentGuard anyPermissions={["MAPS:UPDATE"]}>
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Edit ${ty.name}`} onClick={() => startEdit(ty)}>
                                    <Pencil className="h-4 w-4" />
                                </Button>
                            </ComponentGuard>
                            <ComponentGuard anyPermissions={["MAPS:DELETE"]}>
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
                <ComponentGuard anyPermissions={["MAPS:UPDATE"]}>
                    <div className="border-t border-[#EEF0F3] px-5 py-4">
                        <Button type="button" variant="outline" onClick={startNew} className="text-[#7A5418]">
                            <Plus className="mr-1 h-4 w-4" /> Add map type
                        </Button>
                    </div>
                </ComponentGuard>
            ) : null}
        </section>
    );
}
