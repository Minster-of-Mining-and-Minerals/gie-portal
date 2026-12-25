"use client";

import type { ReactNode } from "react";
import { Award, Calendar, Download, Eye, FileIcon, Gem, Layers, MapPin, Sparkles } from "lucide-react";
import type { Gamestone } from "@/redux/types/gamestone";
import { getImageUrl } from "@/utils/fileUrl";
import { useState } from "react";
import { useTranslations } from "next-intl";
import DocumentViewerDialog from "@/components/common/DocumentViewerDialog";
import { documentDisplayName } from "@/utils/documentName";
import GemstoneSubClassCard, { ExpandableDescription } from "./GemstoneSubClassCard";

/** Parts of the page the admin editor can wrap to make clickable. */
export type GemstonePart = "head" | "desc" | "docs" | `sub:${string}`;

type DocAttachment = { attachment_id?: string; file_name?: string; file_path?: string; file_size?: number; label?: string } | null;

/**
 * The body of a gemstone's detail page: photo and name, facts, About,
 * sub-classes and documents. The public page and the admin editor both use it,
 * so what the editor shows is what readers get.
 *
 * layout "page" follows the screen width (public site); "tablet" always uses
 * the tablet layout, for the editor's narrower column.
 * `part` wraps a part of the page (the editor makes it clickable); `editing`
 * also shows empty parts, so there is something to click to fill them in.
 */
export default function GemstoneDetailView({
    gemstone,
    layout = "page",
    part = (_k, _l, node) => node,
    editing = false,
    addSubClass,
}: {
    gemstone: Gamestone;
    layout?: "page" | "tablet";
    part?: (key: GemstonePart, label: string, node: ReactNode) => ReactNode;
    editing?: boolean;
    /** Editor only: a last tile in the sub-classes grid. */
    addSubClass?: ReactNode;
}) {
    const tablet = layout === "tablet";
    const c = (page: string, tab: string) => (tablet ? tab : page);

    const imageUrl = gemstone.attachment?.file_path ? getImageUrl(gemstone.attachment, "large") : null;
    const subItems: Gamestone[] = gemstone.sub_items ?? [];
    const docs = (gemstone.attachments ?? []) as { attachment: DocAttachment; label?: string }[];
    const placeholder = (text: string) => (
        <p className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/60 px-4 pb-6 pt-12 text-center text-sm text-gray-500">{text}</p>
    );

    const hero = imageUrl ? (
        <div className={`relative w-full ${c("h-48 sm:h-64 md:h-[40vh] lg:h-[45vh] min-h-[12rem] max-h-[32rem]", "h-72")}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt={gemstone.title} className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className={`absolute bottom-0 left-0 right-0 text-white ${c("p-4 sm:p-6 md:p-8", "p-6")}`}>
                <div className="max-w-4xl">
                    <div className="mb-2 flex items-center gap-2 sm:mb-3">
                        <Sparkles className="h-4 w-4 shrink-0 text-amber-300 sm:h-5 sm:w-5" />
                        <span className="text-xs font-medium text-amber-200 sm:text-sm">Ethiopian Gemstone</span>
                    </div>
                    <h1 className={`break-words font-bold leading-tight ${c("text-2xl sm:text-3xl md:text-4xl lg:text-5xl", "text-3xl")}`}>{gemstone.title}</h1>
                </div>
            </div>
        </div>
    ) : (
        <div className={`relative flex w-full items-center justify-center bg-gradient-to-br from-amber-200 via-amber-100 to-yellow-100 px-4 ${c("h-48 sm:h-64 md:h-[35vh] min-h-[12rem]", "h-64")}`}>
            <Gem className="absolute h-16 w-16 text-amber-400/50 sm:h-24 sm:w-24" />
            <div className="relative z-10 p-4 sm:p-8">
                <h1 className={`break-words text-center font-bold text-gray-900 ${c("text-2xl sm:text-3xl md:text-4xl lg:text-5xl", "text-3xl")}`}>
                    {gemstone.title || (editing ? "Gemstone name" : "")}
                </h1>
            </div>
        </div>
    );

    const about = gemstone.description ? (
        <div className="min-w-0">
            <h2 className={`mb-4 flex items-center gap-2 font-bold text-gray-900 ${c("text-xl sm:text-2xl", "text-xl")}`}>
                <Eye className="h-5 w-5 shrink-0 text-amber-600 sm:h-6 sm:w-6" />
                About this Gemstone
            </h2>
            <ExpandableDescription
                html={gemstone.description}
                collapsedMaxHeight={120}
                proseClassName={`rich-text-content prose ${c("prose-sm sm:prose-base lg:prose-lg", "prose-base")} max-w-full min-w-0 w-full text-gray-700 leading-relaxed break-words`}
            />
        </div>
    ) : editing ? (
        placeholder("No description yet. Readers don’t see an About section until there is one.")
    ) : null;

    return (
        <>
            <div className={`mb-8 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl ${c("sm:mb-10", "")}`}>
                {part(
                    "head",
                    "Name, place, date & photo",
                    <div>
                        {hero}
                        <div className={`${c("px-4 pt-4 sm:px-6 sm:pt-6 md:px-8 md:pt-8 lg:px-10 lg:pt-10", "px-6 pt-6")} ${about ? "" : c("pb-4 sm:pb-6 md:pb-8 lg:pb-10", "pb-6")}`}>
                            <StatsCard gemstone={gemstone} tablet={tablet} />
                        </div>
                    </div>
                )}
                {about && (
                    <div className={c("px-4 pb-12 sm:px-6 sm:pb-16 md:px-8 md:pb-[4.5rem] lg:px-10 lg:pb-20", "px-6 pb-14")}>{part("desc", "Description", about)}</div>
                )}
            </div>

            {(subItems.length > 0 || addSubClass) && (
                <div className={`mb-8 ${c("sm:mb-10", "")}`}>
                    <div className={`mb-6 flex gap-3 ${c("flex-col sm:flex-row sm:items-end sm:justify-between sm:gap-4", "flex-row items-end justify-between")}`}>
                        <div className="min-w-0">
                            <h2 className={`mb-2 font-bold text-gray-900 ${c("text-xl sm:text-2xl md:text-3xl", "text-2xl")}`}>Sub-classes &amp; Varieties</h2>
                            <p className={`text-gray-600 ${c("text-sm sm:text-base", "text-sm")}`}>Explore the diverse varieties and sub-categories of {gemstone.title}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 text-sm text-amber-600">
                            <Layers className="h-4 w-4" />
                            <span>{subItems.length} varieties available</span>
                        </div>
                    </div>

                    <div className={`grid gap-4 ${c("grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 sm:gap-6", "grid-cols-2")}`}>
                        {subItems.map((sub) => (
                            <div key={sub.gamestone_id} className="min-w-0">
                                {part(`sub:${sub.gamestone_id}`, sub.title, <GemstoneSubClassCard item={sub} />)}
                            </div>
                        ))}
                        {addSubClass}
                    </div>
                </div>
            )}

            {docs.length > 0
                ? part("docs", "Documents", <DocumentsSection attachments={docs} tablet={tablet} preview={!!editing} />)
                : editing && part("docs", "Documents", placeholder("No documents. Readers see a download section once you add some."))}
        </>
    );
}

/* ================================================
   STATS CARD
================================================ */
function StatsCard({ gemstone, tablet }: { gemstone: Gamestone; tablet: boolean }) {
    const stats = [
        {
            icon: Calendar,
            label: "Discovery Date",
            value: gemstone.discovered_date
                ? new Date(gemstone.discovered_date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
                : "Not specified",
            color: "text-blue-600",
            bgColor: "bg-blue-50",
        },
        {
            icon: MapPin,
            label: "Location",
            value: gemstone.location || "Location unknown",
            color: "text-green-600",
            bgColor: "bg-green-50",
        },
        {
            icon: Layers,
            label: "Sub-classes",
            value: gemstone.sub_items?.length || 0,
            suffix: gemstone.sub_items?.length === 1 ? " Variety" : " Varieties",
            color: "text-purple-600",
            bgColor: "bg-purple-50",
        },
        {
            icon: Award,
            label: "Status",
            value: "Verified",
            color: "text-amber-600",
            bgColor: "bg-amber-50",
        },
    ];

    return (
        <div className={`mb-8 grid gap-4 ${tablet ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"}`}>
            {stats.map((stat, idx) => (
                <div key={idx} className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
                    <div className="flex min-w-0 items-start gap-3">
                        <div className={`shrink-0 rounded-lg p-2 ${stat.bgColor}`}>
                            <stat.icon className={`h-5 w-5 ${stat.color}`} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs uppercase tracking-wide text-gray-500">{stat.label}</p>
                            <p className={`mt-1 break-words font-bold text-gray-900 ${tablet ? "text-base" : "text-base sm:text-lg"}`}>
                                {stat.value}
                                {stat.suffix && <span className="ml-1 text-sm font-normal text-gray-500">{stat.suffix}</span>}
                            </p>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

/* ================================================
   DOWNLOADABLE DOCUMENTS
================================================ */
function DocumentsSection({
    attachments,
    tablet,
    preview = false,
}: {
    attachments: { attachment: DocAttachment; label?: string }[];
    tablet: boolean;
    /** In the admin editor a click selects the section, so the cards don't open the viewer. */
    preview?: boolean;
}) {
    return (
        <div className={`rounded-2xl border border-amber-200/50 bg-gradient-to-br from-white to-amber-50/30 shadow-lg ${tablet ? "p-6" : "p-4 sm:p-6 md:p-8"}`}>
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="w-fit shrink-0 rounded-xl bg-amber-100 p-2">
                    <Download className="h-6 w-6 text-amber-700" />
                </div>
                <div className="min-w-0">
                    <h2 className={`font-bold text-gray-900 ${tablet ? "text-xl" : "text-xl sm:text-2xl"}`}>Downloadable Documents</h2>
                    <p className="mt-1 text-sm text-gray-500">Access detailed reports, certificates, and documentation</p>
                </div>
            </div>

            <div className={`grid gap-4 ${tablet ? "grid-cols-2" : "grid-cols-1 md:grid-cols-2"}`}>
                {attachments.map((a, i) => (a.attachment ? <GemstoneDocumentCard key={a.attachment.attachment_id ?? i} att={a.attachment} label={a.label} preview={preview} /> : null))}
            </div>
        </div>
    );
}

/** One gemstone document; clicking it opens the document in a viewer on the page. */
function GemstoneDocumentCard({ att, label, preview }: { att: NonNullable<DocAttachment>; label?: string; preview: boolean }) {
    const t = useTranslations("document_viewer");
    const [open, setOpen] = useState(false);
    const isPdf = att.file_name?.toLowerCase().endsWith(".pdf");
    const fileSize = att.file_size ? `${(att.file_size / 1024).toFixed(1)} KB` : "";
    const name = documentDisplayName(label, att.file_name);
    return (
        <>
            <button
                type="button"
                disabled={!att.file_path || preview}
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                aria-label={t("view_document", { name })}
                className="group relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-xl border border-gray-200 bg-white px-4 py-4 text-left transition-all duration-300 hover:border-golden-dark hover:shadow-md focus-visible:outline-none focus-visible:border-golden-dark disabled:pointer-events-none sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-golden-dark20 sm:h-12 sm:w-12">
                        <FileIcon className="h-5 w-5 text-golden-dark" />
                    </div>
                    <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-gray-800 transition-colors group-hover:text-golden-dark">{name}</p>
                        <div className="mt-1 flex items-center gap-2">
                            <span className="text-xs uppercase text-gray-400">{isPdf ? "PDF Document" : "Document"}</span>
                            {fileSize && (
                                <>
                                    <span className="h-1 w-1 rounded-full bg-gray-300" />
                                    <span className="text-xs text-gray-400">{fileSize}</span>
                                </>
                            )}
                        </div>
                    </div>
                </div>
                <span className="flex shrink-0 items-center gap-1.5 self-end rounded-lg border border-golden-dark20 bg-golden-dark10 px-3 py-1.5 text-sm font-semibold text-golden-dark transition-colors group-hover:border-golden-dark group-hover:bg-golden-dark group-hover:text-white sm:self-auto">
                    <Eye className="h-4 w-4" aria-hidden />
                    {t("view")}
                </span>
            </button>
            {att.file_path && <DocumentViewerDialog open={open} onOpenChange={setOpen} name={name} attachment={att} />}
        </>
    );
}
