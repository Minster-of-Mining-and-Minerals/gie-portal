"use client";

import React, { useMemo, useState } from 'react';
import { useGetResourcesQuery, useRecordResourceAccessMutation } from '@/redux/api/resourceApi';
import PublicEmptyState from '@/components/common/PublicEmptyState';
import DocumentViewerDialog from '@/components/common/DocumentViewerDialog';
import { FolderOpen } from 'lucide-react';
import { ResourcePageSkeleton } from '@/components/skeletons';
import { useTranslations } from 'next-intl';
import {
    ResourceCategoryCard,
    toResourceCategories,
    type ResourceFile,
} from '@/components/pages/sector/ResourceCategoryCard';

const ResourcePage = () => {
    const t = useTranslations("empty_state");
    // Fetch resources from API (filter by sector = mining)
    const { data: resources, isLoading, error } = useGetResourcesQuery({
        sector: 'mining'
    });

    // Mutation for tracking downloads/views
    const [recordResourceAccess] = useRecordResourceAccessMutation();

    // Transform API data to match the UI structure
    const resourceCategories = useMemo(() => toResourceCategories(resources), [resources]);

    // The file open in the on-page viewer, if any.
    const [viewing, setViewing] = useState<ResourceFile | null>(null);

    // Handle download with tracking
    const handleDownload = async (file: ResourceFile) => {
        try {
            await recordResourceAccess({
                resource_id: file.resourceId,
                attachment_id: file.attachmentId,
                access_type: 'download'
            }).unwrap();

            const link = document.createElement('a');
            link.href = file.url;
            link.download = '';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (error) {
            console.error('Error recording resource access:', error);
            window.open(file.url, '_blank');
        }
    };

    if (isLoading) {
        return <ResourcePageSkeleton />;
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6 flex items-center justify-center">
                <PublicEmptyState
                    title={t("resources_title")}
                    description={t("error_description")}
                    icon={FolderOpen}
                />
            </div>
        );
    }

    if (resourceCategories.length === 0) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6 flex items-center justify-center">
                <PublicEmptyState title={t("resources_title")} icon={FolderOpen} />
            </div>
        );
    }

    return (
        <div className='min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-6'>
            {/* Header Section */}
            <div className='max-w-7xl mx-auto mb-6'>
                <h1 className='text-2xl md:text-3xl font-bold text-gray-900 mb-2'>Mining Resources Library</h1>
                <p className='text-gray-600 text-sm md:text-base'>Access all necessary documents, forms, and guidelines for the mining sector</p>
            </div>

            {/* Categories Grid - With independent heights */}
            <div className='max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-4 items-start'>
                {resourceCategories.map((category) => (
                    <ResourceCategoryCard key={category.id} category={category} onDownload={handleDownload} onView={setViewing} />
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
};

export default ResourcePage;