"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ApplicationProcessEditor from "@/features/sectors/mining/ApplicationProcessEditor";

function EditApplicationProcess() {
    const router = useRouter();
    const id = useSearchParams().get("id") ?? "new";
    return <ApplicationProcessEditor id={id} onClose={() => router.push("/admin/sectors/mining/application-processes")} />;
}

// Add (no ?id) or edit (?id=…) an application process.
export default function ApplicationProcessEditPage() {
    return (
        <Suspense fallback={null}>
            <EditApplicationProcess />
        </Suspense>
    );
}
