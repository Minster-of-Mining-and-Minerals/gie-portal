"use client";

import { useRef, useState } from "react";
import Image from "next/image";

const LENS = 190;
const ZOOM = 2.6;

type Props = { src: string; alt: string; width: number; height: number; hint: string };

/**
 * A map with a round magnifier that follows the pointer (mouse or pen). On touch screens and for
 * keyboard users the map is simply shown; the image itself stays the accessible content.
 */
export default function MapMagnifier({ src, alt, width, height, hint }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setLens({ x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height });
  };

  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={() => setLens(null)}
      className="relative overflow-hidden rounded-[18px] border border-slate-200 bg-white md:cursor-zoom-in"
    >
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes="(min-width: 1024px) 55vw, 100vw"
        className="block h-auto w-full"
        priority
        // Uploaded maps come from the API host; site images stay optimised.
        unoptimized={!src.startsWith("/")}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute rounded-full border-4 border-white bg-no-repeat shadow-[0_12px_30px_-8px_rgba(57,35,20,.55)] transition-[opacity,transform] duration-200 motion-reduce:transition-none"
        style={{
          width: LENS,
          height: LENS,
          opacity: lens ? 1 : 0,
          transform: lens ? "none" : "scale(.6)",
          left: (lens?.x ?? 0) - LENS / 2,
          top: (lens?.y ?? 0) - LENS / 2,
          backgroundImage: `url("${src}")`,
          backgroundSize: lens ? `${lens.w * ZOOM}px ${lens.h * ZOOM}px` : undefined,
          backgroundPosition: lens ? `${-(lens.x * ZOOM - LENS / 2)}px ${-(lens.y * ZOOM - LENS / 2)}px` : undefined,
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-3.5 right-3.5 hidden rounded-full bg-[rgba(57,35,20,.82)] px-3 py-1.5 text-[13px] font-semibold text-golden-soft transition-opacity duration-200 md:inline"
        style={{ opacity: lens ? 0 : 1 }}
      >
        {hint}
      </span>
    </div>
  );
}
