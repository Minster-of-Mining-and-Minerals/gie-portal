"use client";

import { useState, type ReactNode } from "react";
import { MoveHorizontal, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { estimateReadingTime, formatReadingRange, type ReadingTimeEstimate } from "@/utils/newsMapper";

type Props = {
    /** The typed value: "4", "3-5" or "3–5"; empty means "work it out from the text". */
    value: string;
    onChange: (value: string) => void;
    /** The article body, used for the estimate. */
    contentHtml: string;
};

type ParsedReadTime = { min: number; max: number | null };

const inRange = (n: number) => Number.isInteger(n) && n >= 1 && n <= 120;

/**
 * Reads the field: "4" → 4, "3-5" or "3–5" → 3 to 5, "4-4" → 4.
 * Returns null when empty, or "invalid".
 */
export const parseReadTime = (value: string): ParsedReadTime | null | "invalid" => {
    const text = value.trim();
    if (!text) return null;
    const match = text.match(/^(\d+)\s*(?:[-–—]|to)\s*(\d+)$/i);
    if (match) {
        const min = Number(match[1]);
        const max = Number(match[2]);
        if (!inRange(min) || !inRange(max) || max < min) return "invalid";
        return { min, max: max > min ? max : null };
    }
    const n = Number(text);
    return /^\d+$/.test(text) && inRange(n) ? { min: n, max: null } : "invalid";
};

export const isReadTimeValid = (value: string) => parseReadTime(value) !== "invalid";

/** What the API expects: both nulls for automatic, a low end, and a high end for a range. */
export const toReadTimePayload = (value: string) => {
    const parsed = parseReadTime(value);
    const set = parsed && parsed !== "invalid" ? parsed : null;
    return { read_time_minutes: set?.min ?? null, read_time_max_minutes: set?.max ?? null };
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "780 words, 2 images, 1 video": what the estimate is based on. */
const describe = (e: ReadingTimeEstimate) =>
    [
        plural(e.words, "word"),
        e.images ? plural(e.images, "image") : "",
        e.videos ? plural(e.videos, "video") : "",
    ]
        .filter(Boolean)
        .join(", ");

type Kind = "exact" | "range";

export function ReadTimeField({ value, onChange, contentHtml }: Props) {
    const estimate = estimateReadingTime(contentHtml);
    const isEmpty = estimate.words + estimate.images + estimate.videos === 0;
    const range = formatReadingRange(estimate);
    const hasRange = estimate.slowMinutes > estimate.minutes;
    const suggestion: Record<Kind, string> = { exact: String(estimate.minutes), range };

    /** What a button last filled in, to spot when the text has moved on. */
    const [filled, setFilled] = useState<{ kind: Kind; text: string } | null>(null);

    const parsed = parseReadTime(value);
    const invalid = parsed === "invalid";
    const fromButton = filled !== null && value === filled.text;
    const outdated = fromButton && filled.text !== suggestion[filled.kind];
    const shown =
        parsed && parsed !== "invalid"
            ? formatReadingRange({ minutes: parsed.min, slowMinutes: parsed.max ?? parsed.min })
            : "";

    const fill = (kind: Kind) => {
        setFilled({ kind, text: suggestion[kind] });
        onChange(suggestion[kind]);
    };

    const basis = `${describe(estimate)}${hasRange ? ", typical to slow reader" : ""}`;
    let hint: ReactNode;
    if (invalid) {
        hint = (
            <span className="text-red-600">
                Enter a number like 4 or a range like 3-5, from 1 to 120 minutes, or leave it empty.
            </span>
        );
    } else if (isEmpty) {
        hint = "Write the article first to get an estimate. Leave empty to work it out from the text.";
    } else if (outdated && filled) {
        hint = (
            <span className="text-[#8C6A0A]">
                Text changed, new {filled.kind === "range" ? "range" : "estimate"}: {suggestion[filled.kind]} min (
                {basis}).
            </span>
        );
    } else if (shown) {
        hint = `Readers will see "${shown} min read". The estimate for this text is ${range} min (${basis}). Leave empty to keep it automatic.`;
    } else {
        hint = `Readers will see "${range} min read" (${basis}), updated as the text changes. Type a number or a range to fix it.`;
    }

    const buttonClass = "shrink-0 border-[#8C6A0A] text-[#8C6A0A] hover:bg-[#FBF6E6] hover:text-[#6B5108]";
    const isCurrent = (kind: Kind) => fromButton && !outdated && filled?.kind === kind;

    return (
        <div className="space-y-2">
            <Label htmlFor="read-time">Read time (minutes)</Label>
            <div className="flex flex-wrap gap-2">
                <Input
                    id="read-time"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={isEmpty ? "Automatic" : `Automatic: ${range} min`}
                    aria-invalid={invalid}
                    aria-describedby="read-time-hint"
                    className={`min-w-[8rem] flex-1 ${invalid ? "border-red-600" : ""}`}
                />
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => fill("exact")}
                    disabled={isEmpty || isCurrent("exact")}
                    title={isEmpty ? "Write the article first" : `Fill in ${suggestion.exact} min, the time for a typical reader`}
                    className={buttonClass}
                >
                    <Timer className="h-4 w-4" aria-hidden />
                    {outdated && filled?.kind === "exact" ? "Update" : "Exact"}
                    {!isEmpty && <span className="font-normal opacity-80">{suggestion.exact} min</span>}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => fill("range")}
                    disabled={isEmpty || !hasRange || isCurrent("range")}
                    title={
                        isEmpty
                            ? "Write the article first"
                            : hasRange
                              ? `Fill in ${range} min, from a typical reader to a slow one`
                              : "This article is too short for a range"
                    }
                    className={buttonClass}
                >
                    <MoveHorizontal className="h-4 w-4" aria-hidden />
                    {outdated && filled?.kind === "range" ? "Update" : "Range"}
                    {!isEmpty && hasRange && <span className="font-normal opacity-80">{range} min</span>}
                </Button>
            </div>
            <p id="read-time-hint" className="text-xs text-gray-500">
                {hint}
            </p>
        </div>
    );
}
