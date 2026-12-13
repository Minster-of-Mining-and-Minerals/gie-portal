"use client";
import { useGetSnapshotsQuery } from "@/redux/api/snapshotApi";
import SectorSnapshotView from "@/components/pages/sector/SectorSnapshotView";
import { SectorSnapshotSkeleton } from "@/components/skeletons";
import PublicEmptyState from "@/components/common/PublicEmptyState";
import { useTranslations } from "next-intl";

const GeothermalPage = () => {
    const { data: snapshots = [], isLoading } = useGetSnapshotsQuery({ sector: "geothermal", publishedOnly: true });
    const t = useTranslations("empty_state");

    // Use the first published snapshot found for this sector
    const snapshot = snapshots[0];

    if (isLoading) {
        return <SectorSnapshotSkeleton />;
    }

    if (!snapshot) {
        return (
            <div className="w-full max-w-7xl mx-auto px-4">
                <PublicEmptyState title={t("geothermal_title")} />
            </div>
        );
    }

    return <SectorSnapshotView snapshot={snapshot} imageFit="fill" />;
};

export default GeothermalPage;