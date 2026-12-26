"use client";

import React, { useState, useEffect } from "react";
import { Quote } from "lucide-react";
import { usePathname } from "next/navigation";
import PageHeader from "@/components/pages/home-page-components/PageHeader";
import { HEADER_IMAGES } from "@/lib/page-header-images";

const tabs = [
    { key: "federal", label: "Federal Office", slug: "/contact" },
    { key: "regional", label: "Regional Offices", slug: "/contact/regional-offices" },
    { key: "tenders", label: "Tenders and Vacancies", slug: "/contact/tenders-and-vacancies" },
];

export default function ContactLayoutClient({
    children,
}: {
    children: React.ReactNode;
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
    const title = activeItem?.label ?? "Contact Us";

    return (
        <>
            <PageHeader
                title={title}
                image={HEADER_IMAGES.contact}
                icon={<Quote />}
                description="Contact us for more information"
            />
            {children}
        </>
    );
}
