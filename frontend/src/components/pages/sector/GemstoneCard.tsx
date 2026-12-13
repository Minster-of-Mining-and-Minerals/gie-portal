import Link from "next/link";
import { Calendar, Gem, MapPin } from "lucide-react";
import type { Gamestone } from "@/redux/types/gamestone";
import { getImageUrl } from "@/utils/fileUrl";

/**
 * One gemstone on the public Gemstones page: photo, name, location,
 * description, sub-classes and discovery date.
 * Also used for the admin preview, so both always match.
 */
export default function GemstoneCard({
    gem,
    highlightId,
    stacked = false,
}: {
    gem: Gamestone;
    /** Admin preview: mark this sub-class's tag. */
    highlightId?: string;
    /** Admin preview: always the phone and tablet layout (photo on top), whatever the screen width. */
    stacked?: boolean;
}) {
    const imageUrl = gem.attachment?.file_path ? getImageUrl(gem.attachment, "large") : null;
    const subCount = gem.sub_items?.length ?? 0;
    const shownSubs = gem.sub_items?.slice(0, 4) ?? [];

    return (
        <div className={`bg-white rounded-xl grid grid-cols-1 ${stacked ? "" : "lg:grid-cols-3"} border border-gray-200 overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 group`}>
            {/* Image */}
            <div className={`relative h-56 ${stacked ? "" : "lg:h-auto"} bg-gradient-to-br from-amber-50 to-yellow-100 overflow-hidden`}>
                {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={imageUrl}
                        alt={gem.title}
                        className="mt-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                        <Gem className="w-16 h-16 text-amber-300 mb-3" />
                        <p className="text-amber-600 font-medium">{gem.title}</p>
                    </div>
                )}
                {subCount > 0 && (
                    <div className="absolute top-3 right-3 bg-golden-dark text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                        {subCount} sub-class{subCount !== 1 ? "es" : ""}
                    </div>
                )}
            </div>

            {/* Content */}
            <div className={`p-6 ${stacked ? "" : "lg:col-span-2"} flex flex-col justify-between`}>
                <div>
                    <div className="flex justify-between items-start mb-2">
                        <h3 className="text-xl font-bold text-gray-900">{gem.title}</h3>
                    </div>

                    {gem.location && (
                        <div className="flex items-center gap-1.5 text-gray-500 mb-3">
                            <MapPin className="w-4 h-4 text-golden-dark" />
                            <span className="text-sm">{gem.location}</span>
                        </div>
                    )}

                    {gem.description && (
                        <div
                            className="text-gray-600 text-sm mb-4 line-clamp-2 prose prose-sm max-w-none"
                            dangerouslySetInnerHTML={{ __html: gem.description }}
                        />
                    )}

                    {/* Sub-classes preview */}
                    {subCount > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-4">
                            {shownSubs.map((sub) => (
                                <span
                                    key={sub.gamestone_id}
                                    className={sub.gamestone_id === highlightId
                                        ? "px-2 py-0.5 bg-golden-dark text-white text-xs rounded-full border border-golden-dark ring-2 ring-amber-200"
                                        : "px-2 py-0.5 bg-amber-50 text-golden-dark text-xs rounded-full border border-amber-100"}
                                >
                                    {sub.title}
                                </span>
                            ))}
                            {subCount > 4 && (
                                <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs rounded-full">
                                    +{subCount - 4} more
                                </span>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                    {gem.discovered_date ? (
                        <div className="flex items-center gap-1.5 text-sm text-gray-400">
                            <Calendar className="w-3.5 h-3.5" />
                            Discovered: {new Date(gem.discovered_date).toLocaleDateString()}
                        </div>
                    ) : (
                        <span />
                    )}
                    <Link
                        href={`/mining/gemstones/${gem.gamestone_id}`}
                        className="text-sm font-semibold text-golden-dark hover:text-golden-light transition-colors"
                    >
                        View Details →
                    </Link>
                </div>
            </div>
        </div>
    );
}
