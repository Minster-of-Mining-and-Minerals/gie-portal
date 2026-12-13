"use client";

import { useState, useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Edit, Plus, Trash, Globe, Trash2, Pencil, Send, EyeOff, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import {
    useGetMiningApplicationProcessesQuery,
    useDeleteMiningApplicationProcessMutation,
    useTogglePublishStatusMutation
} from "@/redux/api/miningApplicationProcessApi";
import { MiningApplicationProcess } from "@/redux/types/miningApplicationProcess";
import { DataTable } from "@/features/template/component/DataTable";
import { TableLayout } from "@/features/template/component/TableLayout";
import { toast } from "sonner";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import { PreviewListLayout, PreviewNotice } from "@/components/common/PreviewListLayout";
import { ScaledPreview } from "@/components/common/ScaledPreview";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { MiningApplicationPortalView } from "./MiningApplicationPortal";

export default function MiningApplicationProcessList() {
    const router = useRouter();

    /* API */
    const { data = [], isLoading } = useGetMiningApplicationProcessesQuery();
    const [deleteProcess] = useDeleteMiningApplicationProcessMutation();
    const [togglePublish] = useTogglePublishStatusMutation();

    /* View mode */
    const [viewMode, setViewMode] = useState<"table" | "card">("card");

    /* Delete confirmation (preview view) */
    const [toDelete, setToDelete] = useState<MiningApplicationProcess | null>(null);

    const setPublished = async (item: MiningApplicationProcess, publish: boolean) => {
        try {
            await togglePublish({ id: item.mining_application_process_id, data: { publish } }).unwrap();
            toast.success(publish ? "Published" : "Moved to drafts");
        } catch (err) {
            const message = (err as { data?: { message?: string } })?.data?.message;
            toast.error(message || `Failed to ${publish ? "publish" : "unpublish"} process`);
        }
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
            placeholder: "Search list...",
            value: search,
            onChange: (v) => { setSearch(v); setPageIndex(0); },
        },
    ];

    /* ----------------------------------
       DATA FILTERING & SORTING
    ----------------------------------- */
    const filteredData = useMemo(() => {
        let result = [...data].sort((a, b) => {
            return new Date(b.created_at || "").getTime() - new Date(a.created_at || "").getTime();
        });

        if (search) {
            result = result.filter((item) =>
                item.title?.toLowerCase().includes(search.toLowerCase())
            );
        }

        return result;
    }, [data, search]);

    /* Pagination slice */
    const paginatedData = filteredData.slice(
        pageIndex * pageSize,
        pageIndex * pageSize + pageSize
    );

    /* ----------------------------------
       TABLE COLUMNS
    ----------------------------------- */
    const columns: ColumnDef<MiningApplicationProcess>[] = [
        {
            id: "title",
            header: "Title",
            cell: ({ row }) => (
                <div>
                    <div className="font-medium text-[#094C81]">{row.original.title}</div>
                    <div className="text-xs text-gray-500">
                        {row.original.created_at ? new Date(row.original.created_at).toLocaleDateString() : ""}
                    </div>
                </div>
            ),
        },
        {
            id: "application_types",
            header: "Application Types",
            cell: ({ row }) => {
                const count = row.original.application_types?.length || 0;
                return (
                    <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-xs font-medium border border-blue-100">
                        {count} {count === 1 ? "Type" : "Types"}
                    </span>
                );
            },
        },
        {
            id: "objectives",
            header: "Objectives",
            cell: ({ row }) => {
                const count = row.original.objectives?.length || 0;
                return (
                    <span className="bg-purple-50 text-purple-600 px-2 py-0.5 rounded text-xs font-medium border border-purple-100">
                        {count} {count === 1 ? "Objective" : "Objectives"}
                    </span>
                );
            },
        },
        {
            accessorKey: "publish",
            header: "Status",
            cell: ({ row }) => {
                const isPublished = row.getValue("publish") as boolean;
                return (
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        isPublished ? "bg-green-100 text-green-700 border border-green-200" : "bg-gray-100 text-gray-700 border border-gray-200"
                    }`}>
                        {isPublished ? "Published" : "Draft"}
                    </span>
                );
            },
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => {
                const id = row.original.mining_application_process_id;
                const isPublished = row.original.publish;
                return (
                    <div className="flex items-center gap-1">
                        <ComponentGuard anyPermissions={["MINING_APPLICATION_PROCESSES:UPDATE"]}>
                            <Button
                                variant="ghost"
                                size="icon"
                                title={isPublished ? "Unpublish" : "Publish"}
                                onClick={async () => {
                                    if (confirm(`Are you sure you want to ${isPublished ? "unpublish" : "publish"} this process?`)) {
                                        try {
                                            await togglePublish({ id, data: { publish: !isPublished } }).unwrap();
                                            toast.success(`Process ${isPublished ? "unpublished" : "published"} successfully`);
                                        } catch (err: any) {
                                            toast.error(err?.data?.message || `Failed to ${isPublished ? "unpublish" : "publish"} process`);
                                        }
                                    }
                                }}
                            >
                                <Globe className={`h-4 w-4 ${isPublished ? "text-green-600" : "text-gray-400"}`} />
                            </Button>
                        </ComponentGuard>
                        <ComponentGuard anyPermissions={["MINING_APPLICATION_PROCESSES:UPDATE"]}>
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Edit"
                                onClick={() => router.push(`/admin/sectors/mining/application-processes/create?id=${id}`)}
                            >
                                <Edit className="h-4 w-4 text-[#094C81]" />
                            </Button>
                        </ComponentGuard>
                        <ComponentGuard anyPermissions={["MINING_APPLICATION_PROCESSES:DELETE"]}>
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Delete"
                                onClick={async () => {
                                    if (confirm("Are you sure you want to delete this process?")) {
                                        try {
                                            await deleteProcess(id).unwrap();
                                            toast.success("Process deleted successfully");
                                        } catch (err: any) {
                                            toast.error(err?.data?.message || "Failed to delete process");
                                        }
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
            label: "Create Process Profile",
            icon: <Plus className="h-4 w-4" />,
            variant: "default",
            onClick: () => router.push(`/admin/sectors/mining/application-processes/create`),
            permissions: ["MINING_APPLICATION_PROCESSES:CREATE"],
        },
    ];

    /* ----------------------------------
       PREVIEW VIEW
    ----------------------------------- */
    const previewActions = (item: MiningApplicationProcess) => (
        <>
            <ComponentGuard anyPermissions={["MINING_APPLICATION_PROCESSES:UPDATE"]}>
                <Button onClick={() => router.push(`/admin/sectors/mining/application-processes/create?id=${item.mining_application_process_id}`)}>
                    <Pencil className="mr-1 h-4 w-4" /> Edit
                </Button>
                <Button variant="outline" onClick={() => setPublished(item, !item.publish)}>
                    {item.publish ? <EyeOff className="mr-1 h-4 w-4" /> : <Send className="mr-1 h-4 w-4" />}
                    {item.publish ? "Unpublish" : "Publish"}
                </Button>
            </ComponentGuard>
            <ComponentGuard anyPermissions={["MINING_APPLICATION_PROCESSES:DELETE"]}>
                <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setToDelete(item)}>
                    <Trash2 className="mr-1 h-4 w-4" /> Delete
                </Button>
            </ComponentGuard>
        </>
    );

    return (
        <>
        <TableLayout
            title="Mining Application Processes"
            description="Manage application processes, types, and required objectives."
            actions={actions}
            filters={filters}
            filterColumnsPerRow={1}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            isLoading={isLoading}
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
                    emptyText={search ? "No processes match your search." : "No processes yet."}
                    previewNote="Application Portal page"
                    getId={(p) => p.mining_application_process_id}
                    getRow={(p) => ({
                        title: p.title,
                        meta: `${p.application_types?.length ?? 0} types · ${p.objectives?.length ?? 0} objectives`,
                        icon: <ClipboardList className="h-4 w-4" />,
                        badge: p.publish ? (
                            <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">Published</span>
                        ) : (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">Draft</span>
                        ),
                    })}
                    renderPreview={(p) => (
                        <>
                            {!p.publish && <PreviewNotice>Draft. Visitors don’t see this until it is published.</PreviewNotice>}
                            <ScaledPreview width={1280}>
                                <MiningApplicationPortalView process={p} />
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
            title="Delete this process?"
            description={`“${toDelete?.title ?? ""}” will be removed from the Application Portal page.`}
            onConfirm={async () => {
                if (!toDelete) return;
                try {
                    await deleteProcess(toDelete.mining_application_process_id).unwrap();
                    toast.success("Process deleted");
                } catch (e) {
                    toast.error("Could not delete the process. Please try again.");
                    throw e;
                }
            }}
        />
        </>
    );
}
