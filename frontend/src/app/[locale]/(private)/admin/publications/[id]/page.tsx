"use client";

import { use } from "react";
import PublicationForm from "@/components/pages/publications-admin/PublicationForm";

export default function EditPublicationPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    return <PublicationForm id={id} />;
}
