"use client";

import { useEffect, useRef } from "react";

export type SceneName = "helmet" | "engine" | "dragon" | "tower";

/** Looping 3D clip behind its parent, pinned to the screen while a taller parent scrolls past. Reduced motion keeps the still. */
export function Scene({ name, className = "" }: { name: SceneName; className?: string }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const v = video.current!;
    // Download and play only while on screen. If the browser refuses (low power mode), the poster stays.
    const seen = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    seen.observe(v);
    return () => seen.disconnect();
  }, []);

  // "lighten" makes the clip's black background melt into the page's.
  return (
    <div aria-hidden className={`absolute inset-0 overflow-clip mix-blend-lighten ${className}`}>
      <div className="sticky top-0 h-[100svh] max-h-full">
        <video ref={video} src={`/scenes/${name}.mp4`} poster={`/scenes/${name}.webp`} muted loop playsInline preload="none" className={`h-full w-full object-cover portrait:h-[60%] ${name === "dragon" ? "portrait:object-[83%]" : ""}`} />
      </div>
    </div>
  );
}
