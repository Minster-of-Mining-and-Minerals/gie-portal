"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { Scale, Edit, EyeOff, Globe, Pencil, Plus, Send, Trash, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    useGetPetroleumRegulationProcessesQuery,
    useDeletePetroleumRegulationProcessMutation,
    useTogglePublishPetroleumRegulationProcessMutation,
} from "@/redux/api/petroleumRegulationProcessApi";
import { PetroleumRegulationProcess } from "@/redux/types/petroleumRegulationProcess";
import { regulationProfileName } from "./components/profileName";
import { DataTable } from "@/features/template/component/DataTable";
import { TableLayout } from "@/features/template/component/TableLayout";
import type { FilterField, ActionButton } from "@/types/tableLayout";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import { PreviewListLayout, PreviewNotice } from "@/components/common/PreviewListLayout";
import { ScaledPreview } from "@/components/common/ScaledPreview";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { PetroleumLegislationView } from "./PetroleumLegislationAndRegulationProcess";

const EDIT = (id?: string) => `/admin/sectors/petroleum/regulation-processes/create${id ? `?id=${id}` : ""}`;
const dateOf = (p: PetroleumRegulationProcess) => {
    const d = p as { updated_at?: string; created_at?: string };
    return d.updated_at ?? d.created_at ?? "";
};
const shortDate = (p: PetroleumRegulationProcess) => (dateOf(p) ? new Date(dateOf(p)).toLocaleDateString() : "");
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const contents = (p: PetroleumRegulationProcess) =>
    `${count(p.regulations?.length ?? 0, "regulation")} · ${count(p.attachments?.length ?? 0, "download")}`;
const nameOf = (p: PetroleumRegulationProcess) => regulationProfileName(p);
/** A profile is found by its regulations' and directives' titles. */
const searchText = (p: PetroleumRegulationProcess) =>
    [...(p.regulations ?? []).map((r) => r.title), ...(p.directives ?? []).map((d) => d.title)].join(" ").toLowerCase();
const errorMessage = (err: unknown) => (err as { data?: { message?: string } })?.data?.message;

/** Petroleum legislation & regulation profiles, laid out like the mining lists. One is on the website at a time. */
export default function PetroleumRegulationProcessList() {
    const router = useRouter();

    /* API */
    const { data = [], isLoading } = useGetPetroleumRegulationProcessesQuery();
    const [deleteProcess] = useDeletePetroleumRegulationProcessMutation();
    const [togglePublish] = useTogglePublishPetroleumRegulationProcessMutation();

    /* View mode */
    const [viewMode, setViewMode] = useState<"table" | "card">("card");

    /* Delete confirmation */
    const [toDelete, setToDelete] = useState<PetroleumRegulationProcess | null>(null);

    const live = data.find((p) => p.published);

    // Publishing one takes the others off the website, so say which one it replaces.
    const setPublished = async (item: PetroleumRegulationProcess) => {
        const publish = !item.published;
        const msg = !publish
            ? `Take “${nameOf(item)}” off the website? The legislation page will be empty until another profile is published.`
            : live
              ? `Publish “${nameOf(item)}”? It replaces “${nameOf(live)}” on the website.`
              : `Publish “${nameOf(item)}” to the website?`;
        if (!confirm(msg)) return;
        try {
            await togglePublish(item.petroleum_regulation_process_id).unwrap();
            toast.success(publish ? "Published" : "Moved to drafts");
        } catch (err) {
            toast.error(errorMessage(err) || `Failed to ${publish ? "publish" : "unpublish"} profile`);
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
        .sort((a, b) => Number(!!b.published) - Number(!!a.published) || new Date(dateOf(b)).getTime() - new Date(dateOf(a)).getTime())
        .filter((item) => !search || searchText(item).includes(search.toLowerCase()));
    const paginatedData = filteredData.slice(pageIndex * pageSize, pageIndex * pageSize + pageSize);

    /* Table columns */
    const columns: ColumnDef<PetroleumRegulationProcess>[] = [
        {
            id: "title",
            header: "Title",
            cell: ({ row }) => (
                <div>
                    <div className="font-medium text-[#2E3679]">{nameOf(row.original)}</div>
                    <div className="text-xs text-gray-500">{shortDate(row.original)}</div>
                </div>
            ),
        },
        {
            id: "contents",
            header: "Contents",
            cell: ({ row }) => (
                <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-xs font-medium border border-blue-100">{contents(row.original)}</span>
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
                        <ComponentGuard anyPermissions={["PETROLEUM_REGULATION_PROCESSES:UPDATE"]}>
                            <Button variant="ghost" size="icon" title={item.published ? "Unpublish" : "Publish"} onClick={() => setPublished(item)}>
                                <Globe className={`h-4 w-4 ${item.published ? "text-green-600" : "text-gray-400"}`} />
                            </Button>
                        </ComponentGuard>
                        <ComponentGuard anyPermissions={["PETROLEUM_REGULATION_PROCESSES:UPDATE"]}>
                            <Button variant="ghost" size="icon" title="Edit" onClick={() => router.push(EDIT(item.petroleum_regulation_process_id))}>
                                <Edit className="h-4 w-4 text-[#2E3679]" />
                            </Button>
                        </ComponentGuard>
                        <ComponentGuard anyPermissions={["PETROLEUM_REGULATION_PROCESSES:DELETE"]}>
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
            label: "Create Profile",
            icon: <Plus className="h-4 w-4" />,
            variant: "default",
            onClick: () => router.push(EDIT()),
            permissions: ["PETROLEUM_REGULATION_PROCESSES:CREATE"],
        },
    ];

    /* Actions under the preview */
    const previewActions = (item: PetroleumRegulationProcess) => (
        <>
            <ComponentGuard anyPermissions={["PETROLEUM_REGULATION_PROCESSES:UPDATE"]}>
                <Button onClick={() => router.push(EDIT(item.petroleum_regulation_process_id))}>
                    <Pencil className="mr-1 h-4 w-4" /> Edit
                </Button>
            </ComponentGuard>
            <ComponentGuard anyPermissions={["PETROLEUM_REGULATION_PROCESSES:UPDATE"]}>
                <Button variant="outline" onClick={() => setPublished(item)}>
                    {item.published ? <EyeOff className="mr-1 h-4 w-4" /> : <Send className="mr-1 h-4 w-4" />}
                    {item.published ? "Unpublish" : "Publish"}
                </Button>
            </ComponentGuard>
            <ComponentGuard anyPermissions={["PETROLEUM_REGULATION_PROCESSES:DELETE"]}>
                <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setToDelete(item)}>
                    <Trash2 className="mr-1 h-4 w-4" /> Delete
                </Button>
            </ComponentGuard>
        </>
    );

    return (
        <>
            <TableLayout
                title="Petroleum Legislation & Regulation"
                description="Manage the regulations, directives and documents that govern petroleum. One profile is on the website at a time."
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
                        emptyText={search ? "No profiles match your search." : "No profiles yet."}
                        previewNote="Legislation and Regulation page"
                        getId={(p) => p.petroleum_regulation_process_id}
                        getRow={(p) => ({
                            title: nameOf(p),
                            meta: `${contents(p)}${shortDate(p) ? ` · ${shortDate(p)}` : ""}`,
                            icon: <Scale className="h-4 w-4" />,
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
                                    <PetroleumLegislationView profile={p} />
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
                title="Delete this profile?"
                description={
                    toDelete?.published
                        ? `“${nameOf(toDelete)}” is on the website. Deleting it leaves the legislation page empty.`
                        : `“${toDelete ? nameOf(toDelete) : ""}” will be deleted. This cannot be undone.`
                }
                onConfirm={async () => {
                    if (!toDelete) return;
                    try {
                        await deleteProcess(toDelete.petroleum_regulation_process_id).unwrap();
                        toast.success("Profile deleted");
                    } catch (e) {
                        toast.error("Could not delete the profile. Please try again.");
                        throw e;
                    }
                }}
            />
        </>
    );
}
