"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, Eye, Loader2, Plus, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ScaledPreview } from "@/components/common/ScaledPreview";

export type PartNavGroup = {
    key: string;
    label: string;
    /** Items inside the group, e.g. each document group. */
    items?: { key: string; label: string }[];
    /** Shows an "Add …" link under the items. */
    addLabel?: string;
    onAdd?: () => void;
};

/**
 * Long forms, one part at a time: the parts of the page on the left, the form
 * for the chosen part in the middle, and a preview zoomed to that part on the
 * right (or the whole page). Nothing is saved until Save; leaving with unsaved
 * changes asks first.
 */
export function PartsEditorLayout({
    heading,
    subtitle,
    itemName,
    nav,
    current,
    onSelect,
    partTitle,
    form,
    partPreview,
    wholePreview,
    previewNote,
    dirty,
    saving,
    saveLabel = "Save",
    onSave,
    onClose,
}: {
    heading: string;
    subtitle?: string;
    /** Used in the "discard changes?" question. */
    itemName: string;
    nav: PartNavGroup[];
    current: string;
    onSelect: (key: string) => void;
    partTitle: string;
    form: ReactNode;
    /** The chosen part as it shows on the website, at the width it has there. */
    partPreview: { node: ReactNode; width: number };
    wholePreview: { node: ReactNode; width: number };
    previewNote: string;
    dirty: boolean;
    saving: boolean;
    saveLabel?: string;
    onSave: () => void;
    onClose: () => void;
}) {
    const [whole, setWhole] = useState(false);
    const [askDiscard, setAskDiscard] = useState(false);
    const [phonePreview, setPhonePreview] = useState(false);

    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = "";
        };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    const leave = () => (dirty ? setAskDiscard(true) : onClose());

    const select = (key: string) => {
        onSelect(key);
        setWhole(false);
    };

    const navButton = (key: string, label: string, sub = false, count?: number) => {
        const active = current === key;
        return (
            <button
                type="button"
                onClick={() => select(key)}
                aria-current={active ? "true" : undefined}
                className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6A0A] ${
                    sub ? "min-h-9 px-3 text-sm" : "min-h-11 px-3 text-sm font-bold"
                } ${
                    active
                        ? "bg-[#FBF6E6] text-[#6B5108] shadow-[inset_3px_0_0_#8C6A0A]"
                        : sub
                          ? "text-gray-600 hover:bg-gray-50"
                          : "text-gray-900 hover:bg-gray-50"
                }`}
            >
                <span className="truncate" title={label}>{label}</span>
                {count !== undefined && <span className="flex-none text-xs font-semibold text-gray-500">{count}</span>}
            </button>
        );
    };

    const previewBox = (
        <>
            {/* One line in every mode, so the toggle below never jumps. */}
            <div className="mb-3 flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-xs text-gray-500" title={whole ? previewNote : "Zoomed to this part"}>
                    <span className="mr-2 font-bold uppercase tracking-wide">Public preview</span>
                    {whole ? previewNote : "zoomed to this part"}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-green-800">
                    <span className="h-2 w-2 rounded-full bg-green-600" aria-hidden />
                    {dirty ? "Live · not saved yet" : "Updates as you type"}
                </span>
            </div>
            <div className="mb-3 flex gap-2" role="group" aria-label="Preview size">
                {[
                    [false, "This part"],
                    [true, "Whole page"],
                ].map(([value, label]) => (
                    <button
                        key={String(label)}
                        type="button"
                        aria-pressed={whole === value}
                        onClick={() => setWhole(value as boolean)}
                        className={`min-h-9 rounded-full px-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6A0A] ${
                            whole === value ? "border-2 border-[#8C6A0A] bg-[#FBF6E6] text-[#6B5108]" : "border border-gray-300 bg-white text-gray-800 hover:bg-gray-50"
                        }`}
                    >
                        {label as string}
                    </button>
                ))}
            </div>
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-4">
                {whole ? (
                    <ScaledPreview width={wholePreview.width}>{wholePreview.node}</ScaledPreview>
                ) : (
                    // The gold frame marks the part being edited; padding keeps it off the content.
                    <div className="rounded-xl border-[3px] border-[#8C6A0A] bg-white p-3">
                        <ScaledPreview width={partPreview.width}>{partPreview.node}</ScaledPreview>
                    </div>
                )}
            </div>
        </>
    );

    return (
        <div className="w-full space-y-5 py-2">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold text-[#0B2A40]">{heading}</h1>
                    {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
                </div>
                <button
                    type="button"
                    onClick={leave}
                    className="inline-flex min-h-9 items-center gap-1 rounded-md px-1 text-sm font-bold text-[#8C6A0A] hover:text-[#6B5108] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6A0A]"
                >
                    <ChevronLeft className="h-4 w-4" aria-hidden /> Back to list
                </button>
            </div>

            <div className="xl:grid xl:grid-cols-[220px_minmax(0,1fr)] xl:items-start xl:gap-5">
                {/* Parts of the page */}
                <nav aria-label="Parts of the page" className="mb-4 rounded-xl border border-gray-200 bg-white p-2 xl:sticky xl:top-6 xl:mb-0 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto">
                    {/* Narrower screens: each group is a row of buttons. Wide screens: a column. */}
                    <ul className="divide-y divide-gray-100 xl:divide-y-0">
                        {nav.map((group) => (
                            <li key={group.key} className="min-w-0 py-1 max-xl:flex max-xl:flex-wrap max-xl:items-center max-xl:gap-1 xl:py-0">
                                <div className="max-xl:w-auto max-xl:[&>button]:w-auto">{navButton(group.key, group.label, false, group.items?.length)}</div>
                                {(group.items?.length || group.onAdd) && (
                                    <ul className="max-xl:flex max-xl:flex-wrap max-xl:gap-1 max-xl:[&_button]:w-auto xl:mb-1 xl:ml-2 xl:mt-0.5 xl:space-y-0.5 xl:border-l xl:border-gray-100 xl:pl-1">
                                        {group.items?.map((item) => (
                                            <li key={item.key}>{navButton(item.key, item.label, true)}</li>
                                        ))}
                                        {group.onAdd && (
                                            <li>
                                                <button
                                                    type="button"
                                                    onClick={group.onAdd}
                                                    className="flex min-h-9 w-full items-center gap-1.5 rounded-lg px-3 text-left text-sm font-semibold text-[#8C6A0A] hover:bg-[#FBF6E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6A0A]"
                                                >
                                                    <Plus className="h-3.5 w-3.5" aria-hidden /> {group.addLabel ?? "Add"}
                                                </button>
                                            </li>
                                        )}
                                    </ul>
                                )}
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-5">
                    {/* Form for the chosen part */}
                    <section aria-label={partTitle} className="rounded-xl border border-gray-200 bg-white p-4">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-lg font-bold text-[#0B2A40]">{partTitle}</h2>
                            <Button type="button" variant="outline" size="sm" className="lg:hidden" onClick={() => setPhonePreview(true)}>
                                <Eye className="mr-1 h-4 w-4" aria-hidden /> Preview
                            </Button>
                        </div>
                        <div className="space-y-4">{form}</div>
                    </section>

                    {/* Preview */}
                    <aside className="hidden rounded-2xl bg-gray-100 p-4 lg:sticky lg:top-6 lg:block lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
                        {previewBox}
                    </aside>
                </div>
            </div>

            {/* Save bar */}
            <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2CF8C] bg-[#FBF6E6] px-4 py-3 shadow-[0_-4px_12px_rgba(11,42,64,0.06)]">
                <span className="text-sm text-[#6B5108]" aria-live="polite">
                    {dirty ? <strong>Unsaved changes</strong> : "No changes yet"}
                </span>
                <span className="flex gap-2">
                    <Button type="button" variant="outline" onClick={leave} disabled={saving}>
                        Cancel
                    </Button>
                    <Button type="button" onClick={onSave} disabled={saving || !dirty} className="bg-[#8C6A0A] text-white hover:bg-[#6B5108]">
                        {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden /> : <Save className="mr-1 h-4 w-4" aria-hidden />}
                        {saving ? "Saving…" : saveLabel}
                    </Button>
                </span>
            </div>

            <Dialog open={phonePreview} onOpenChange={setPhonePreview}>
                <DialogContent className="max-h-[90vh] overflow-y-auto bg-gray-50">
                    <DialogHeader>
                        <DialogTitle>Public preview</DialogTitle>
                        <DialogDescription>{partTitle}{dirty ? " · not saved yet" : ""}</DialogDescription>
                    </DialogHeader>
                    {previewBox}
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={askDiscard}
                onOpenChange={setAskDiscard}
                title="Discard your changes?"
                description={`Your changes to “${itemName}” haven’t been saved. If you leave now they are lost.`}
                confirmLabel="Discard changes"
                onConfirm={async () => onClose()}
            />
        </div>
    );
}

/** A small "+ Add …" button for lists inside a part. */
export function AddRowButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-[#E2CF8C] text-sm font-bold text-[#6B5108] hover:bg-[#FBF6E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6A0A]"
        >
            <Plus className="h-4 w-4" aria-hidden /> {children}
        </button>
    );
}
