"use client";

import { useEffect, useRef } from "react";

export type SceneName = "machine" | "tower";

const FRAMES = 120;

/**
 * 3D scene behind its parent that plays with the scroll: forward going down, rewinding going up.
 * It stays pinned to the screen while a taller parent scrolls past. Reduced motion shows a still.
 */
export function Scene({ name, backwards = false, className = "" }: { name: SceneName; backwards?: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = box.current!;
    const ctx = canvas.current!.getContext("2d")!;
    const frames: HTMLImageElement[] = [];
    // Phones get every other frame, for half the download
    const step = innerWidth < 768 ? 2 : 1;
    const count = FRAMES / step;

    const load = () => {
      // Every 8th frame first, so scrolling works early and then gets smoother
      const order = [...Array(count).keys()].sort((a, b) => Number(a % 8 > 0) - Number(b % 8 > 0) || a - b);
      for (const i of order) {
        const img = new Image();
        img.onload = () => (frames[i] = img);
        img.src = `/scenes/${name}/${String(i * step).padStart(3, "0")}.webp`;
      }
    };

    const target = () => {
      const { top, height } = root.getBoundingClientRect();
      const lead = top + scrollY < 10 ? 0 : innerHeight * 0.7; // scenes further down start while still sliding in
      const range = height - innerHeight + lead;
      const p = Math.min(1, Math.max(0, (lead - top) / (range > 0 ? range : height)));
      return (backwards ? 1 - p : p) * (count - 1);
    };

    const nearest = (i: number) => {
      for (let d = 0; d < 8; d++) if (frames[i - d] ?? frames[i + d]) return frames[i - d] ?? frames[i + d];
    };

    let raf = 0;
    let at = -1;
    let drawn = "";
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const to = target();
      at = at < 0 ? to : at + (to - at) * 0.14;
      const i = Math.floor(at);
      const a = nearest(i);
      const b = nearest(Math.min(i + 1, count - 1));
      const key = `${a?.src}${b?.src}${(at - i).toFixed(2)}`;
      if (!a || !b || key === drawn) return;
      drawn = key;
      // Blend the two neighbouring frames so slow scrolling never looks steppy
      ctx.globalAlpha = 1;
      ctx.drawImage(a, 0, 0);
      ctx.globalAlpha = at - i;
      ctx.drawImage(b, 0, 0);
    };

    let started = false;
    const near = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        if (!e.isIntersecting) return;
        if (!started) load();
        started = true;
        tick();
      },
      { rootMargin: "120%" },
    );
    near.observe(root);
    return () => {
      near.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [name, backwards]);

  const fit = `absolute inset-x-0 top-0 h-full w-full object-cover portrait:h-[62%]`;
  // "lighten" makes the black background of the frames melt into the page's.
  return (
    <div ref={box} aria-hidden className={`absolute inset-0 overflow-clip mix-blend-lighten ${className}`}>
      <div className="sticky top-0 h-[100svh] max-h-full">
        <img src={`/scenes/${name}.webp`} alt="" className={fit} />
        <canvas ref={canvas} width={1280} height={720} className={fit} />
      </div>
    </div>
  );
}
