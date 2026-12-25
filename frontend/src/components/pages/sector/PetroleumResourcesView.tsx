"use client";

import React, { useState } from "react";
import { FolderOpen } from "lucide-react";
import { useTranslations } from "next-intl";
import PublicEmptyState from "@/components/common/PublicEmptyState";
import DocumentViewerDialog from "@/components/common/DocumentViewerDialog";
import {
    ResourceCategoryCard,
    type ResourceCategory,
    type ResourceFile,
} from "@/components/pages/sector/ResourceCategoryCard";

/**
 * The public petroleum resources library. Used by /petroleum/resource and by
 * the admin preview, so both show the same thing.
 */
export function PetroleumResourcesView({
    categories,
    onDownload,
}: {
    categories: ResourceCategory[];
    onDownload: (file: ResourceFile) => void;
}) {
    const t = useTranslations("empty_state");
    // The file open in the on-page viewer, if any.
    const [viewing, setViewing] = useState<ResourceFile | null>(null);

    if (categories.length === 0) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6 flex items-center justify-center">
                <PublicEmptyState title={t("resources_title")} icon={FolderOpen} />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-6">
            {/* Header Section */}
            <div className="max-w-7xl mx-auto mb-6">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">Petroleum Resources Library</h1>
                <p className="text-gray-600 text-sm md:text-base">Access all necessary documents, forms, and guidelines for the petroleum sector</p>
            </div>

            {/* Categories Grid - With independent heights */}
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                {categories.map((category) => (
                    <ResourceCategoryCard key={category.id} category={category} onDownload={onDownload} onView={setViewing} />
                ))}
            </div>

            {viewing && (
                <DocumentViewerDialog
                    open
                    onOpenChange={(open) => !open && setViewing(null)}
                    name={viewing.description || viewing.name}
                    attachment={{ file_path: viewing.filePath, file_name: viewing.name }}
                />
            )}
        </div>
    );
}
