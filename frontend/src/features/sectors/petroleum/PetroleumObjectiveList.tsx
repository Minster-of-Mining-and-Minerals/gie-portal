"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { Edit, Pencil, Plus, Star, Target, Trash, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    useGetPetroleumObjectivesQuery,
    useDeletePetroleumObjectiveMutation,
    useUpdatePetroleumObjectiveMutation,
} from "@/redux/api/petroleumObjectiveApi";
import { PetroleumObjective } from "@/redux/types/petroleumObjective";
import { DataTable } from "@/features/template/component/DataTable";
import { TableLayout } from "@/features/template/component/TableLayout";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import { PreviewListLayout } from "@/components/common/PreviewListLayout";
import { ScaledPreview } from "@/components/common/ScaledPreview";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { PetroleumObjectivesView } from "@/components/pages/sector/PetroleumObjectivePage";

const EDIT = (id?: string) => `/admin/sectors/petroleum/objectives/create${id ? `?id=${id}` : ""}`;
const shortDate = (o: PetroleumObjective) => {
    const d = o.updated_at ?? o.created_at;
    return d ? new Date(d).toLocaleDateString() : "";
};
const imageCount = (o: PetroleumObjective) => {
    const n = o.attachments?.length ?? 0;
    return `${n} ${n === 1 ? "image" : "images"}`;
};

/** The objective's own fields, so a type change keeps everything else as it is. */
const asPayload = (o: PetroleumObjective, type: "headline" | "others") => ({
    title: o.title,
    type,
    description: o.description || o.title,
    content: o.content ?? "",
    objectives: o.objectives ?? [],
});

/** Petroleum objectives, laid out like the mining lists. All of them are on the website. */
export default function PetroleumObjectiveList() {
    const router = useRouter();

    /* API */
    const { data = [], isLoading } = useGetPetroleumObjectivesQuery();
    const [deleteObjective] = useDeletePetroleumObjectiveMutation();
    const [updateObjective] = useUpdatePetroleumObjectiveMutation();

    /* View mode */
    const [viewMode, setViewMode] = useState<"table" | "card">("card");

    /* Delete confirmation */
    const [toDelete, setToDelete] = useState<PetroleumObjective | null>(null);

    const headline = data.find((o) => o.type === "headline");

    // Only one headline is allowed, so the current one steps down first.
    const makeHeadline = async (o: PetroleumObjective) => {
        const msg = headline
            ? `Make “${o.title}” the headline? “${headline.title}” moves into the list below it.`
            : `Make “${o.title}” the headline of the petroleum page?`;
        if (!confirm(msg)) return;
        try {
            if (headline) await updateObjective({ id: headline.petroleum_objective_id, data: asPayload(headline, "others") }).unwrap();
            await updateObjective({ id: o.petroleum_objective_id, data: asPayload(o, "headline") }).unwrap();
            toast.success(`“${o.title}” is now the headline`);
        } catch (err) {
            toast.error((err as { data?: { message?: string } })?.data?.message || "Could not change the headline");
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

    /* In page order: the headline, then the others */
    const ordered = headline ? [headline, ...data.filter((o) => o !== headline)] : data;
    const filteredData = ordered.filter((o) => !search || o.title?.toLowerCase().includes(search.toLowerCase()));
    const paginatedData = filteredData.slice(pageIndex * pageSize, pageIndex * pageSize + pageSize);

    const typeBadge = (o: PetroleumObjective) =>
        o.type === "headline" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                <Star className="h-3 w-3 fill-current" aria-hidden /> Headline
            </span>
        ) : (
            <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">Published</span>
        );

    /* Table columns */
    const columns: ColumnDef<PetroleumObjective>[] = [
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
            id: "images",
            header: "Images",
            cell: ({ row }) => (
                <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-xs font-medium border border-blue-100">{imageCount(row.original)}</span>
            ),
        },
        { id: "type", header: "Place", cell: ({ row }) => typeBadge(row.original) },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <div className="flex items-center gap-1">
                        {item.type !== "headline" && (
                            <ComponentGuard anyPermissions={["PETROLEUM_PROCESSES:UPDATE"]}>
                                <Button variant="ghost" size="icon" title="Make headline" onClick={() => makeHeadline(item)}>
                                    <Star className="h-4 w-4 text-amber-600" />
                                </Button>
                            </ComponentGuard>
                        )}
                        <ComponentGuard anyPermissions={["PETROLEUM_PROCESSES:UPDATE"]}>
                            <Button variant="ghost" size="icon" title="Edit" onClick={() => router.push(EDIT(item.petroleum_objective_id))}>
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
            label: "Create Objective",
            icon: <Plus className="h-4 w-4" />,
            variant: "default",
            onClick: () => router.push(EDIT()),
            permissions: ["PETROLEUM_PROCESSES:CREATE"],
        },
    ];

    /* Actions under the preview */
    const previewActions = (item: PetroleumObjective) => (
        <>
            <ComponentGuard anyPermissions={["PETROLEUM_PROCESSES:UPDATE"]}>
                <Button onClick={() => router.push(EDIT(item.petroleum_objective_id))}>
                    <Pencil className="mr-1 h-4 w-4" /> Edit
                </Button>
                {item.type !== "headline" && (
                    <Button variant="outline" onClick={() => makeHeadline(item)}>
                        <Star className="mr-1 h-4 w-4" /> Make headline
                    </Button>
                )}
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
                title="Petroleum Objectives"
                description="Manage the objectives on the petroleum page. The headline leads the page; the others follow in this order."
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
                        emptyText={search ? "No objectives match your search." : "No objectives yet."}
                        previewNote="Opportunities in Petroleum page"
                        getId={(o) => o.petroleum_objective_id}
                        getRow={(o) => ({
                            title: o.title,
                            meta: `${imageCount(o)}${shortDate(o) ? ` · ${shortDate(o)}` : ""}`,
                            icon: <Target className="h-4 w-4" />,
                            badge: typeBadge(o),
                        })}
                        renderPreview={(o) => (
                            <ScaledPreview width={1280}>
                                <PetroleumObjectivesView objectives={[o]} />
                            </ScaledPreview>
                        )}
                        renderActions={previewActions}
                    />
                )}
            </TableLayout>

            <ConfirmDialog
                open={!!toDelete}
                onOpenChange={(o) => !o && setToDelete(null)}
                title="Delete this objective?"
                description={`“${toDelete?.title ?? ""}” will be removed from the petroleum page straight away.`}
                onConfirm={async () => {
                    if (!toDelete) return;
                    try {
                        await deleteObjective(toDelete.petroleum_objective_id).unwrap();
                        toast.success("Objective deleted");
                    } catch (e) {
                        toast.error("Could not delete the objective. Please try again.");
                        throw e;
                    }
                }}
            />
        </>
    );
}
