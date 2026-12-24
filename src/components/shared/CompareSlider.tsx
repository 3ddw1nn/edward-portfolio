"use client";

import { useState } from "react";

type Side = { src: string; title: string };

/** Drag to wipe from one image to the other. A native range input does the dragging and the keyboard. */
export function CompareSlider({ before, after }: { before: Side; after: Side }) {
  const [at, setAt] = useState(50);
  return (
    <figure>
      <div className="relative overflow-hidden bg-pitch has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-vermilion">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={after.src} alt={after.title} className="block w-full" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={before.src} alt={before.title} className="absolute inset-0 h-full w-full" style={{ clipPath: `polygon(0 0, ${at + 4}% 0, ${at - 4}% 100%, 0 100%)` }} />
        <div aria-hidden className="absolute inset-0 bg-tan" style={{ clipPath: `polygon(${at + 3.8}% 0, ${at + 4.2}% 0, ${at - 3.8}% 100%, ${at - 4.2}% 100%)` }} />
        <input
          type="range"
          min={0}
          max={100}
          value={at}
          onChange={(e) => setAt(Number(e.target.value))}
          aria-label={`Reveal ${before.title} or ${after.title}`}
          className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>
      <figcaption className="mt-2 flex justify-between gap-4 font-semibold leading-snug">
        <span>{before.title}</span>
        <span>{after.title}</span>
      </figcaption>
    </figure>
  );
}
