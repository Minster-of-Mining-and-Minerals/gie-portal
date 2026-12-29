"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import HeaderImageField from "@/components/common/HeaderImageField";
import { ComponentGuard } from "@/components/auth/ComponentGuard";
import { useGetPageHeadersQuery, useUpdatePageHeaderMutation } from "@/redux/api/pageHeaderApi";
import { useDeleteAttachmentMutation } from "@/redux/api/attachementApi";
import type { HeaderImage, PageHeaderRow, UpdatePageHeaderPayload } from "@/redux/types/pageHeader";
import { defaultHeaderImage, photoTitleBackground } from "@/lib/page-header-images";
import { resolveSiteImage } from "@/utils/fileUrl";

const TITLE_MAX = 120;
const SUMMARY_MAX = 300;

/** What each header is called here, which menu it sits under, and where it shows on the website. */
const PAGES: Record<string, { name: string; group: string; path: string }> = {
    about: { name: "About GIE", group: "About", path: "/about" },
    publications: { name: "Publications", group: "Products", path: "/products/publications" },
    "geological-maps": { name: "Geological Maps", group: "Products", path: "/products/geological-maps" },
    reports: { name: "Reports", group: "Products", path: "/products/reports" },
    news: { name: "News", group: "News", path: "/news" },
    contact: { name: "Federal Office tab", group: "Contact", path: "/contact" },
    "contact-regional-offices": { name: "Regional Offices tab", group: "Contact", path: "/contact/regional-offices" },
    "contact-tenders-and-vacancies": {
        name: "Tenders and Vacancies tab",
        group: "Contact",
        path: "/contact/tenders-and-vacancies",
    },
};

const updatedOn = (iso: string) =>
    new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const toDraft = (row: PageHeaderRow): UpdatePageHeaderPayload => ({
    title: { en: row.title.en ?? "", am: row.title.am ?? "" },
    summary: { en: row.summary.en ?? "", am: row.summary.am ?? "" },
    image: row.image ? { src: row.image.src, attachment_id: row.image.attachment_id } : null,
});

const same = (a: UpdatePageHeaderPayload, b: UpdatePageHeaderPayload) => JSON.stringify(a) === JSON.stringify(b);

/** Title, description and title photo of the About, Products, News and Contact page headers. */
export default function PageHeadersEditor() {
    const { data: rows = [], isLoading, isError } = useGetPageHeadersQuery();

    return (
        <div className="mx-auto max-w-[1100px] space-y-6">
            <div>
                <h1 className="text-2xl font-extrabold text-[#1C1F3F]">Page headers</h1>
                <p className="mt-1 max-w-3xl text-[15px] text-[#5B6672]">
                    The big title, the photo inside its letters and the line under it at the top of these pages. Services and Geological Research
                    pages have their header in their own editor. If you leave an Amharic field empty, the Amharic site
                    shows the English text.
                </p>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center rounded-xl border border-[#E6E8EC] bg-white py-24">
                    <Loader2 className="h-6 w-6 animate-spin text-[#9A6B1F]" />
                </div>
            ) : isError ? (
                <div className="rounded-xl border border-[#E6E8EC] bg-white p-10 text-center text-[#5B6672]">
                    Could not load the page headers. Refresh to try again.
                </div>
            ) : !rows.length ? (
                <div className="rounded-xl border border-[#E6E8EC] bg-white p-10 text-center text-[#5B6672]">
                    No page headers are managed here yet.
                </div>
            ) : (
                <ul className="space-y-5">
                    {rows.map((row) => (
                        <li key={row.page_key}>
                            <HeaderCard row={row} />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function HeaderCard({ row }: { row: PageHeaderRow }) {
    const meta = PAGES[row.page_key] ?? { name: row.page_key, group: "Other", path: "/" };
    const [draft, setDraft] = useState<UpdatePageHeaderPayload>(() => toDraft(row));
    const [updatePageHeader, { isLoading: saving }] = useUpdatePageHeaderMutation();
    const [deleteAttachment] = useDeleteAttachmentMutation();
    const [uploading, setUploading] = useState(false);
    // A photo uploaded here and not saved yet: replaced or undone, it is deleted at once.
    const fresh = useRef<string | null>(null);

    // When this header is saved (here or by someone else), start again from the saved text.
    // Keyed on updated_at, so saving another card does not wipe unsaved typing in this one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => setDraft(toDraft(row)), [row.updated_at]);

    const saved = toDraft(row);
    const changed = !same(draft, saved);
    const id = `ph-${row.page_key}`;

    const set = (field: "title" | "summary", lang: "en" | "am", value: string) =>
        setDraft((d) => ({ ...d, [field]: { ...d[field], [lang]: value } }));

    const dropFresh = () => {
        if (fresh.current) deleteAttachment(fresh.current).catch(() => undefined);
        fresh.current = null;
    };
    const setImage = (image: HeaderImage | null) => {
        dropFresh();
        fresh.current = image?.attachment_id ?? null;
        setDraft((d) => ({ ...d, image }));
    };
    const undo = () => {
        dropFresh();
        setDraft(saved);
    };

    const save = async () => {
        const body: UpdatePageHeaderPayload = {
            title: { en: draft.title.en.trim(), am: draft.title.am.trim() },
            summary: { en: draft.summary.en.trim(), am: draft.summary.am.trim() },
            image: draft.image,
        };
        if (!body.title.en) return toast.error(`Add an English title for ${meta.name}.`);
        if (!body.summary.en) return toast.error(`Add an English description for ${meta.name}.`);
        try {
            await updatePageHeader({ key: row.page_key, data: body }).unwrap();
            fresh.current = null;
            // Remove the replaced photo, which nothing uses any more.
            if (saved.image && saved.image.attachment_id !== body.image?.attachment_id) {
                deleteAttachment(saved.image.attachment_id).catch(() => undefined);
            }
            toast.success(`${meta.name} header saved. It's live on the website now.`);
        } catch (e) {
            toast.error((e as { data?: { message?: string } })?.data?.message || "Could not save. Please try again.");
        }
    };

    return (
        <section aria-labelledby={`${id}-name`} className="rounded-xl border border-[#E6E8EC] bg-white">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EEF0F3] px-5 py-4">
                <div>
                    <p className="text-[13px] font-semibold text-[#9A6B1F]">{meta.group}</p>
                    <h2 id={`${id}-name`} className="text-lg font-bold text-[#1C1F3F]">
                        {meta.name}
                    </h2>
                </div>
                <Link
                    href={meta.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-bold text-[#5B6672] hover:text-[#1C1F3F]"
                >
                    View page <ExternalLink className="h-4 w-4" aria-hidden />
                </Link>
            </div>

            {/* How the English header reads on the website, with the header's colours */}
            <div
                aria-hidden
                className="mx-5 mt-5 rounded-lg bg-[linear-gradient(180deg,hsl(25_32%_78%),hsl(28_38%_91%))] px-5 py-4"
            >
                <p
                    className="gie-photo-title w-fit max-w-full truncate text-4xl font-extrabold leading-tight tracking-[-0.02em] text-earth-dark md:text-6xl"
                    style={{
                        backgroundImage: photoTitleBackground(
                            draft.image ? resolveSiteImage(draft.image.src) : defaultHeaderImage(row.page_key),
                        ),
                    }}
                >
                    {draft.title.en || "Title"}
                </p>
                <p className="mt-2 border-t border-[hsl(25_22%_72%)] pt-2 text-[15px] text-slate-700">
                    {draft.summary.en || "Description"}
                </p>
            </div>

            <div className="px-5 pt-5">
                <HeaderImageField
                    image={draft.image}
                    defaultSrc={defaultHeaderImage(row.page_key)}
                    onChange={setImage}
                    onBusyChange={setUploading}
                />
            </div>

            <div className="grid gap-5 p-5 md:grid-cols-2">
                {(["en", "am"] as const).map((lang) => (
                    <fieldset key={lang} className="space-y-3">
                        <legend className="mb-1 text-sm font-bold text-[#1C1F3F]">
                            {lang === "en" ? "English" : "Amharic"}
                            {lang === "am" && <span className="font-normal text-[#5B6672]"> (optional)</span>}
                        </legend>
                        <div className="space-y-1.5">
                            <Label htmlFor={`${id}-title-${lang}`}>Title</Label>
                            <Input
                                id={`${id}-title-${lang}`}
                                lang={lang}
                                value={draft.title[lang]}
                                maxLength={TITLE_MAX}
                                placeholder={lang === "am" ? draft.title.en : undefined}
                                onChange={(e) => set("title", lang, e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex items-baseline justify-between gap-2">
                                <Label htmlFor={`${id}-summary-${lang}`}>Description</Label>
                                <span className="text-xs text-[#6B7480]">
                                    {draft.summary[lang].length}/{SUMMARY_MAX}
                                </span>
                            </div>
                            <Textarea
                                id={`${id}-summary-${lang}`}
                                lang={lang}
                                rows={3}
                                value={draft.summary[lang]}
                                maxLength={SUMMARY_MAX}
                                placeholder={lang === "am" ? draft.summary.en : undefined}
                                onChange={(e) => set("summary", lang, e.target.value)}
                            />
                        </div>
                    </fieldset>
                ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF0F3] px-5 py-3">
                <p className="text-[13px] text-[#5B6672]">
                    Last saved {updatedOn(row.updated_at)}
                    {row.editor?.full_name ? ` by ${row.editor.full_name}` : ""}
                </p>
                <ComponentGuard
                    anyPermissions={["PAGE_HEADERS:UPDATE"]}
                    fallback={<span className="text-sm text-[#5B6672]">You can view these headers but not save changes.</span>}
                >
                    <div className="flex gap-2">
                        <Button type="button" variant="ghost" disabled={!changed || saving || uploading} onClick={undo}>
                            <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden /> Undo changes
                        </Button>
                        <Button
                            type="button"
                            disabled={!changed || saving || uploading}
                            onClick={save}
                            className="bg-[#9A6B1F] font-bold text-white hover:bg-[#7A5418]"
                        >
                            {saving ? (
                                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden />
                            ) : (
                                <Save className="mr-1.5 h-4 w-4" aria-hidden />
                            )}
                            Save {meta.name}
                        </Button>
                    </div>
                </ComponentGuard>
            </div>
        </section>
    );
}
