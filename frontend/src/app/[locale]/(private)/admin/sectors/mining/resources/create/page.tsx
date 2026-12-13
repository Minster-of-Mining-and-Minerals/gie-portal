"use client";

import ResourceList from "@/features/sectors/mining/ResourceList";

// Opens the mining resources list with the editor showing (?id= edits a folder).
export default function ResourceEditPage() {
    return <ResourceList sector="mining" openEditor />;
}
