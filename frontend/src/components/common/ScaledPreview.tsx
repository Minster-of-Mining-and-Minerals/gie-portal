"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Shows a public page section the way it looks on a desktop screen,
 * shrunk to fit the box it sits in. The copy can't be clicked or focused.
 */
export function ScaledPreview({ width = 1200, children }: { width?: number; children: ReactNode }) {
    const outerRef = useRef<HTMLDivElement>(null);
    const innerRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);
    const [height, setHeight] = useState<number | undefined>(undefined);

    useEffect(() => {
        const outer = outerRef.current;
        const inner = innerRef.current;
        if (!outer || !inner) return;
        const measure = () => {
            const next = Math.min(1, outer.clientWidth / width);
            setScale(next);
            setHeight(inner.offsetHeight * next);
        };
        // Runs once on observe, then whenever the box or the content changes size.
        const observer = new ResizeObserver(measure);
        observer.observe(outer);
        observer.observe(inner);
        return () => observer.disconnect();
    }, [width]);

    return (
        <div ref={outerRef} className="relative w-full overflow-hidden" style={{ height }}>
            <div
                ref={innerRef}
                inert
                className="pointer-events-none select-none"
                style={{ width, transform: `scale(${scale})`, transformOrigin: "top left" }}
            >
                {children}
            </div>
        </div>
    );
}
