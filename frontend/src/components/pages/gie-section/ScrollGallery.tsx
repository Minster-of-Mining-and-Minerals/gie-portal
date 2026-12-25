"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, XIcon } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Dialog, DialogClose, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import type { SectionImage } from "@/lib/gie-sections";

/**
 * A row of photos that scrolls sideways (scrollbar hidden; arrows, swipe or trackpad),
 * with snap points. Clicking a photo opens it full size, with previous/next and arrow keys.
 */
export default function ScrollGallery({ images, label }: { images: SectionImage[]; label: string }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const scrollByPage = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  const step = useCallback(
    (dir: 1 | -1) => setOpen((i) => (i === null ? i : (i + dir + images.length) % images.length)),
    [images.length],
  );

  const roundButton =
    "flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-golden-dark shadow-sm transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-golden-dark";
  const viewerButton =
    "flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-golden-classic";

  const current = open === null ? null : images[open];

  return (
    <section aria-label={label} className="space-y-4">
      <ul
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden motion-reduce:scroll-auto"
      >
        {images.map((img, i) => (
          <li
            key={`${i}-${img.src}`}
            className="relative h-64 w-[85%] flex-none snap-start overflow-hidden rounded-xl bg-slate-200 sm:w-[46%] lg:w-[calc((100%-2rem)/3)]"
          >
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`Open photo: ${img.alt}`}
              className="group absolute inset-0 cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-golden-dark"
            >
              <Image
                src={img.src}
                alt={img.alt}
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 46vw, 85vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </button>
          </li>
        ))}
      </ul>

      {images.length > 1 && (
        <div className="flex justify-end gap-2">
          <button type="button" className={roundButton} onClick={() => scrollByPage(-1)} disabled={!canPrev} aria-label="Previous photos">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" className={roundButton} onClick={() => scrollByPage(1)} disabled={!canNext} aria-label="Next photos">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        {/* Above the public navbar (z-[1000]); inline so it never depends on a generated class */}
        <DialogPortal>
          <DialogOverlay className="bg-black/80" style={{ zIndex: 1100 }} />
          <DialogPrimitive.Content
          style={{ zIndex: 1100 }}
          className="fixed left-1/2 top-1/2 flex h-[90vh] w-[94vw] max-w-6xl -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-lg bg-black/95 p-4 text-white shadow-lg outline-none sm:p-6"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <DialogTitle className="text-sm font-medium text-slate-200">{current?.alt}</DialogTitle>
            <DialogDescription className="sr-only">
              Photo {open === null ? 0 : open + 1} of {images.length}. Use the arrow keys to move between photos.
            </DialogDescription>
            <div className="flex items-center gap-3">
              <span className="text-sm tabular-nums text-slate-400" aria-hidden="true">
                {open === null ? 0 : open + 1} / {images.length}
              </span>
              <DialogClose className={viewerButton} aria-label="Close photo">
                <XIcon className="h-5 w-5" />
              </DialogClose>
            </div>
          </div>

          <div className="relative min-h-0 flex-1">
            {current ? <Image src={current.src} alt={current.alt} fill sizes="94vw" className="object-contain" priority /> : null}
          </div>

          {images.length > 1 && (
            <div className="flex justify-center gap-3">
              <button type="button" className={viewerButton} onClick={() => step(-1)} aria-label="Previous photo">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button type="button" className={viewerButton} onClick={() => step(1)} aria-label="Next photo">
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
          </DialogPrimitive.Content>
        </DialogPortal>
      </Dialog>
    </section>
  );
}
