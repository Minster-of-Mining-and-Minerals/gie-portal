"use client";
import React, { useState, useMemo } from "react";
import { Search, Gem, Filter, ChevronDown } from "lucide-react";
import { GemstonesListSkeleton } from "@/components/skeletons";
import { useGetGamestonesQuery } from "@/redux/api/gamestoneApi";
import { Gamestone } from "@/redux/types/gamestone";
import GemstoneCard from "@/components/pages/sector/GemstoneCard";
import PublicEmptyState from "@/components/common/PublicEmptyState";
import { useTranslations } from "next-intl";

const GemstonesPage = () => {
    const { data: gemstones = [], isLoading, isError } = useGetGamestonesQuery();
    const t = useTranslations("empty_state");

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedLocation, setSelectedLocation] = useState("All");

    /* Derive unique locations for filter */
    const locations = useMemo(() => {
        const locs = gemstones
            .map((g: Gamestone) => g.location)
            .filter(Boolean) as string[];
        return ["All", ...Array.from(new Set(locs))];
    }, [gemstones]);

    /* Only show root-level gamestones in the list */
    const rootGemstones = useMemo(
        () => gemstones.filter((g: Gamestone) => !g.parent_id),
        [gemstones]
    );

    const filtered = useMemo(() => {
        return rootGemstones.filter((gem: Gamestone) => {
            const matchesSearch =
                !searchTerm ||
                gem.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                gem.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                gem.description?.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesLocation =
                selectedLocation === "All" || gem.location === selectedLocation;
            return matchesSearch && matchesLocation;
        });
    }, [rootGemstones, searchTerm, selectedLocation]);

    const stats = {
        total: rootGemstones.length,
        locations: new Set(rootGemstones.map((g: Gamestone) => g.location).filter(Boolean)).size,
    };

    return (
        <div className="w-full mx-auto">
            {/* Search and Filter */}
            <div className="mb-10">
                <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-lg">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {/* Search */}
                        <div className="lg:col-span-6">
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search by name, location, or description..."
                                    className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-golden-dark focus:border-transparent"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                        {/* Location filter */}
                        <div className="lg:col-span-4">
                            <div className="relative">
                                <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <select
                                    className="w-full pl-12 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-golden-dark appearance-none"
                                    value={selectedLocation}
                                    onChange={(e) => setSelectedLocation(e.target.value)}
                                >
                                    {locations.map((l) => (
                                        <option key={l} value={l}>
                                            Location: {l}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                            </div>
                        </div>
                        {/* Reset */}
                        <div className="lg:col-span-2">
                            <button
                                onClick={() => {
                                    setSearchTerm("");
                                    setSelectedLocation("All");
                                }}
                                className="w-full py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                            >
                                Reset
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content */}
            {isLoading && <GemstonesListSkeleton />}

            {isError && (
                <div className="text-center py-20 bg-white rounded-xl border border-red-100">
                    <Gem className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-red-500 font-medium">Failed to load gemstones.</p>
                    <p className="text-sm text-gray-400 mt-1">Please try refreshing the page.</p>
                </div>
            )}

            {!isLoading && !isError && (
                <div className="space-y-6">
                    {filtered.map((gem: Gamestone) => (
                        <GemstoneCard key={gem.gamestone_id} gem={gem} />
                    ))}

                    {filtered.length === 0 && (
                        <PublicEmptyState
                            title={
                                rootGemstones.length === 0
                                    ? t("gemstones_title")
                                    : t("gemstones_filter_title")
                            }
                            description={
                                rootGemstones.length > 0
                                    ? t("filter_description")
                                    : undefined
                            }
                        />
                    )}
                </div>
            )}

            {/* Footer note */}
            <div className="mt-14 pt-8 border-t border-gray-200 text-center">
                <p className="text-gray-500 text-sm">
                    Data Source: Ministry of Mines – Geological Survey & Ethiopian Gemological Institute
                </p>
            </div>
        </div>
    );
};

export default GemstonesPage;