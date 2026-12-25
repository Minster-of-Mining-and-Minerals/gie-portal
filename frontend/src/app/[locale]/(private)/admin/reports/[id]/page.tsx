"use client";

import { use } from "react";
import ReportForm from "@/components/pages/reports-admin/ReportForm";

export default function EditReportPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    return <ReportForm id={id} />;
}
