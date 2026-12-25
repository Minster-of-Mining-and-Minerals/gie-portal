"use client";

import { useState, useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Edit, Eye, Plus, Trash, Trash2, FolderOpen, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useRouter, useSearchParams } from "next/navigation";
import { useGetResourcesQuery, useDeleteResourceMutation } from "@/redux/api/resourceApi";
import { Resource } from "@/redux/types/resource";
import { DataTable } from "@/features/template/component/DataTable";
import { TableLayout } from "@/features/template/component/TableLayout";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import type { PermissionKey } from "@/lib/permissions";
import { PreviewListLayout } from "@/components/common/PreviewListLayout";
import { ScaledPreview } from "@/components/common/ScaledPreview";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ResourceCategoryCard, toResourceCategories } from "@/components/pages/sector/ResourceCategoryCard";
import ResourceEditor from "./ResourceEditor";

/* ----------------------------------
   COMPONENT
----------------------------------- */
interface ResourceListProps {
    sector: string;
    /** Open the editor straight away (the old /create?id= address). */
    openEditor?: boolean;
}
export default function ResourceList({ sector, openEditor = false }: ResourceListProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const enumValue = sector == "geothermal" ? "geology" : sector;
    const title = sector.charAt(0).toUpperCase() + sector.slice(1);
    const description = `Manage ${title} resources`;
    const permPrefix = sector ? sector.toUpperCase() : "MINING";
    // The public library is called "Geology" for the geothermal sector.
    const libraryName = sector === "geothermal" ? "Geology" : title;

    /* API */
    const { data = [], isLoading } = useGetResourcesQuery({ sector: enumValue });
    const [deleteResource] = useDeleteResourceMutation();

    /* View mode */
    const [viewMode, setViewMode] = useState<"table" | "card">("card");

    /* Delete confirmation (preview view) */
    const [toDelete, setToDelete] = useState<Resource | null>(null);

    /* Editing happens in place of the list, next to a live preview */
    const [editing, setEditing] = useState<string | null>(openEditor ? searchParams.get("id") ?? "new" : null);
    const [lastEdited, setLastEdited] = useState<string | undefined>();
    const startEditing = (id: string) => {
        setEditing(id);
        window.scrollTo({ top: 0 });
    };
    const closeEditor = (savedId?: string) => {
        if (openEditor) return router.push(`/admin/sectors/${sector}/resources`);
        if (savedId) setLastEdited(savedId);
        else if (editing && editing !== "new") setLastEdited(editing);
        setEditing(null);
    };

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
        return data.filter((item: Resource) => {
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
    const columns: ColumnDef<Resource>[] = [
        {
            accessorKey: "title",
            header: "Title",
            cell: ({ row }) => (
                <span className="font-medium text-[#2E3679]">{row.getValue("title")}</span>
            ),
        },
        {
            accessorKey: "created_at",
            header: "Created Date",
            cell: ({ row }) => {
                const date = row.getValue("created_at") as string | null;
                return date ? new Date(date).toLocaleDateString() : <span className="text-gray-400">—</span>;
            },
        },
        {
            id: "attachments_count",
            header: "Attachments",
            cell: ({ row }) => {
                const attachments = row.original.attachments || [];
                return (
                    <span className="text-xs bg-gray-100 text-gray-700 border border-gray-200 px-2 py-0.5 rounded-full">
                        {attachments.length} files
                    </span>
                );
            },
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => {
                const id = row.original.resource_id;
                return (
                    <div className="flex items-center gap-1">
                        <ComponentGuard anyPermissions={[`${permPrefix}_RESOURCES:UPDATE` as PermissionKey]}>
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Edit"
                                onClick={() => startEditing(id)}
                            >
                                <Eye className="h-4 w-4 text-[#2E3679]" />
                            </Button>
                        </ComponentGuard>
                        <ComponentGuard anyPermissions={[`${permPrefix}_RESOURCES:DELETE` as PermissionKey]}>
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Delete"
                                onClick={async () => {
                                    if (confirm("Delete this resource?")) {
                                        await deleteResource(id);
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
            label: "Add Resource",
            icon: <Plus className="h-4 w-4" />,
            variant: "default",
            onClick: () => startEditing("new"),
            permissions: [`${permPrefix}_RESOURCES:CREATE` as PermissionKey],
        },
    ];

    /* ----------------------------------
       PREVIEW VIEW
    ----------------------------------- */
    const previewActions = (item: Resource) => (
        <>
            <ComponentGuard anyPermissions={[`${permPrefix}_RESOURCES:UPDATE` as PermissionKey]}>
                <Button onClick={() => startEditing(item.resource_id)}>
                    <Pencil className="mr-1 h-4 w-4" /> Edit
                </Button>
            </ComponentGuard>
            <ComponentGuard anyPermissions={[`${permPrefix}_RESOURCES:DELETE` as PermissionKey]}>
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
        return <ResourceEditor id={editing} sector={enumValue as Resource["sector"]} libraryName={libraryName} onClose={closeEditor} />;
    }

    return (
        <>
        <TableLayout
            title={`Manage ${title} Resources`}
            description={`View and manage all documents, reports, and assets for ${title}`}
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
                    emptyText={search ? "No folders match your search." : "No resources yet."}
                    previewNote={`${libraryName} Resources Library · folder`}
                    initialSelectedId={lastEdited}
                    getId={(r) => r.resource_id}
                    getRow={(r) => {
                        const n = r.attachments?.length ?? 0;
                        return {
                            title: r.title,
                            meta: `${n} file${n === 1 ? "" : "s"}${r.created_at ? ` · ${new Date(r.created_at).toLocaleDateString()}` : ""}`,
                            icon: <FolderOpen className="h-4 w-4" />,
                        };
                    }}
                    renderPreview={(r) => (
                        <ScaledPreview width={620}>
                            <ResourceCategoryCard category={toResourceCategories([r])[0]} onDownload={() => {}} />
                        </ScaledPreview>
                    )}
                    renderActions={previewActions}
                />
            )}
        </TableLayout>

        <ConfirmDialog
            open={!!toDelete}
            onOpenChange={(o) => !o && setToDelete(null)}
            title="Delete this folder?"
            description={`“${toDelete?.title ?? ""}” and its files will be removed from the ${libraryName} Resources Library.`}
            onConfirm={async () => {
                if (!toDelete) return;
                try {
                    await deleteResource(toDelete.resource_id).unwrap();
                    toast.success("Folder deleted");
                } catch (e) {
                    toast.error("Could not delete the folder. Please try again.");
                    throw e;
                }
            }}
        />
        </>
    );
}
