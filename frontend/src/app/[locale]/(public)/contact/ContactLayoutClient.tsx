"use client";

import React, { useState, useEffect } from "react";
import { Quote } from "lucide-react";
import { usePathname } from "next/navigation";
import PageHeader from "@/components/pages/home-page-components/PageHeader";
import { HEADER_IMAGES } from "@/lib/page-header-images";
import type { HeaderText } from "@/lib/page-headers";

const tabs = [
    { key: "federal", label: "Federal Office", slug: "/contact" },
    { key: "regional", label: "Regional Offices", slug: "/contact/regional-offices" },
    { key: "tenders", label: "Tenders and Vacancies", slug: "/contact/tenders-and-vacancies" },
];

/** `headers`: each tab's header text (from the admin, or the built-in wording), keyed by its path. */
export default function ContactLayoutClient({
    children,
    headers,
}: {
    children: React.ReactNode;
    headers: Record<string, HeaderText>;
}) {
    const [isMobile, setIsMobile] = useState(false);
    const pathname = usePathname();

    const normalizedPathname = pathname.replace(/^\/(en|am)/, "");

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };

        checkMobile();
        window.addEventListener("resize", checkMobile);

        return () => window.removeEventListener("resize", checkMobile);
    }, []);

    useEffect(() => {
        if (isMobile) {
            // reserved for mobile sidebar behavior
        }
    }, [pathname, isMobile]);

    const activeItem = tabs.find((item) => item.slug === normalizedPathname);
    const header = activeItem ? headers[activeItem.slug] : undefined;
    const title = header?.title ?? activeItem?.label ?? "Contact Us";
    const description = header?.description ?? headers["/contact"]?.description ?? "Contact us for more information";

    // Pages without their own header (a single tender or vacancy) use the Federal Office tab's photo.
    const image = (header ?? headers["/contact"])?.image ?? HEADER_IMAGES.contact;

    return (
        <>
            <PageHeader
                title={title}
                image={image}
                icon={<Quote />}
                description={description}
            />
            {children}
        </>
    );
}
