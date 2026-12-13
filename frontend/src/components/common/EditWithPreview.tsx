"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ChevronLeft, Eye, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

/**
 * Edit an item while looking at its public look. The form takes the list's place
 * on the left and the preview on the right follows every change. Nothing is saved
 * until Save; leaving with unsaved changes asks first.
 * On phones the preview opens in a pop-up from the "Preview" button.
 */
export function EditWithPreview({
    heading,
    title,
    itemName,
    dirty,
    saving,
    saveLabel = "Save",
    onSave,
    onClose,
    previewNote,
    preview,
    children,
    after,
}: {
    /** Page heading, e.g. "Gemstones". */
    heading: string;
    /** Form heading, e.g. "Edit Ethiopian Opal". */
    title: string;
    /** Used in the "discard changes?" question. */
    itemName: string;
    dirty: boolean;
    saving: boolean;
    saveLabel?: string;
    onSave: () => void;
    /** Go back to the list. Called after the user agrees to drop unsaved changes. */
    onClose: () => void;
    /** Where this shows on the website, e.g. "Gemstones page · card". */
    previewNote: string;
    preview: ReactNode;
    /** The fields. */
    children: ReactNode;
    /** Shown under the form card, for parts that save on their own (e.g. sub-classes). */
    after?: ReactNode;
}) {
    const [askDiscard, setAskDiscard] = useState(false);
    const [phonePreview, setPhonePreview] = useState(false);

    // Closing the tab or reloading with unsaved changes asks first.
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

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (!saving) onSave();
    };

    const previewHeader = (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-gray-500">
            <span>
                <span className="mr-2 font-bold uppercase tracking-wide">Public preview</span>
                {previewNote}
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-green-800">
                <span className="h-2 w-2 rounded-full bg-green-600" aria-hidden />
                {dirty ? "Updates as you type · not saved yet" : "Updates as you type"}
            </span>
        </div>
    );

    return (
        <div className="w-full space-y-5 py-2">
            <div>
                <h1 className="text-2xl font-bold text-[#0B2A40]">{heading}</h1>
                <p className="mt-0.5 text-sm text-gray-500">The list comes back when you save or cancel.</p>
            </div>

            <div className="lg:grid lg:grid-cols-[minmax(340px,460px)_minmax(0,1fr)] lg:items-start lg:gap-6">
                <div className="min-w-0 space-y-4">
                    <form onSubmit={submit} className="rounded-xl border border-gray-200 bg-white" noValidate>
                        <div className="space-y-4 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                    type="button"
                                    onClick={leave}
                                    className="-ml-1 inline-flex min-h-9 items-center gap-1 rounded-md px-1 text-sm font-bold text-[#8C6A0A] hover:text-[#6B5108] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6A0A]"
                                >
                                    <ChevronLeft className="h-4 w-4" aria-hidden /> Back to list
                                </button>
                                <Button type="button" variant="outline" size="sm" className="lg:hidden" onClick={() => setPhonePreview(true)}>
                                    <Eye className="mr-1 h-4 w-4" aria-hidden /> Preview
                                </Button>
                            </div>
                            <h2 className="text-lg font-bold text-[#0B2A40]">{title}</h2>
                            {children}
                        </div>

                        {/* Save bar stays in view while the form scrolls */}
                        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-b-xl border-t border-[#E2CF8C] bg-[#FBF6E6] px-4 py-3">
                            <span className="text-sm text-[#6B5108]" aria-live="polite">
                                {dirty ? <><strong>Unsaved changes</strong></> : "No changes yet"}
                            </span>
                            <span className="flex gap-2">
                                <Button type="button" variant="outline" onClick={leave} disabled={saving}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={saving || !dirty} className="bg-[#8C6A0A] text-white hover:bg-[#6B5108]">
                                    {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden /> : <Save className="mr-1 h-4 w-4" aria-hidden />}
                                    {saving ? "Saving…" : saveLabel}
                                </Button>
                            </span>
                        </div>
                    </form>
                    {after}
                </div>

                {/* Live preview, wide screens */}
                <aside className="hidden lg:sticky lg:top-6 lg:block lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
                    <div className="rounded-2xl bg-gray-100 p-4">
                        {previewHeader}
                        <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-4">{preview}</div>
                    </div>
                </aside>
            </div>

            {/* Phones: preview in a pop-up */}
            <Dialog open={phonePreview} onOpenChange={setPhonePreview}>
                <DialogContent className="max-h-[90vh] overflow-y-auto bg-gray-50">
                    <DialogHeader>
                        <DialogTitle>Public preview</DialogTitle>
                        <DialogDescription>
                            {previewNote}
                            {dirty ? " · not saved yet" : ""}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white p-3">{preview}</div>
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

/** A label with an optional hint, used by the inline editors. */
export function FieldLabel({ htmlFor, children, hint, required }: { htmlFor?: string; children: ReactNode; hint?: string; required?: boolean }) {
    return (
        <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-gray-800">
            {children}
            {required && <span className="text-red-600"> *</span>}
            {hint && <span className="ml-1.5 font-normal text-gray-500">{hint}</span>}
        </label>
    );
}
