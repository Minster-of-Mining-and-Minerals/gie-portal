"use client";
import React from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
    ArrowLeft,
    Gem,
    ChevronRight,
    Clock,
} from "lucide-react";
import { useGetGamestoneByIdQuery } from "@/redux/api/gamestoneApi";
import { GemstoneDetailSkeleton } from "@/components/skeletons";
import GemstoneDetailView from "@/components/pages/sector/GemstoneDetailView";

/* ================================================
   MAIN DETAIL PAGE - Maximized UI
================================================ */
export default function GemstoneDetailPage() {
    const params = useParams();
    const router = useRouter();
    const id = params?.id as string;

    const { data: gemstone, isLoading, isError } = useGetGamestoneByIdQuery(id, {
        skip: !id,
    });

    /* Loading State */
    if (isLoading) {
        return <GemstoneDetailSkeleton />;
    }

    /* Error State */
    if (isError || !gemstone) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
                <div className="text-center py-32">
                    <div className="inline-flex p-4 bg-gray-100 rounded-full mb-6">
                        <Gem className="w-12 h-12 text-gray-400" />
                    </div>
                    <h2 className="text-3xl font-bold text-gray-800 mb-3">Gemstone Not Found</h2>
                    <p className="text-gray-500 mb-8 max-w-md mx-auto">
                        The gemstone entry you're looking for could not be found or may have been removed.
                    </p>
                    <Link
                        href="/mining/gemstones"
                        className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-300 shadow-md hover:shadow-lg"
                    >
                        <ArrowLeft className="w-4 h-4" /> Browse All Gemstones
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="not-prose min-h-screen bg-gradient-to-br from-gray-50 via-white to-amber-50/20">
            {/* Decorative Background Elements */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-amber-100 rounded-full blur-3xl opacity-20" />
                <div className="absolute bottom-0 left-0 w-96 h-96 bg-yellow-100 rounded-full blur-3xl opacity-20" />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 relative">
                {/* Breadcrumb */}
                <nav className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm mb-6 sm:mb-8">
                    <Link href="/mining" className="text-gray-500 hover:text-amber-600 transition-colors">
                        Mining
                    </Link>
                    <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                    <Link href="/mining/gemstones" className="text-gray-500 hover:text-amber-600 transition-colors">
                        Gemstones
                    </Link>
                    <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="text-gray-900 font-semibold break-words">
                        {gemstone.title}
                    </span>
                </nav>

                {/* Back Button */}
                <button
                    onClick={() => router.back()}
                    className="group flex items-center gap-2 text-gray-600 hover:text-amber-700 font-medium mb-6 sm:mb-8 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    Back to previous page
                </button>

                <GemstoneDetailView gemstone={gemstone} />

                {/* Footer Navigation */}
                <div className="mt-12 pt-8 border-t border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <Link
                        href="/mining/gemstones"
                        className="inline-flex items-center gap-2 text-amber-700 hover:text-amber-800 font-semibold transition-colors group"
                    >
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                        Browse All Gemstones
                    </Link>

                    <div className="flex items-center gap-2 text-sm text-gray-400">
                        <Clock className="w-4 h-4" />
                        <span>Last updated: {new Date().toLocaleDateString()}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}