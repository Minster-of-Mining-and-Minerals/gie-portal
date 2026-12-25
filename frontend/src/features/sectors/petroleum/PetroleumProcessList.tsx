"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { ClipboardList, Edit, EyeOff, Globe, Pencil, Plus, Send, Trash, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    useGetPetroleumProcessesQuery,
    useDeletePetroleumProcessMutation,
    useTogglePublishPetroleumProcessMutation,
} from "@/redux/api/petroleumProcessApi";
import { PetroleumProcess } from "@/redux/types/petroleumProcess";
import { DataTable } from "@/features/template/component/DataTable";
import { TableLayout } from "@/features/template/component/TableLayout";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import { PreviewListLayout, PreviewNotice } from "@/components/common/PreviewListLayout";
import { ScaledPreview } from "@/components/common/ScaledPreview";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { PetroleumApplicationProcessView } from "./PetroleumApplicationProcess";

const EDIT = (id?: string) => `/admin/sectors/petroleum/processes/create${id ? `?id=${id}` : ""}`;
const dateOf = (p: PetroleumProcess) => {
    const d = p as { updated_at?: string; created_at?: string };
    return d.updated_at ?? d.created_at ?? "";
};
const shortDate = (p: PetroleumProcess) => (dateOf(p) ? new Date(dateOf(p)).toLocaleDateString() : "");
const stepCount = (p: PetroleumProcess) => {
    const n = p.process_steps?.length ?? 0;
    return `${n} ${n === 1 ? "step" : "steps"}`;
};
const errorMessage = (err: unknown) => (err as { data?: { message?: string } })?.data?.message;

/** Petroleum application processes, laid out like the mining lists. One is on the website at a time. */
export default function PetroleumProcessList() {
    const router = useRouter();

    /* API */
    const { data = [], isLoading } = useGetPetroleumProcessesQuery();
    const [deleteProcess] = useDeletePetroleumProcessMutation();
    const [togglePublish] = useTogglePublishPetroleumProcessMutation();

    /* View mode */
    const [viewMode, setViewMode] = useState<"table" | "card">("card");

    /* Delete confirmation */
    const [toDelete, setToDelete] = useState<PetroleumProcess | null>(null);

    const live = data.find((p) => p.published);

    // Publishing one takes the others off the website, so say which one it replaces.
    const setPublished = async (item: PetroleumProcess) => {
        const publish = !item.published;
        const msg = !publish
            ? `Take “${item.title}” off the website? The application page will be empty until another process is published.`
            : live
              ? `Publish “${item.title}”? It replaces “${live.title}” on the website.`
              : `Publish “${item.title}” to the website?`;
        if (!confirm(msg)) return;
        try {
            await togglePublish(item.petroleum_process_id).unwrap();
            toast.success(publish ? "Published" : "Moved to drafts");
        } catch (err) {
            toast.error(errorMessage(err) || `Failed to ${publish ? "publish" : "unpublish"} process`);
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

    /* The live one first, then the newest */
    const filteredData = [...data]
        .sort((a, b) => Number(b.published) - Number(a.published) || new Date(dateOf(b)).getTime() - new Date(dateOf(a)).getTime())
        .filter((item) => !search || item.title?.toLowerCase().includes(search.toLowerCase()));
    const paginatedData = filteredData.slice(pageIndex * pageSize, pageIndex * pageSize + pageSize);

    /* Table columns */
    const columns: ColumnDef<PetroleumProcess>[] = [
        {
            id: "title",
            header: "Title",
            cell: ({ row }) => (
                <div>
                    <div className="font-medium text-[#2E3679]">{row.original.title}</div>
                    <div className="text-xs text-gray-500">{shortDate(row.original)}</div>
                </div>
            ),
        },
        {
            id: "steps",
            header: "Steps",
            cell: ({ row }) => (
                <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-xs font-medium border border-blue-100">{stepCount(row.original)}</span>
            ),
        },
        {
            id: "status",
            header: "Status",
            cell: ({ row }) => (
                <span className={`px-2 py-0.5 rounded text-xs font-semibold ${row.original.published ? "bg-green-100 text-green-700 border border-green-200" : "bg-gray-100 text-gray-700 border border-gray-200"}`}>
                    {row.original.published ? "Published" : "Draft"}
                </span>
            ),
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <div className="flex items-center gap-1">
                        <ComponentGuard anyPermissions={["PETROLEUM_PROCESSES:PUBLISH"]}>
                            <Button variant="ghost" size="icon" title={item.published ? "Unpublish" : "Publish"} onClick={() => setPublished(item)}>
                                <Globe className={`h-4 w-4 ${item.published ? "text-green-600" : "text-gray-400"}`} />
                            </Button>
                        </ComponentGuard>
                        <ComponentGuard anyPermissions={["PETROLEUM_PROCESSES:UPDATE"]}>
                            <Button variant="ghost" size="icon" title="Edit" onClick={() => router.push(EDIT(item.petroleum_process_id))}>
                                <Edit className="h-4 w-4 text-[#2E3679]" />
                            </Button>
                        </ComponentGuard>
                        <ComponentGuard anyPermissions={["PETROLEUM_PROCESSES:DELETE"]}>
                            <Button variant="ghost" size="icon" title="Delete" onClick={() => setToDelete(item)}>
                                <Trash className="h-4 w-4 text-destructive" />
                            </Button>
                        </ComponentGuard>
                    </div>
                );
            },
        },
    ];

    /* Top actions */
    const actions: ActionButton[] = [
        {
            label: "Create Process",
            icon: <Plus className="h-4 w-4" />,
            variant: "default",
            onClick: () => router.push(EDIT()),
            permissions: ["PETROLEUM_PROCESSES:CREATE"],
        },
    ];

    /* Actions under the preview */
    const previewActions = (item: PetroleumProcess) => (
        <>
            <ComponentGuard anyPermissions={["PETROLEUM_PROCESSES:UPDATE"]}>
                <Button onClick={() => router.push(EDIT(item.petroleum_process_id))}>
                    <Pencil className="mr-1 h-4 w-4" /> Edit
                </Button>
            </ComponentGuard>
            <ComponentGuard anyPermissions={["PETROLEUM_PROCESSES:PUBLISH"]}>
                <Button variant="outline" onClick={() => setPublished(item)}>
                    {item.published ? <EyeOff className="mr-1 h-4 w-4" /> : <Send className="mr-1 h-4 w-4" />}
                    {item.published ? "Unpublish" : "Publish"}
                </Button>
            </ComponentGuard>
            <ComponentGuard anyPermissions={["PETROLEUM_PROCESSES:DELETE"]}>
                <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setToDelete(item)}>
                    <Trash2 className="mr-1 h-4 w-4" /> Delete
                </Button>
            </ComponentGuard>
        </>
    );

    return (
        <>
            <TableLayout
                title="Petroleum Application Process"
                description="Manage the steps applicants follow for a petroleum licence. One process is on the website at a time."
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
                        previewNote="Applying for Petroleum page"
                        getId={(p) => p.petroleum_process_id}
                        getRow={(p) => ({
                            title: p.title,
                            meta: `${stepCount(p)}${shortDate(p) ? ` · ${shortDate(p)}` : ""}`,
                            icon: <ClipboardList className="h-4 w-4" />,
                            badge: p.published ? (
                                <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">Published</span>
                            ) : (
                                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">Draft</span>
                            ),
                        })}
                        renderPreview={(p) => (
                            <>
                                {!p.published && <PreviewNotice>Draft. Visitors don’t see this until it is published.</PreviewNotice>}
                                <ScaledPreview width={1280}>
                                    <PetroleumApplicationProcessView process={p} />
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
                description={
                    toDelete?.published
                        ? `“${toDelete.title}” is on the website. Deleting it leaves the application page empty.`
                        : `“${toDelete?.title ?? ""}” will be deleted. This cannot be undone.`
                }
                onConfirm={async () => {
                    if (!toDelete) return;
                    try {
                        await deleteProcess(toDelete.petroleum_process_id).unwrap();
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
