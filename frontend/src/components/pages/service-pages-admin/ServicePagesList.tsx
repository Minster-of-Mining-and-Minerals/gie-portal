"use client";

import { ExternalLink, Loader2, Pencil } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useGetServicePagesQuery } from "@/redux/api/servicePageApi";

const SECTION = "services";

const updatedOn = (iso: string) =>
    new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** The Services section pages that are edited from the admin. */
export default function ServicePagesList() {
    const { data: pages = [], isLoading, isError } = useGetServicePagesQuery(SECTION);

    return (
        <div className="mx-auto max-w-[1280px] space-y-6">
            <div>
                <h1 className="text-2xl font-extrabold text-[#1C1F3F]">Service pages</h1>
                <p className="mt-1 text-[15px] text-[#5B6672]">
                    The pages under Services in the website menu. Edit a page to change its text, photos, tables and contact details.
                </p>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center rounded-xl border border-[#E6E8EC] bg-white py-24">
                    <Loader2 className="h-6 w-6 animate-spin text-[#9A6B1F]" />
                </div>
            ) : isError ? (
                <div className="rounded-xl border border-[#E6E8EC] bg-white p-10 text-center text-[#5B6672]">
                    Could not load the pages. Refresh to try again.
                </div>
            ) : !pages.length ? (
                <div className="rounded-xl border border-[#E6E8EC] bg-white p-10 text-center text-[#5B6672]">
                    No service pages are managed here yet.
                </div>
            ) : (
                <ul className="grid gap-4 md:grid-cols-2">
                    {pages.map((p) => (
                        <li key={p.service_page_id} className="flex flex-col rounded-xl border border-[#E6E8EC] bg-white">
                            <div className="flex-1 space-y-2 p-5">
                                <div className="flex flex-wrap items-baseline justify-between gap-2">
                                    <h2 className="text-lg font-bold text-[#1C1F3F]">{p.title.en}</h2>
                                    <span className="text-[13px] text-[#5B6672]">/{p.section}/{p.slug}</span>
                                </div>
                                <p className="text-[15px] leading-relaxed text-[#3D4752]">{p.summary.en}</p>
                                <p className="text-[13px] text-[#5B6672]">
                                    Last saved {updatedOn(p.updated_at)}
                                    {p.editor?.full_name ? ` by ${p.editor.full_name}` : ""}
                                </p>
                            </div>
                            <div className="flex flex-wrap justify-end gap-2 border-t border-[#EEF0F3] px-5 py-3">
                                <Link
                                    href={`/${p.section}/${p.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-bold text-[#5B6672] hover:text-[#1C1F3F]"
                                >
                                    View page <ExternalLink className="h-4 w-4" aria-hidden />
                                </Link>
                                <Link
                                    href={`/admin/service-pages/${p.slug}`}
                                    className="inline-flex items-center gap-1.5 rounded-md bg-[#9A6B1F] px-3.5 py-2 text-sm font-bold text-white hover:bg-[#7A5418]"
                                >
                                    <Pencil className="h-4 w-4" aria-hidden /> Edit {p.title.en}
                                </Link>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
