import type { Metadata } from "next";

/** Admin-only preview frames: no site chrome, never indexed. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
    return children;
}
