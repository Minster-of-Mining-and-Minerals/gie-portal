"use client";

import { useParams } from "next/navigation";
import ResearchPageEditor from "@/components/pages/research-pages-admin/ResearchPageEditor";

export default function EditResearchPageAdminPage() {
    const { slug } = useParams<{ slug: string }>();
    return <ResearchPageEditor key={slug} slug={slug} />;
}
