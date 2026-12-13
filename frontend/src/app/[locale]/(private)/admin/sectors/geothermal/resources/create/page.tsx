"use client";

import ResourceList from "@/features/sectors/mining/ResourceList";

// Opens the geothermal resources list with the editor showing (?id= edits a folder).
export default function ResourceEditPage() {
    return <ResourceList sector="geothermal" openEditor />;
}
