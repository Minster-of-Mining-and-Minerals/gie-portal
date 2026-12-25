"use client";

import { use } from "react";
import MapForm from "@/components/pages/maps-admin/MapForm";

export default function EditMapPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    return <MapForm id={id} />;
}
