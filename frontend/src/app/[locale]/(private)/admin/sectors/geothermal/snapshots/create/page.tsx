"use client";

import SnapshotList from "@/features/sectors/mining/SnapshotList";

// Opens the geothermal snapshots list with the editor showing (?id= edits a snapshot).
export default function SnapshotEditPage() {
    return <SnapshotList sector="geothermal" openEditor />;
}
