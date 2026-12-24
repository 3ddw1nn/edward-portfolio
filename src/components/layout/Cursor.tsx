"use client";

import { useEffect, useRef } from "react";

/** Colored dot that trails the pointer. The real cursor stays visible. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const el = dot.current!;
    const move = (e: PointerEvent) => {
      const over = e.target as Element;
      el.style.opacity = over.closest?.(".reveal, a, button, input, textarea, select") ? "0" : "1";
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
    <div ref={dot} aria-hidden className="pointer-events-none fixed -left-4 -top-4 z-[70] h-8 w-8 rounded-full bg-vermilion opacity-0 transition-[transform,opacity] duration-200 ease-out" />
  );
}
