"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";

/** Wave of dots, two circles, a spinning triangle and two lines. */
function JudgmentShapes({ p }: { p: MotionValue<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { scrollY } = useScroll();

  const draw = () => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#fff";
    for (let y = 0; y < c.height + 44; y += 44)
      for (let x = 0; x < c.width + 44; x += 44) {
        const wave = (Math.sin(((x + y) / 44) * 0.35 - scrollY.get() * 0.015) + 1) / 2;
        ctx.globalAlpha = 0.2 + wave * 0.7;
        ctx.beginPath();
        ctx.arc(x, y, 0.6 + wave * 1.6, 0, 7);
        ctx.fill();
      }
  };
  useMotionValueEvent(p, "change", (v) => v < 1 && draw());
  useEffect(() => {
    const fit = () => {
      canvas.current!.width = canvas.current!.clientWidth;
      canvas.current!.height = canvas.current!.clientHeight;
      draw();
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const arc = useTransform(p, [0, 0.6], [0.04, 0.5]);
  const leftTurn = useTransform(p, [0, 0.6], [0, 80]);
  const rightTurn = useTransform(p, [0, 0.6], [0, -80]);
  const spin = useTransform(p, [0, 0.8], [0, 360]);
  const line = useTransform(p, [0, 0.4], [0, 1]);
  const scan = useTransform(p, [0, 0.7], ["-60vw", "60vw"]);

  return (
    <>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <motion.svg style={{ rotate: leftTurn }} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth={0.25} className="absolute left-[12vw] top-1/2 -mt-[60vh] h-[120vh] w-[120vh] max-md:-left-[60vw]">
        <motion.circle cx={50} cy={50} r={49} style={{ pathLength: arc }} />
      </motion.svg>
      <motion.svg style={{ rotate: rightTurn }} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth={0.28} className="absolute -right-[36vh] top-1/2 -mt-[25vh] h-[80vh] w-[80vh]">
        <motion.circle cx={50} cy={50} r={49} style={{ pathLength: arc }} />
      </motion.svg>
      <motion.svg style={{ rotate: spin }} viewBox="0 0 56 48" fill="none" stroke="currentColor" strokeWidth={0.5} className="absolute left-1/2 top-16 -ml-12 w-24">
        <polygon points="28,2 2,46 54,46" />
      </motion.svg>
      <motion.div style={{ scaleX: line }} className="absolute inset-x-[8vw] top-[55%] h-px bg-current" />
      <motion.div style={{ x: scan, rotate: 22 }} className="absolute -top-1/2 left-1/2 h-[200%] w-px bg-gradient-to-b from-transparent via-white to-transparent" />
    </>
  );
}

/** The Last Judgment with geometry that draws itself, pinned while a taller parent scrolls past. */
export function Painting() {
  const box = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: box, offset: ["start start", "end start"] });
  const fixed = useMotionValue(0.3);
  const p = useReducedMotion() ? fixed : scrollYProgress;
  const zoom = useTransform(p, [0, 1], [1, 1.25]);
  const fade = useTransform(p, [0.55, 0.8], [1, 0]);

  return (
    <div ref={box} aria-hidden className="absolute inset-0 overflow-clip text-white [mask-image:linear-gradient(#000_60%,transparent)]">
      <div className="sticky top-0 h-[100svh] max-h-full overflow-hidden">
        <motion.div style={{ scale: zoom }} className="absolute inset-0">
          <picture>
            <source media="(max-width: 767px)" srcSet="/scenes/judgment-sm.webp" />
            <img src="/scenes/judgment.webp" alt="" className="painting-in h-full w-full object-cover object-[39%_0%] md:object-[50%_11%]" />
          </picture>
          <div className="absolute inset-0 bg-pitch/55" />
        </motion.div>
        <motion.div style={{ opacity: fade }} className="absolute inset-0">
          <JudgmentShapes p={p} />
        </motion.div>
      </div>
    </div>
  );
}
