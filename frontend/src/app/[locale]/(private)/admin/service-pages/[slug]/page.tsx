"use client";

import { useParams } from "next/navigation";
import ServicePageEditor from "@/components/pages/service-pages-admin/ServicePageEditor";

export default function EditServicePageAdminPage() {
    const { slug } = useParams<{ slug: string }>();
    return <ServicePageEditor key={slug} section="services" slug={slug} />;
}
