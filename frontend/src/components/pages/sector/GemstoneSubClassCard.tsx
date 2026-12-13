"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar, ChevronDown, Gem, MapPin } from "lucide-react";
import type { Gamestone } from "@/redux/types/gamestone";
import { getImageUrl } from "@/utils/fileUrl";

/**
 * One sub-class (variety) on a gemstone's detail page.
 * Also used for the admin preview, so both always match.
 */

const DESCRIPTION_COLLAPSED_HEIGHT = 72; // ~4.5rem

export function ExpandableDescription({
    html,
    collapsedMaxHeight = DESCRIPTION_COLLAPSED_HEIGHT,
    proseClassName = "rich-text-content text-gray-600 text-sm leading-relaxed break-words",
}: {
    html: string;
    collapsedMaxHeight?: number;
    proseClassName?: string;
}) {
    const [expanded, setExpanded] = useState(false);
    const [isTruncatable, setIsTruncatable] = useState(false);
    const descriptionRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = descriptionRef.current;
        if (!el || !html.trim()) {
            setIsTruncatable(false);
            return;
        }

        const checkOverflow = () => {
            if (expanded) return;
            setIsTruncatable(el.scrollHeight > collapsedMaxHeight + 1);
        };

        checkOverflow();

        const observer = new ResizeObserver(checkOverflow);
        observer.observe(el);
        window.addEventListener("resize", checkOverflow);

        return () => {
            observer.disconnect();
            window.removeEventListener("resize", checkOverflow);
        };
    }, [html, collapsedMaxHeight, expanded]);

    return (
        <div className="min-w-0">
            <div
                ref={descriptionRef}
                className={`${proseClassName} overflow-hidden transition-[max-height] duration-300 ease-in-out ${
                    expanded ? "max-h-[5000px]" : ""
                }`}
                style={expanded ? undefined : { maxHeight: collapsedMaxHeight }}
                dangerouslySetInnerHTML={{ __html: html }}
            />

            {(isTruncatable || expanded) && (
                <button
                    type="button"
                    onClick={() => setExpanded((prev) => !prev)}
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 hover:text-amber-800 transition-colors"
                    aria-expanded={expanded}
                >
                    {expanded ? "View less" : "View more"}
                    <ChevronDown
                        className={`w-4 h-4 transition-transform duration-300 ${
                            expanded ? "rotate-180" : ""
                        }`}
                    />
                </button>
            )}
        </div>
    );
}

/* ================================================
   SUB-CLASS CARD - Enhanced Design
================================================ */
export default function GemstoneSubClassCard({ item }: { item: Gamestone }) {
    const imageUrl = item.attachment?.file_path
        ? getImageUrl(item.attachment, "large")
        : null;

    const hasDescription = Boolean(item.description?.trim());

    return (
        <div className="group relative bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col h-full min-w-0">
            {/* Image Container */}
            <div className="relative h-44 sm:h-52 bg-gradient-to-br from-amber-50 to-yellow-100 overflow-hidden">
                {imageUrl ? (
                    <>
                        <img
                            src={imageUrl}
                            alt={item.title}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </>
                ) : (
                    <div className="flex items-center justify-center h-full">
                        <Gem className="w-12 h-12 text-amber-300" />
                    </div>
                )}

                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-full px-2 py-1 text-xs font-medium text-amber-700 shadow-sm">
                    Variety
                </div>
            </div>

            {/* Content */}
            <div className="p-4 sm:p-5 flex-grow min-w-0">
                <h4 className="font-bold text-gray-900 text-base sm:text-lg mb-2 line-clamp-2 group-hover:text-amber-700 transition-colors">
                    {item.title}
                </h4>

                {item.location && (
                    <div className="flex items-center gap-1.5 text-gray-500 text-xs mb-2 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="truncate">{item.location}</span>
                    </div>
                )}

                {item.discovered_date && (
                    <div className="flex items-center gap-1.5 text-gray-500 text-xs mb-3">
                        <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        {new Date(item.discovered_date).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                        })}
                    </div>
                )}

                {hasDescription && (
                    <ExpandableDescription html={item.description!} />
                )}
            </div>

            <div className="absolute inset-0 border-2 border-amber-400/0 rounded-2xl group-hover:border-amber-400/30 transition-all duration-300 pointer-events-none" />
        </div>
    );
}
