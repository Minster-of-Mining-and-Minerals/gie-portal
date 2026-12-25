"use client";

import React, { useMemo } from 'react';
import { useGetResourcesQuery, useRecordResourceAccessMutation } from '@/redux/api/resourceApi';
import PublicEmptyState from '@/components/common/PublicEmptyState';
import { FolderOpen } from 'lucide-react';
import { ResourcePageSkeleton } from '@/components/skeletons';
import { useTranslations } from 'next-intl';
import { toResourceCategories, type ResourceFile } from '@/components/pages/sector/ResourceCategoryCard';
import { PetroleumResourcesView } from '@/components/pages/sector/PetroleumResourcesView';

const ResourcePage = () => {
    const t = useTranslations("empty_state");
    // Fetch resources from API (filter by sector = petroleum)
    const { data: resources, isLoading, error } = useGetResourcesQuery({
        sector: 'petroleum'
    });

    // Mutation for tracking downloads/views
    const [recordResourceAccess] = useRecordResourceAccessMutation();

    // Transform API data to match the UI structure
    const resourceCategories = useMemo(() => toResourceCategories(resources), [resources]);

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

    return <PetroleumResourcesView categories={resourceCategories} onDownload={handleDownload} />;
};

export default ResourcePage;