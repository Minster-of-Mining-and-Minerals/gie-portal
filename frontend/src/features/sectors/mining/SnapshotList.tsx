"use client";

import { useState, useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Edit, Plus, Trash, Trash2, CheckCircle2, XCircle, ImageIcon, Pencil, Send, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter, useSearchParams } from "next/navigation";
import { useGetSnapshotsQuery, useDeleteSnapshotMutation, usePublishSnapshotMutation } from "@/redux/api/snapshotApi";
import { Snapshot } from "@/redux/types/snapshot";
import { DataTable } from "@/features/template/component/DataTable";
import { TableLayout } from "@/features/template/component/TableLayout";
import { toast } from "sonner";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import type { PermissionKey } from "@/lib/permissions";
import { PreviewListLayout, PreviewNotice } from "@/components/common/PreviewListLayout";
import { ScaledPreview } from "@/components/common/ScaledPreview";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import SectorSnapshotView from "@/components/pages/sector/SectorSnapshotView";
import SnapshotEditor from "./SnapshotEditor";

/* ----------------------------------
   COMPONENT
----------------------------------- */
interface SnapshotListProps {
    sector: string;
    /** Open the editor straight away (the old /create?id= address). */
    openEditor?: boolean;
}
export default function SnapshotList({ sector, openEditor = false }: SnapshotListProps) {
    const router = useRouter();
    const searchParams = useSearchParams();

    /* API */
    const { data = [], isLoading } = useGetSnapshotsQuery({ sector: sector || "mining" });
    const [deleteSnapshot] = useDeleteSnapshotMutation();
    const [publishSnapshot] = usePublishSnapshotMutation();

    const permPrefix = sector ? sector.toUpperCase() : "MINING";

    const sectorRoute = sector || "mining";
    const sectorName = sectorRoute.charAt(0).toUpperCase() + sectorRoute.slice(1);

    /* Editing happens in place of the list, next to a live preview */
    const [editing, setEditing] = useState<string | null>(openEditor ? searchParams.get("id") ?? "new" : null);
    const [lastEdited, setLastEdited] = useState<string | undefined>();
    const startEditing = (id: string) => {
        setEditing(id);
        window.scrollTo({ top: 0 });
    };
    const closeEditor = (savedId?: string) => {
        if (openEditor) return router.push(`/admin/sectors/${sectorRoute}/snapshots`);
        if (savedId) setLastEdited(savedId);
        else if (editing && editing !== "new") setLastEdited(editing);
        setEditing(null);
    };
    const handleTogglePublish = async (id: string, currentStatus: boolean) => {
        try {
            await publishSnapshot(id).unwrap();
            toast.success(currentStatus ? "Snapshot unpublished" : "Snapshot published");
        } catch {
            toast.error("Failed to update status");
        }
    };

    /* View mode */
    const [viewMode, setViewMode] = useState<"table" | "card">("card");

    /* Delete confirmation (preview view) */
    const [toDelete, setToDelete] = useState<Snapshot | null>(null);

    /* Pagination */
    const [pageIndex, setPageIndex] = useState(0);
    const [pageSize, setPageSize] = useState(10);

    const handlePagination = (index: number, size: number) => {
        setPageIndex(index);
        setPageSize(size);
    };

    /* Filters */
    const [search, setSearch] = useState("");

    const filters: FilterField[] = [
        {
            key: "search",
            label: "Search",
            type: "text",
            placeholder: "Search by title...",
            value: search,
            onChange: (v) => { setSearch(v); setPageIndex(0); },
        },
    ];

    /* ----------------------------------
       DATA FILTERING
    ----------------------------------- */
    const filteredData = useMemo(() => {
        return data.filter((item: Snapshot) => {
            const matchesSearch =
                !search ||
                item.title?.toLowerCase().includes(search.toLowerCase());
            return matchesSearch;
        });
    }, [data, search]);

    /* Pagination slice */
    const paginatedData = filteredData.slice(
        pageIndex * pageSize,
        pageIndex * pageSize + pageSize
    );

    /* ----------------------------------
       TABLE COLUMNS
    ----------------------------------- */
    const columns: ColumnDef<Snapshot>[] = [
        {
            accessorKey: "title",
            header: "Title",
            cell: ({ row }) => (
                <span className="font-medium text-[#094C81]">{row.getValue("title")}</span>
            ),
        },
        {
            accessorKey: "sector",
            header: "Sector",
            cell: ({ row }) => (
                <span className="capitalize text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">
                    {row.getValue("sector")}
                </span>
            ),
        },
        {
            accessorKey: "updated_at",
            header: "Last Updated",
            cell: ({ row }) => {
                const date = row.getValue("updated_at") as string | null;
                return date ? new Date(date).toLocaleDateString() : <span className="text-gray-400">—</span>;
            },
        },
        {
            accessorKey: "is_published",
            header: "Status",
            cell: ({ row }) => {
                const isPublished = row.getValue("is_published") as boolean;
                const id = row.original.snapshot_id;
                return (
                    <ComponentGuard anyPermissions={[`${permPrefix}_SNAPSHOTS:UPDATE` as PermissionKey]}>
                        <Button
                            variant="ghost"
                            size="sm"
                            className={`flex items-center gap-1.5 h-8 px-2 rounded-full ${isPublished
                                ? "bg-green-50 text-green-700 hover:bg-green-100 border border-green-200"
                                : "bg-gray-50 text-gray-500 hover:bg-gray-100 border border-gray-200"
                                }`}
                            onClick={() => handleTogglePublish(id, isPublished)}
                        >
                            {isPublished ? (
                                <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span className="text-xs font-semibold">Published</span>
                                </>
                            ) : (
                                <>
                                    <XCircle className="h-3.5 w-3.5" />
                                    <span className="text-xs font-semibold">Offline</span>
                                </>
                            )}
                        </Button>
                    </ComponentGuard>
                );
            },
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => {
                const id = row.original.snapshot_id;
                return (
                    <div className="flex items-center gap-1">
                        <ComponentGuard anyPermissions={[`${permPrefix}_SNAPSHOTS:UPDATE` as PermissionKey]}>
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Edit"
                                onClick={() => startEditing(id)}
                            >
                                <Edit className="h-4 w-4 text-[#094C81]" />
                            </Button>
                        </ComponentGuard>
                        <ComponentGuard anyPermissions={[`${permPrefix}_SNAPSHOTS:DELETE` as PermissionKey]}>
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Delete"
                                onClick={async () => {
                                    if (confirm("Delete this snapshot?")) {
                                        await deleteSnapshot(id);
                                    }
                                }}
                            >
                                <Trash className="h-4 w-4 text-destructive" />
                            </Button>
                        </ComponentGuard>
                    </div>
                );
            },
        },
    ];

    /* ----------------------------------
       TOP ACTIONS
    ----------------------------------- */
    const actions: ActionButton[] = [
        {
            label: "Add Snapshot",
            icon: <Plus className="h-4 w-4" />,
            variant: "default",
            onClick: () => startEditing("new"),
            permissions: [`${permPrefix}_SNAPSHOTS:CREATE` as PermissionKey],
        },
    ];

    /* ----------------------------------
       PREVIEW VIEW
    ----------------------------------- */
    const previewActions = (item: Snapshot) => (
        <>
            <ComponentGuard anyPermissions={[`${permPrefix}_SNAPSHOTS:UPDATE` as PermissionKey]}>
                <Button onClick={() => startEditing(item.snapshot_id)}>
                    <Pencil className="mr-1 h-4 w-4" /> Edit
                </Button>
                <Button variant="outline" onClick={() => handleTogglePublish(item.snapshot_id, item.is_published)}>
                    {item.is_published ? <EyeOff className="mr-1 h-4 w-4" /> : <Send className="mr-1 h-4 w-4" />}
                    {item.is_published ? "Unpublish" : "Publish"}
                </Button>
            </ComponentGuard>
            <ComponentGuard anyPermissions={[`${permPrefix}_SNAPSHOTS:DELETE` as PermissionKey]}>
                <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setToDelete(item)}>
                    <Trash2 className="mr-1 h-4 w-4" /> Delete
                </Button>
            </ComponentGuard>
        </>
    );

    /* ----------------------------------
       RENDER
    ----------------------------------- */
    if (editing) {
        return <SnapshotEditor id={editing} sector={sectorRoute as Snapshot["sector"]} onClose={closeEditor} />;
    }

    return (
        <>
        <TableLayout
            title={`Manage ${sectorName} Snapshots`}
            description={`View and manage content for the public ${sectorName} page`}
            actions={actions}
            filters={filters}
            filterColumnsPerRow={1}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
        >
            {viewMode === "table" ? (
                <DataTable
                    columns={columns}
                    data={paginatedData}
                    totalPageCount={Math.ceil(filteredData.length / pageSize)}
                    handlePagination={handlePagination}
                    tablePageSize={pageSize}
                    currentIndex={pageIndex}
                />
            ) : (
                <PreviewListLayout
                    items={filteredData}
                    isLoading={isLoading}
                    emptyText={search ? "No snapshots match your search." : "No snapshots yet."}
                    previewNote={`${sectorName} page · snapshot section`}
                    initialSelectedId={lastEdited}
                    getId={(s) => s.snapshot_id}
                    getRow={(s) => ({
                        title: s.title,
                        meta: s.updated_at ? `Updated ${new Date(s.updated_at).toLocaleDateString()}` : undefined,
                        icon: <ImageIcon className="h-4 w-4" />,
                        badge: s.is_published ? (
                            <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">Published</span>
                        ) : (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">Offline</span>
                        ),
                    })}
                    renderPreview={(s) => (
                        <>
                            {!s.is_published && <PreviewNotice>Offline. Visitors don’t see this snapshot until it is published.</PreviewNotice>}
                            <ScaledPreview width={1200}>
                                <div className="py-6">
                                    <SectorSnapshotView snapshot={s} imageFit={sectorRoute === "geothermal" ? "fill" : "natural"} />
                                </div>
                            </ScaledPreview>
                        </>
                    )}
                    renderActions={previewActions}
                />
            )}
        </TableLayout>

        <ConfirmDialog
            open={!!toDelete}
            onOpenChange={(o) => !o && setToDelete(null)}
            title="Delete this snapshot?"
            description={`“${toDelete?.title ?? ""}” will be removed from the ${sectorName} page.`}
            onConfirm={async () => {
                if (!toDelete) return;
                try {
                    await deleteSnapshot(toDelete.snapshot_id).unwrap();
                    toast.success("Snapshot deleted");
                } catch (e) {
                    toast.error("Could not delete the snapshot. Please try again.");
                    throw e;
                }
            }}
        />
        </>
    );
}
