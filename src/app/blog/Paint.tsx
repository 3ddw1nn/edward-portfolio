"use client";

import { useEffect, useRef } from "react";
import type { MotionValue } from "framer-motion";

// Everything is measured in picture widths; both pictures are 3:4.
const CX = 0.52;
const CY = 0.567;
const BRISTLES = 30;
const BRUSH = 0.15;
const STEPS = 14;
// How many strokes are on the go at once
const ACTIVE = 9;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
// Repeatable noise, so scrolling back unpaints the same strokes
const noise = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

type Stroke = { r: number; from: number; sweep: number };

/** Curved strokes that start in the ring's opening and work outward, following its shape. */
const STROKES: Stroke[] = [];
for (let r = 0.04, turn = 2.4; r < 1.2; r += 0.095) {
  const count = Math.max(2, Math.round((r * 2 * Math.PI) / 0.6));
  const sweep = (2 * Math.PI) / count;
  for (let i = 0; i < count; i++) {
    const stroke = { r, from: turn + i * sweep, sweep: sweep * 1.3 };
    const lands = Array.from({ length: 9 }, (_, k) => point(stroke, k / 8, 0)).some(([x, y]) => x > -0.08 && x < 1.08 && y > -0.08 && y < 1.42);
    if (lands) STROKES.push(stroke);
  }
  turn += 0.9;
}

function point({ r, from, sweep }: Stroke, t: number, offset: number) {
  const a = from + sweep * t;
  const d = r + offset + 0.012 * Math.sin(a * 3 + r * 20);
  return [CX + d * 0.88 * Math.cos(a), CY + d * 1.12 * Math.sin(a)] as const;
}

/** Eats into the four sides so the picture ends in brush marks, not a straight cut, until it's finished. */
function rag(c: CanvasRenderingContext2D, w: number, h: number, left: number) {
  const size = w * Math.min(1, left * 2.5);
  const side = (length: number, seed: number, at: (along: number, depth: number) => [number, number]) => {
    c.beginPath();
    c.moveTo(...at(0, -1));
    for (let along = 0, n = seed; along < length; along += w * (0.0015 + noise(n) * 0.005), n++) {
      // A slow wave for where each brush load ran out, thin tapered bristles on top
      const a = along / w;
      const wave = 0.04 + 0.018 * Math.sin(a * 17 + seed) + 0.012 * Math.sin(a * 41 + seed * 2);
      c.lineTo(...at(along, size * (wave + (n % 2 ? 0.045 * noise(n + 0.3) ** 2 : -0.008))));
    }
    c.lineTo(...at(length, size * 0.04));
    c.lineTo(...at(length, -1));
    c.fill();
  };
  side(h, 0, (y, d) => [d, y]);
  side(h, 1000, (y, d) => [w - d, y]);
  side(w, 2000, (x, d) => [x, d]);
  side(w, 3000, (x, d) => [x, h - d]);
}

function draw(canvas: HTMLCanvasElement, img: HTMLImageElement, progress: number) {
  const c = canvas.getContext("2d");
  if (!c) return;
  const w = canvas.width;
  c.globalCompositeOperation = "source-over";
  c.clearRect(0, 0, w, canvas.height);
  if (progress <= 0) return;
  if (progress < 1) {
    c.lineCap = "round";
    c.lineJoin = "round";
    STROKES.forEach((stroke, s) => {
      const age = (progress * (STROKES.length + ACTIVE) - s) / ACTIVE;
      if (age <= 0) return;
      const reach = 1 - (1 - clamp(age * 1.6)) ** 2;
      for (let b = 0; b < BRISTLES; b++) {
        const n = noise(s * BRISTLES + b);
        const start = n * 0.1;
        const end = reach * (1 - noise(n * 99) * 0.14);
        if (end <= start) continue;
        const offset = ((b + 0.5) / BRISTLES - 0.5) * BRUSH + (noise(s + 0.5) - 0.5) * 0.05;
        // Dry streaks first, then the paint settles and closes the gaps
        c.lineWidth = w * (BRUSH / BRISTLES) * (0.2 + n * 0.6 + clamp(age - 0.45) * 2.4);
        c.beginPath();
        for (let k = 0; k <= STEPS; k++) {
          const [x, y] = point(stroke, start + ((end - start) * k) / STEPS, offset);
          c.lineTo(x * w, y * w);
        }
        c.stroke();
      }
    });
    c.globalCompositeOperation = "destination-out";
    rag(c, w, canvas.height, 1 - progress);
    c.globalCompositeOperation = "source-in";
  }
  c.drawImage(img, 0, 0, w, canvas.height);
}

/** A picture that gets brushed onto the page as `progress` goes from 0 to 1. */
export function Paint({ src, progress }: { src: string; progress: MotionValue<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const img = new Image();
    let ready = false;
    const paint = (v: number) => {
      if (ready) draw(canvas, img, v);
    };
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      ready = true;
      paint(progress.get());
    };
    img.src = src;
    const stop = progress.on("change", paint);
    return () => {
      img.onload = null;
      stop();
    };
  }, [src, progress]);

  return <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full" />;
}
