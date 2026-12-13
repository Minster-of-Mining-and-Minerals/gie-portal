"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldLabel } from "@/components/common/EditWithPreview";
import { AddRowButton } from "@/components/common/PartsEditorLayout";

/** A list of short lines, e.g. objectives, requirements or steps. */
export function StringListField({
    label,
    hint,
    items,
    onChange,
    addLabel,
    itemLabel,
    numbered = false,
}: {
    label: string;
    hint?: string;
    items: string[];
    onChange: (items: string[]) => void;
    addLabel: string;
    /** e.g. "Objective" → "Objective 2". */
    itemLabel: string;
    numbered?: boolean;
}) {
    return (
        <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-gray-800">
                {label}
                {hint && <span className="ml-1.5 font-normal text-gray-500">{hint}</span>}
            </legend>
            <ul className="mb-2 space-y-2">
                {items.map((item, i) => (
                    <li key={i} className="flex items-center gap-2">
                        {numbered && <span className="w-5 flex-none text-right text-xs font-bold text-gray-500">{i + 1}.</span>}
                        <Input
                            aria-label={`${itemLabel} ${i + 1}`}
                            value={item}
                            onChange={(e) => onChange(items.map((v, j) => (j === i ? e.target.value : v)))}
                            className="h-9 text-sm"
                        />
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 flex-none text-red-600 hover:bg-red-50 hover:text-red-700"
                            aria-label={`Remove ${itemLabel.toLowerCase()} ${i + 1}`}
                            onClick={() => onChange(items.filter((_, j) => j !== i))}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </li>
                ))}
            </ul>
            <AddRowButton onClick={() => onChange([...items, ""])}>{addLabel}</AddRowButton>
        </fieldset>
    );
}

/** A colour swatch plus its hex code. */
export function ColorField({ id, label, hint, value, fallback, onChange }: { id: string; label: string; hint?: string; value: string; fallback: string; onChange: (v: string) => void }) {
    // The colour picker only understands #rrggbb.
    const pickerValue = /^#[0-9a-f]{6}/i.test(value) ? value.slice(0, 7) : fallback;
    return (
        <div>
            <FieldLabel htmlFor={id} hint={hint}>{label}</FieldLabel>
            <div className="flex items-center gap-2">
                <input
                    type="color"
                    aria-label={`${label} picker`}
                    value={pickerValue}
                    onChange={(e) => onChange(e.target.value)}
                    className="h-9 w-11 flex-none cursor-pointer rounded-md border border-gray-300 bg-white p-1"
                />
                <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={fallback} className="h-9 font-mono text-sm" />
            </div>
        </div>
    );
}

/** "Remove this …" at the bottom of a part. It only takes effect on Save. */
export function RemovePartButton({ onClick, children }: { onClick: () => void; children: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="min-h-9 self-start rounded-md px-1 text-sm font-bold text-red-700 hover:text-red-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
        >
            {children}
        </button>
    );
}

/** A box for one item inside a part (a content block, a service card…). */
export function SubItem({ title, onRemove, removeLabel, children }: { title: string; onRemove: () => void; removeLabel: string; children: React.ReactNode }) {
    return (
        <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
            <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-bold text-gray-800" title={title}>{title}</p>
                <Button type="button" variant="ghost" size="icon" className="h-9 w-9 flex-none text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={removeLabel} onClick={onRemove}>
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
            {children}
        </div>
    );
}

let seq = 0;
/** A local id for items that are not saved yet. */
export const localId = () => `n${Date.now().toString(36)}${(seq++).toString(36)}`;
