// utils/newsMapper.ts
import { getImageUrl, type AttachmentLike } from "./fileUrl";

const API_BASE_URL = process.env.NEXT_PUBLIC_BASE;
export const extractExcerpt = (content: any, maxLength = 160) => {
    if (!content) return "";

    let parsedContent = content;

    // Handle stringified Quill Delta JSON from the API
    if (
        typeof parsedContent === "string" &&
        parsedContent.trim().startsWith("{") &&
        parsedContent.includes('"ops"')
    ) {
        try {
            parsedContent = JSON.parse(parsedContent);
        } catch {
            // fall through to plain string handling
        }
    }

    let text = "";

    // Handle Quill Delta
    if (parsedContent?.ops) {
        text = parsedContent.ops
            .map((op: any) => (typeof op.insert === "string" ? op.insert : ""))
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();
    }
    // Handle HTML or plain text string
    else if (typeof parsedContent === "string") {
        text = parsedContent
            .replace(/<[^>]*>/g, " ") // Strip HTML tags
            .replace(/&nbsp;/g, " ")  // Replace non-breaking spaces
            .replace(/&amp;/g, "&")   // Replace ampersands
            .replace(/&lt;/g, "<")    // Replace less-than
            .replace(/&gt;/g, ">")    // Replace greater-than
            .replace(/&quot;/g, '"')  // Replace quotes
            .replace(/&#39;/g, "'")   // Replace single quotes
            .replace(/\s+/g, " ")     // Normalize whitespace
            .trim();
    }

    if (!text) return "";

    return text.slice(0, maxLength) + (text.length > maxLength ? "..." : "");
};

export function extractHeadlineImage(attachments: any[]) {
    if (!attachments || attachments.length === 0) return null;

    // The cover chosen in the admin wins; otherwise the first headline item.
    let headline =
        attachments.find((a) => a.is_cover && a.attachment?.file_path) ??
        attachments.find((a) => a.category === "headline" && a.attachment?.file_path);

    // Fallback for events that don't have category='headline'
    if (!headline) {
        headline = attachments.find((a) => a.attachment?.file_path);
    }

    if (!headline) return null;

    const url = getImageUrl(headline.attachment, "large");

    const ext = headline.attachment.file_path.split(".").pop()?.toLowerCase();

    return {
        url,
        type: ext === "mp4" || ext === "webm" || ext === "ogg" ? "video" : "image",
    };
}

export function extractAllHeadlineAttachments(attachments: any[]) {
    if (!attachments || attachments.length === 0) return [];

    // Filter only headline attachments that have a valid file path
    let headlines = attachments.filter(
        (a) => a.category === "headline" && a.attachment?.file_path
    );

    // Fallback for events where attachments lack category
    if (headlines.length === 0) {
        headlines = attachments.filter((a) => a.attachment?.file_path);
    }

    // Cover first, so the gallery opens on it.
    headlines = [...headlines].sort((a, b) => Number(!!b.is_cover) - Number(!!a.is_cover));

    return headlines.map((att) => {
        const url = getImageUrl(att.attachment, "large");
        const ext = att.attachment.file_path.split(".").pop()?.toLowerCase();

        return {
            url,
            type: ext === "mp4" || ext === "webm" || ext === "ogg" ? "video" : "image",
        };
    });
}

export const extractTags = (tagLinks: any[]) =>
    tagLinks?.map(t => t.tag?.name).filter(Boolean) || [];

/** A typical reader, and a slow one (or someone reading in a second language). */
const WORDS_PER_MINUTE = 200;
const SLOW_WORDS_PER_MINUTE = 100;
const SECONDS_PER_VIDEO = 30;

/** Counts the pictures and videos placed inside the article body (not the header slider). */
const countEmbeds = (content: unknown) => {
    if (typeof content === "string" && !(content.trim().startsWith("{") && content.includes('"ops"'))) {
        return {
            images: (content.match(/<img\b/gi) ?? []).length,
            videos: (content.match(/<(iframe|video)\b/gi) ?? []).length,
        };
    }
    let delta: unknown = content;
    if (typeof content === "string") {
        try {
            delta = JSON.parse(content);
        } catch {
            return { images: 0, videos: 0 };
        }
    }
    const ops = (delta as { ops?: { insert?: unknown }[] } | null)?.ops ?? [];
    const embed = (key: string) =>
        ops.filter((op) => typeof op.insert === "object" && op.insert !== null && key in op.insert).length;
    return { images: embed("image"), videos: embed("video") };
};

export type ReadingTimeEstimate = {
    /** Minutes for a typical reader. */
    minutes: number;
    /** Minutes for a slow reader; never less than `minutes`. */
    slowMinutes: number;
    words: number;
    images: number;
    videos: number;
};

/**
 * Predicts how long an article takes to read:
 * - words at about 200 a minute (100 for a slow reader);
 * - pictures in the body: 12 s for the first, 1 s less for each next one, never under 3 s;
 * - each embedded video: 30 s, since its real length isn't known.
 * Whole minutes, between 1 and 120: the typical time is rounded to the nearest
 * minute, the slow one is rounded up, so 61 s counts as 2 min for a slow reader.
 * Pass the full content (Quill Delta, HTML or plain text), not the card excerpt.
 */
export const estimateReadingTime = (content: unknown): ReadingTimeEstimate => {
    const text = extractExcerpt(content, Number.POSITIVE_INFINITY);
    const words = text.split(/\s+/).filter(Boolean).length;
    const { images, videos } = countEmbeds(content);
    let mediaSeconds = videos * SECONDS_PER_VIDEO;
    for (let i = 0; i < images; i++) mediaSeconds += Math.max(3, 12 - i);
    const toMinutes = (wpm: number, round: (minutes: number) => number) =>
        Math.min(120, Math.max(1, round(((words / wpm) * 60 + mediaSeconds) / 60)));
    // The small allowance keeps exactly 60 s at 1 min despite floating-point error.
    const roundUp = (minutes: number) => Math.ceil(minutes - 1e-9);
    const minutes = toMinutes(WORDS_PER_MINUTE, Math.round);
    const slowMinutes = Math.max(minutes, toMinutes(SLOW_WORDS_PER_MINUTE, roundUp));
    return { minutes, slowMinutes, words, images, videos };
};

/** Minutes for a typical reader; see estimateReadingTime. */
export const calculateReadingTime = (content: unknown) => estimateReadingTime(content).minutes;
/**
 * The attachment to show on a card: the one marked as cover, else the first
 * image. Returns the attachment row (with `.attachment`), or null.
 */
export function getCoverAttachment<T extends { is_cover?: boolean; attachment?: AttachmentLike | null }>(
    attachments: T[] | null | undefined
): T | null {
    const withFile = (attachments ?? []).filter((a) => a?.attachment?.file_path);
    const isImage = (a: T) =>
        a.attachment?.mime_type?.startsWith("image/") ||
        /\.(jpe?g|png|gif|webp|svg|bmp|avif)$/i.test(a.attachment?.file_path ?? "");
    return withFile.find((a) => a.is_cover && isImage(a)) ?? withFile.find(isImage) ?? null;
}

/** "3–5", or "3" when both ends are the same. Put " min read" after it. */
export const formatReadingRange = (e: Pick<ReadingTimeEstimate, "minutes" | "slowMinutes">) =>
    e.slowMinutes > e.minutes ? `${e.minutes}\u2013${e.slowMinutes}` : String(e.minutes);

type ReadTimeFields = { read_time_minutes?: number | null; read_time_max_minutes?: number | null };

/** The read time an editor set, as "4" or "3–5"; "" when none was set. */
export const formatSetReadTime = (news: ReadTimeFields) => {
    const min = news.read_time_minutes;
    if (!min || min < 1) return "";
    const max = news.read_time_max_minutes;
    return formatReadingRange({ minutes: min, slowMinutes: max && max > min ? max : min });
};

/**
 * What a news card shows before " min read": what the editor set ("4" or "3–5"),
 * otherwise a range from a typical reader to a slow one, e.g. "3–5".
 */
export const getReadingTime = (news: { content?: unknown } & ReadTimeFields) =>
    formatSetReadTime(news) || formatReadingRange(estimateReadingTime(news.content));
