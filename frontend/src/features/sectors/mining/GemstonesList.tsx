"use client";

import { useEffect, useMemo, useState, type DragEvent, type KeyboardEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, ExternalLink, Gem, GripVertical, Loader2, MapPin, MoreHorizontal, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useGetGamestonesQuery, useDeleteGamestoneMutation, useReorderGamestonesMutation } from "@/redux/api/gamestoneApi";
import type { Gamestone } from "@/redux/types/gamestone";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import { usePermissions } from "@/hooks/usePermissions";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import GemstoneCard from "@/components/pages/sector/GemstoneCard";
import GemstoneSubClassCard from "@/components/pages/sector/GemstoneSubClassCard";
import { getImageUrl } from "@/utils/fileUrl";
import GemstoneEditor from "./GemstoneEditor";
import { bySortOrder } from "./gemstoneOrder";

const PUBLIC_PAGE = "/mining/gemstones";
const TAGS_ON_CARD = 4; // GemstoneCard shows this many sub-class tags

type Family = { root: Gamestone; subs: Gamestone[] };
type Editing = { id: string; openSub?: string };

const plainText = (html?: string) =>
    (html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const yearOf = (iso?: string | null) => (iso ? new Date(iso).getFullYear() : null);
const editedOn = (iso?: string) => {
    if (!iso) return null;
    const d = new Date(iso);
    const sameYear = d.getFullYear() === new Date().getFullYear();
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
};
const matches = (g: Gamestone, q: string) => g.title?.toLowerCase().includes(q) || (g.location ?? "").toLowerCase().includes(q);

function Photo({ gem, className }: { gem: Gamestone; className: string }) {
    const url = gem.attachment?.file_path ? getImageUrl(gem.attachment, "thumb") : null;
    return url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className={`${className} object-cover`} />
    ) : (
        <span className={`${className} flex items-center justify-center bg-gradient-to-br from-amber-50 to-yellow-100`}>
            <Gem className="h-6 w-6 text-amber-300" aria-hidden />
        </span>
    );
}

/* ----------------------------------------------------------------
   Gemstones: one card per gemstone with its sub-classes as tiles,
   and a preview of the picked one as readers see it.
----------------------------------------------------------------- */
export default function GemstonesList({ openEditor = false }: { openEditor?: boolean } = {}) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { check } = usePermissions();
    const canEdit = check({ anyPermissions: ["MINING_GAMESTONES:UPDATE"] });

    const { data = [], isLoading } = useGetGamestonesQuery();
    const [deleteGamestone] = useDeleteGamestoneMutation();
    const [reorderGamestones] = useReorderGamestonesMutation();

    /* Editing happens in place of the list, next to a live preview */
    const [editing, setEditing] = useState<Editing | null>(openEditor ? { id: searchParams.get("id") ?? "new" } : null);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const startEditing = (e: Editing) => {
        setEditing(e);
        window.scrollTo({ top: 0 });
    };
    const closeEditor = (savedId?: string) => {
        if (openEditor) return router.push("/admin/sectors/mining/gamestones");
        // Show what was being edited: the sub-class that was opened, else the gemstone.
        const opened = editing?.openSub && editing.openSub !== "new" ? editing.openSub : editing?.id;
        const back = savedId ?? (opened !== "new" ? opened : undefined);
        if (back) setSelectedId(back);
        setEditing(null);
    };
    // Back from the editor: show the card that was being edited.
    useEffect(() => {
        if (!editing && selectedId) document.getElementById(`gem-${selectedId}`)?.scrollIntoView({ block: "nearest" });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editing]);

    const [search, setSearch] = useState("");
    const q = search.trim().toLowerCase();

    /* Families in the order of the public page */
    const byId = useMemo(() => new Map(data.map((g) => [g.gamestone_id, g])), [data]);
    const families: Family[] = useMemo(() => {
        const roots = data.filter((g) => !g.parent_id || !byId.has(g.parent_id)).sort(bySortOrder);
        return roots.map((root) => ({ root, subs: data.filter((g) => g.parent_id === root.gamestone_id).sort(bySortOrder) }));
    }, [data, byId]);
    const subCount = families.reduce((n, f) => n + f.subs.length, 0);

    /* Search keeps a family if it or one of its sub-classes matches */
    const shown: Family[] = useMemo(() => {
        if (!q) return families;
        return families
            .map((f) => (matches(f.root, q) ? f : { ...f, subs: f.subs.filter((s) => matches(s, q)) }))
            .filter((f) => matches(f.root, q) || f.subs.length > 0);
    }, [families, q]);

    /* The picked item, else the first gemstone shown */
    const all = shown.flatMap((f) => [f.root, ...f.subs]);
    const selected = all.find((g) => g.gamestone_id === selectedId) ?? shown[0]?.root ?? null;
    const [popup, setPopup] = useState(false);
    const pick = (g: Gamestone) => {
        setSelectedId(g.gamestone_id);
        if (!window.matchMedia("(min-width: 1280px)").matches) setPopup(true);
    };

    /* Reorder gemstones (not while searching: the order would be unclear) */
    const canReorder = canEdit && !q && families.length > 1;
    const move = async (from: number, to: number) => {
        if (to < 0 || to >= families.length || from === to) return;
        const ids = families.map((f) => f.root.gamestone_id);
        const [id] = ids.splice(from, 1);
        ids.splice(to, 0, id);
        try {
            await reorderGamestones(ids).unwrap();
        } catch {
            toast.error("Could not save the new order. Please try again.");
        }
    };
    const [armed, setArmed] = useState<number | null>(null);
    const [dragFrom, setDragFrom] = useState<number | null>(null);
    const [dragOver, setDragOver] = useState<number | null>(null);
    const onHandleKey = (e: KeyboardEvent, i: number) => {
        const to = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : null;
        if (to === null || to < 0 || to >= families.length) return;
        e.preventDefault();
        const id = families[i].root.gamestone_id;
        move(i, to).then(() => document.querySelector<HTMLButtonElement>(`[data-handle="${id}"]`)?.focus());
    };

    /* Delete */
    const [toDelete, setToDelete] = useState<Gamestone | null>(null);
    const deleteSubs = toDelete ? data.filter((g) => g.parent_id === toDelete.gamestone_id) : [];

    if (editing) {
        return (
            <GemstoneEditor
                key={`${editing.id}:${editing.openSub ?? ""}`}
                id={editing.id}
                openSub={editing.openSub}
                onClose={closeEditor}
                onCreated={(id) => setEditing({ id })}
            />
        );
    }

    /* ---------- pieces ---------- */
    const parentOf = (g: Gamestone) => (g.parent_id ? byId.get(g.parent_id) : undefined);
    const familyOf = (g: Gamestone) => families.find((f) => f.root.gamestone_id === (g.parent_id ?? g.gamestone_id));
    const editFor = (g: Gamestone): Editing => {
        const parent = parentOf(g);
        return parent ? { id: parent.gamestone_id, openSub: g.gamestone_id } : { id: g.gamestone_id };
    };

    const preview = (g: Gamestone) => {
        const fam = familyOf(g);
        const parent = parentOf(g);
        const card = fam ? { ...fam.root, sub_items: fam.subs } : g;
        const pos = parent && fam ? fam.subs.findIndex((s) => s.gamestone_id === g.gamestone_id) : -1;
        return (
            <div className="space-y-5">
                <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                        On the Gemstones page
                        {parent && (
                            <span className="ml-1 font-normal normal-case tracking-normal">
                                · {pos < TAGS_ON_CARD ? "its tag is highlighted" : `it's under “+${fam!.subs.length - TAGS_ON_CARD} more”`}
                            </span>
                        )}
                    </p>
                    <div className="pointer-events-none">
                        <GemstoneCard gem={card} highlightId={parent ? g.gamestone_id : undefined} stacked />
                    </div>
                </div>
                {parent && (
                    <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">On the {parent.title} page</p>
                        <GemstoneSubClassCard item={g} />
                    </div>
                )}
                <p className="text-xs text-gray-500">Real size, as on a tablet or phone. Open shows the page on a full screen.</p>
            </div>
        );
    };

    const previewHeader = (g: Gamestone) => {
        const parent = parentOf(g);
        const href = `${PUBLIC_PAGE}/${(parent ?? g).gamestone_id}`;
        return (
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <Photo gem={g} className="h-10 w-10 flex-none rounded-lg" />
                    <div className="min-w-0">
                        <p className="truncate text-xs text-gray-500">Preview{parent ? ` · ${parent.title} ›` : ""}</p>
                        <p className="truncate text-base font-bold text-[#1C1F3F]">{g.title}</p>
                    </div>
                </div>
                <div className="flex flex-none gap-2">
                    <Button asChild variant="outline" size="sm">
                        <a href={href} target="_blank" rel="noreferrer">
                            <ExternalLink className="mr-1 h-4 w-4" aria-hidden /> Open
                        </a>
                    </Button>
                    <ComponentGuard anyPermissions={["MINING_GAMESTONES:UPDATE"]}>
                        <Button size="sm" onClick={() => startEditing(editFor(g))}>
                            <Pencil className="mr-1 h-4 w-4" aria-hidden /> Edit
                        </Button>
                    </ComponentGuard>
                </div>
            </div>
        );
    };

    const subTile = (s: Gamestone) => {
        const isSel = selected?.gamestone_id === s.gamestone_id;
        return (
            <li key={s.gamestone_id} id={`gem-${s.gamestone_id}`} className="group relative">
                <button
                    type="button"
                    onClick={() => pick(s)}
                    aria-pressed={isSel}
                    className={`flex h-full w-full flex-col overflow-hidden rounded-xl text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F] ${
                        isSel ? "border-2 border-[#9A6B1F] bg-[#FAF3E3] shadow-md" : "border border-gray-200 bg-white hover:border-[#E8CC96] hover:shadow-md"
                    }`}
                >
                    <Photo gem={s} className="h-20 w-full" />
                    <span className="block px-3 pb-3 pt-2">
                        <span className="block truncate text-sm font-bold text-gray-900" title={s.title}>{s.title}</span>
                        <span className="block truncate text-xs text-gray-500" title={s.location?.trim() ?? ""}>{s.location?.trim() || "No location"}</span>
                    </span>
                </button>
                <span className={`absolute right-1.5 top-1.5 flex gap-1 transition-opacity ${isSel ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"}`}>
                    <ComponentGuard anyPermissions={["MINING_GAMESTONES:UPDATE"]}>
                        <button
                            type="button"
                            aria-label={`Edit ${s.title}`}
                            title="Edit"
                            onClick={() => startEditing(editFor(s))}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-gray-800 shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F]"
                        >
                            <Pencil className="h-4 w-4" aria-hidden />
                        </button>
                    </ComponentGuard>
                    <ComponentGuard anyPermissions={["MINING_GAMESTONES:DELETE"]}>
                        <button
                            type="button"
                            aria-label={`Delete ${s.title}`}
                            title="Delete"
                            onClick={() => setToDelete(s)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-red-600 shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        >
                            <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                    </ComponentGuard>
                </span>
            </li>
        );
    };

    const familyCard = ({ root, subs }: Family, i: number) => {
        const isSel = selected?.gamestone_id === root.gamestone_id;
        const desc = plainText(root.description);
        const total = families.find((f) => f.root.gamestone_id === root.gamestone_id)?.subs.length ?? subs.length;
        return (
            <li
                key={root.gamestone_id}
                id={`gem-${root.gamestone_id}`}
                draggable={canReorder && armed === i}
                onDragStart={(e: DragEvent) => {
                    setDragFrom(i);
                    e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                    if (dragFrom === null) return;
                    e.preventDefault();
                    setDragOver(i);
                }}
                onDrop={(e) => {
                    if (dragFrom === null) return;
                    e.preventDefault();
                    move(dragFrom, i);
                    setDragFrom(null);
                    setDragOver(null);
                }}
                onDragEnd={() => {
                    setDragFrom(null);
                    setDragOver(null);
                    setArmed(null);
                }}
                className={`overflow-hidden rounded-2xl border bg-white transition ${isSel ? "border-[#E8CC96] ring-2 ring-[#9A6B1F]/60" : "border-gray-200"} ${
                    dragFrom === i ? "opacity-50" : ""
                } ${dragOver === i && dragFrom !== i ? "ring-2 ring-[#9A6B1F]" : ""}`}
            >
                <div className="flex flex-col gap-4 p-4 sm:flex-row">
                    {canReorder && (
                        <div className="hidden flex-none flex-col items-center gap-1 pt-1 text-gray-400 sm:flex">
                            <button
                                type="button"
                                data-handle={root.gamestone_id}
                                aria-label={`Move ${root.title}, position ${i + 1} of ${families.length}. Drag, or use the up and down arrow keys.`}
                                title="Drag to change the order on the website, or use the arrow keys"
                                onPointerDown={() => setArmed(i)}
                                onPointerUp={() => setArmed(null)}
                                onKeyDown={(e) => onHandleKey(e, i)}
                                className="flex h-8 w-8 cursor-grab items-center justify-center rounded-md hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F] active:cursor-grabbing"
                            >
                                <GripVertical className="h-5 w-5" aria-hidden />
                            </button>
                            <span className="text-xs font-bold">{i + 1}</span>
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={() => pick(root)}
                        aria-pressed={isSel}
                        aria-label={`Preview ${root.title}`}
                        className="block w-full flex-none overflow-hidden rounded-xl sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F]"
                    >
                        <Photo gem={root} className="h-40 w-full sm:h-28 sm:w-36" />
                    </button>
                    <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-3">
                            <button type="button" onClick={() => pick(root)} className="min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F]">
                                <span className="block text-lg font-bold leading-snug text-[#1C1F3F]">{root.title}</span>
                                <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-gray-500">
                                    {root.location?.trim() && (
                                        <span className="inline-flex items-center gap-1">
                                            <MapPin className="h-3.5 w-3.5 text-[#9A6B1F]" aria-hidden /> {root.location.trim()}
                                        </span>
                                    )}
                                    {yearOf(root.discovered_date) && <span>Discovered {yearOf(root.discovered_date)}</span>}
                                </span>
                            </button>
                            <div className="flex flex-none items-center gap-1">
                                <ComponentGuard anyPermissions={["MINING_GAMESTONES:UPDATE"]}>
                                    <Button size="sm" onClick={() => startEditing({ id: root.gamestone_id })}>
                                        <Pencil className="mr-1 h-4 w-4" aria-hidden /> Edit
                                    </Button>
                                </ComponentGuard>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={`More actions for ${root.title}`}>
                                            <MoreHorizontal className="h-5 w-5" aria-hidden />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-52">
                                        <DropdownMenuItem asChild>
                                            <a href={`${PUBLIC_PAGE}/${root.gamestone_id}`} target="_blank" rel="noreferrer">
                                                <ExternalLink className="mr-2 h-4 w-4" aria-hidden /> Open on website
                                            </a>
                                        </DropdownMenuItem>
                                        {canEdit && (
                                            <DropdownMenuItem onSelect={() => startEditing({ id: root.gamestone_id, openSub: "new" })}>
                                                <Plus className="mr-2 h-4 w-4" aria-hidden /> Add sub-class
                                            </DropdownMenuItem>
                                        )}
                                        {canReorder && (
                                            <>
                                                <DropdownMenuItem disabled={i === 0} onSelect={() => move(i, i - 1)}>
                                                    <ArrowUp className="mr-2 h-4 w-4" aria-hidden /> Move up
                                                </DropdownMenuItem>
                                                <DropdownMenuItem disabled={i === families.length - 1} onSelect={() => move(i, i + 1)}>
                                                    <ArrowDown className="mr-2 h-4 w-4" aria-hidden /> Move down
                                                </DropdownMenuItem>
                                            </>
                                        )}
                                        {check({ anyPermissions: ["MINING_GAMESTONES:DELETE"] }) && (
                                            <>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem onSelect={() => setToDelete(root)} className="text-red-600 focus:bg-red-50 focus:text-red-700">
                                                    <Trash2 className="mr-2 h-4 w-4" aria-hidden /> Delete…
                                                </DropdownMenuItem>
                                            </>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </div>
                        {desc && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-gray-700">{desc}</p>}
                        {editedOn(root.updated_at) && <p className="mt-auto pt-2 text-xs text-gray-500">Last edited {editedOn(root.updated_at)}</p>}
                    </div>
                </div>

                <div className="border-t border-gray-100 bg-gray-50/70 px-4 pb-4 pt-3">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                        Sub-classes · {q && subs.length !== total ? `${subs.length} of ${total} match` : total}
                    </p>
                    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {subs.map(subTile)}
                        {canEdit && !q && (
                            <li>
                                <button
                                    type="button"
                                    onClick={() => startEditing({ id: root.gamestone_id, openSub: "new" })}
                                    className="flex h-full min-h-[124px] w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#E8CC96] bg-[#FAF3E3] text-sm font-bold text-[#7A5418] hover:bg-[#F5E6C8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B1F]"
                                >
                                    <Plus className="h-5 w-5" aria-hidden /> Add sub-class
                                </button>
                            </li>
                        )}
                    </ul>
                </div>
            </li>
        );
    };

    /* ---------- page ---------- */
    return (
        <div className="rounded-lg border bg-white p-4 shadow sm:p-6">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <h1 className="text-xl font-semibold text-[#232A5E]">Gemstones</h1>
                    <p className="text-sm text-gray-500">
                        {isLoading
                            ? "Loading…"
                            : `${families.length} gemstone${families.length === 1 ? "" : "s"} · ${subCount} sub-class${subCount === 1 ? "" : "es"} · shown on the public Gemstones page in this order`}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search gemstones and sub-classes"
                            aria-label="Search gemstones and sub-classes"
                            className="w-72 max-w-full pl-9 pr-8"
                        />
                        {search && (
                            <button type="button" aria-label="Clear search" onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-700">
                                <X className="h-4 w-4" aria-hidden />
                            </button>
                        )}
                    </div>
                    <Button asChild variant="outline">
                        <a href={PUBLIC_PAGE} target="_blank" rel="noreferrer">
                            View on website <ExternalLink className="ml-1 h-4 w-4" aria-hidden />
                        </a>
                    </Button>
                    <ComponentGuard anyPermissions={["MINING_GAMESTONES:CREATE"]}>
                        <Button onClick={() => startEditing({ id: "new" })}>
                            <Plus className="mr-1 h-4 w-4" aria-hidden /> Add gemstone
                        </Button>
                    </ComponentGuard>
                </div>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading gemstones…
                </div>
            ) : shown.length === 0 ? (
                <p className="rounded-xl border-2 border-dashed py-12 text-center text-sm text-gray-500">
                    {q ? `No gemstone or sub-class matches “${search.trim()}”.` : "No gemstones yet. Add the first one with Add gemstone."}
                </p>
            ) : (
                <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_420px] xl:items-start xl:gap-6">
                    <div>
                        {q && families.length > 1 && <p className="mb-3 text-xs text-gray-500">Clear the search to change the order.</p>}
                        <ol className="space-y-5" onDragLeave={() => setDragOver(null)}>
                            {shown.map((f) => familyCard(f, families.findIndex((x) => x.root.gamestone_id === f.root.gamestone_id)))}
                        </ol>
                    </div>

                    {/* Preview, wide screens. Narrower screens open it in a pop-up. */}
                    <aside className="hidden xl:sticky xl:top-6 xl:block xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto xl:[scrollbar-gutter:stable] rounded-2xl border border-gray-200 bg-white">
                        {selected && (
                            <>
                                <div className="sticky top-0 z-10 border-b border-gray-200 bg-white px-4 py-3">{previewHeader(selected)}</div>
                                <div className="bg-gray-50 p-4">{preview(selected)}</div>
                            </>
                        )}
                    </aside>
                </div>
            )}

            <Dialog open={popup && !!selected} onOpenChange={setPopup}>
                <DialogContent className="max-h-[90vh] overflow-y-auto bg-gray-50">
                    <DialogHeader>
                        <DialogTitle>Public preview</DialogTitle>
                        <DialogDescription>{selected?.title}</DialogDescription>
                    </DialogHeader>
                    {selected && (
                        <>
                            {previewHeader(selected)}
                            {preview(selected)}
                        </>
                    )}
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={!!toDelete}
                onOpenChange={(o) => !o && setToDelete(null)}
                title={toDelete?.parent_id ? "Delete this sub-class?" : "Delete this gemstone?"}
                description={
                    deleteSubs.length > 0
                        ? `“${toDelete?.title ?? ""}” and its ${deleteSubs.length} sub-class${deleteSubs.length === 1 ? "" : "es"} (${deleteSubs.map((s) => s.title).join(", ")}) will be removed from the website.`
                        : `“${toDelete?.title ?? ""}” will be removed from the website.`
                }
                onConfirm={async () => {
                    if (!toDelete) return;
                    try {
                        await deleteGamestone(toDelete.gamestone_id).unwrap();
                        toast.success(toDelete.parent_id ? "Sub-class deleted" : "Gemstone deleted");
                        if (selectedId === toDelete.gamestone_id) setSelectedId(toDelete.parent_id ?? null);
                    } catch (e) {
                        toast.error("Could not delete it. Please try again.");
                        throw e;
                    }
                }}
            />
        </div>
    );
}
