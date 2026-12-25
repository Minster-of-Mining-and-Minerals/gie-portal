"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { PetroleumFrame } from "@/components/pages/sector/PetroleumFrame";

export default function Layout({
    children,
}: {
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const router = useRouter();

    // remove locale prefix: /en/about -> /about
    const normalizedPathname = pathname.replace(/^\/(en|am)/, "");

    return (
        <PetroleumFrame activeSlug={normalizedPathname} onNavigate={(slug) => router.push(slug)}>
            {children}
        </PetroleumFrame>
    );
}
