"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import RegulationProcessEditor from "@/features/sectors/mining/RegulationProcessEditor";

function EditRegulationProcess() {
    const router = useRouter();
    const id = useSearchParams().get("id") ?? "new";
    return <RegulationProcessEditor id={id} onClose={() => router.push("/admin/sectors/mining/regulation-processes")} />;
}

// Add (no ?id) or edit (?id=…) a regulation process.
export default function RegulationProcessEditPage() {
    return (
        <Suspense fallback={null}>
            <EditRegulationProcess />
        </Suspense>
    );
}
