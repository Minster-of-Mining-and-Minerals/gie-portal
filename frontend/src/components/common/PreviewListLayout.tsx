"use client";

import { useState, type ReactNode } from "react";
import { EyeOff, Loader2 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

/** A short amber note above a preview, e.g. "Draft. Visitors don't see this yet." */
export function PreviewNotice({ children }: { children: ReactNode }) {
    return (
        <p className="mb-3 flex items-start gap-2 rounded-lg bg-[#FDF1DC] px-3 py-2 text-sm text-[#7A3E00]">
            <EyeOff className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
            <span>{children}</span>
        </p>
    );
}

export type PreviewListRow = {
    title: string;
    meta?: string;
    badge?: ReactNode;
    icon?: ReactNode;
    /** Show the row indented under the one before it (e.g. a sub-item). */
    indent?: boolean;
};

/**
 * A compact list on the left and the selected item's public look on the right.
 * The actions (Edit, Publish, Delete…) sit under the preview. On phones there is
 * no room for the side panel, so tapping an item opens the preview in a pop-up.
 */
export function PreviewListLayout<T>({
    items,
    getId,
    getRow,
    renderPreview,
    renderActions,
    previewNote,
    isLoading,
    emptyText,
    initialSelectedId,
}: {
    items: T[];
    getId: (item: T) => string;
    getRow: (item: T) => PreviewListRow;
    renderPreview: (item: T) => ReactNode;
    renderActions: (item: T) => ReactNode;
    /** Where this shows on the website, e.g. "Mining page · snapshot section". */
    previewNote: string;
    isLoading?: boolean;
    emptyText: string;
    /** Item to show first, e.g. the one just edited. */
    initialSelectedId?: string;
}) {
    const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId ?? null);
    const [popup, setPopup] = useState<T | null>(null);

    // The clicked item, else the first one shown.
    const selected = items.find((i) => getId(i) === selectedId) ?? items[0] ?? null;

    const pick = (item: T) => {
        setSelectedId(getId(item));
        if (!window.matchMedia("(min-width: 1024px)").matches) setPopup(item);
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <p className="rounded-xl border-2 border-dashed py-12 text-center text-sm text-gray-500">{emptyText}</p>
        );
    }

    return (
        <>
            <div className="lg:grid lg:grid-cols-[minmax(260px,340px)_minmax(0,1fr)] lg:items-start lg:gap-6">
                {/* List */}
                <div className="rounded-xl border border-gray-200 bg-white p-2">
                    <ul className="space-y-1">
                        {items.map((item) => {
                            const row = getRow(item);
                            const isSelected = selected !== null && getId(selected) === getId(item);
                            return (
                                <li key={getId(item)}>
                                    <button
                                        type="button"
                                        onClick={() => pick(item)}
                                        aria-pressed={isSelected}
                                        className={`flex w-full items-center gap-3 rounded-lg py-2.5 pr-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6A0A] ${
                                            row.indent ? "pl-11" : "pl-3"
                                        } ${isSelected ? "bg-[#FBF6E6] ring-1 ring-[#E2CF8C]" : "hover:bg-gray-50"}`}
                                    >
                                        {row.icon && !row.indent && (
                                            <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#FBF6E6] text-[#8C6A0A]">
                                                {row.icon}
                                            </span>
                                        )}
                                        <span className="min-w-0 flex-1">
                                            <span
                                                className={`block truncate text-sm text-gray-900 ${row.indent ? "font-medium" : "font-semibold"}`}
                                                title={row.title}
                                            >
                                                {row.title}
                                            </span>
                                            {row.meta && <span className="block truncate text-xs text-gray-500">{row.meta}</span>}
                                        </span>
                                        {row.badge}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    <p className="px-3 pb-1 pt-2 text-xs text-gray-500">Click an item to preview it.</p>
                </div>

                {/* Preview panel, wide screens only */}
                <aside className="hidden lg:sticky lg:top-6 lg:block">
                    {selected && (
                        <div className="rounded-2xl bg-gray-100 p-4">
                            <p className="mb-3 text-xs text-gray-500">
                                <span className="mr-2 font-bold uppercase tracking-wide">Public preview</span>
                                {previewNote}
                            </p>
                            <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-4">
                                {renderPreview(selected)}
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">{renderActions(selected)}</div>
                        </div>
                    )}
                </aside>
            </div>

            {/* Phones: preview in a pop-up */}
            <Dialog open={!!popup} onOpenChange={(o) => !o && setPopup(null)}>
                <DialogContent className="max-h-[90vh] overflow-y-auto bg-gray-50">
                    <DialogHeader>
                        <DialogTitle>Public preview</DialogTitle>
                        <DialogDescription>{previewNote}</DialogDescription>
                    </DialogHeader>
                    {popup && (
                        <>
                            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white p-3">{renderPreview(popup)}</div>
                            <div className="flex flex-wrap gap-2">{renderActions(popup)}</div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
