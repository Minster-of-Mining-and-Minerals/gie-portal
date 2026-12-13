"use client";

import SnapshotList from "@/features/sectors/mining/SnapshotList";

// Opens the mining snapshots list with the editor showing (?id= edits a snapshot).
export default function SnapshotEditPage() {
    return <SnapshotList sector="mining" openEditor />;
}
