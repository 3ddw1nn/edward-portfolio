"use client";

import { useEffect, useRef } from "react";

/** Colored dot that trails the pointer. Over an element with data-cursor="Visit" it grows and shows that word. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const el = dot.current!;
    const move = (e: PointerEvent) => {
      const over = e.target as Element;
      const word = over.closest?.<HTMLElement>("[data-cursor]")?.dataset.cursor;
      el.toggleAttribute("data-word", !!word);
      if (word) el.firstElementChild!.textContent = word;
      el.style.opacity = !word && over.closest?.(".reveal, a, button, input, textarea, select") ? "0" : "1";
      el.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    };
    const leave = () => (el.style.opacity = "0");
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={dot} aria-hidden className="group pointer-events-none fixed left-0 top-0 z-[70] opacity-0 transition-[transform,opacity] duration-200 ease-out">
      <div className="grid h-36 w-36 -translate-x-1/2 -translate-y-1/2 scale-[.22] place-items-center rounded-full bg-vermilion font-display text-4xl text-transparent transition duration-300 ease-out group-data-[word]:scale-100 group-data-[word]:text-pitch" />
    </div>
  );
}
