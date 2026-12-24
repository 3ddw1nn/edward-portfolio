"use client";

import { useEffect, useRef } from "react";
import type { Illustration } from "@/types";

export function ImageModal({ image, onClose }: { image: Illustration; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal(); // the browser handles focus, Escape and the backdrop
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      aria-label={image.title}
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-pitch text-tan backdrop:bg-pitch"
    >
      <div className="pointer-events-none flex min-h-full flex-col gap-6 p-4 md:flex-row md:items-center md:gap-12 md:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.src} alt={image.title} className="mx-auto max-h-[68dvh] min-w-0 object-contain md:max-h-[calc(100dvh-5rem)] md:max-w-[66vw]" />
        <div className="pointer-events-auto md:w-80 md:shrink-0">
          <h2 className="font-display text-5xl leading-tight">{image.title}</h2>
          <p className="mt-2 font-semibold text-vermilion">
            {[image.medium, image.year].filter(Boolean).join(", ")}
            {image.client && <span className="block">Made for {image.client}</span>}
          </p>
          <p className="mt-5 text-lg leading-relaxed">{image.description}</p>
          <button onClick={() => dialog.current?.close()} className="mt-8 rounded-full bg-tan px-6 py-3 text-lg font-semibold text-pitch transition-colors hover:bg-vermilion">
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
