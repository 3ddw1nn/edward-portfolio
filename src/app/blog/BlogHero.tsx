"use client";

import { useEffect, useRef } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Letters } from "@/components/shared/Letters";
import { Paint } from "./Paint";

// Where the ring's opening sits in the picture. It stays put while everything grows around it.
const X = 0.52;
const Y = 0.425;

/** Edward's "Akira": its ring is the O in BLOG. It loads as the ink drawing, gets painted in, and scrolling goes through it while the rest is painted around it. */
export function BlogHero() {
  const header = useRef<HTMLElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: header, offset: ["start start", "end end"] });
  const p = useTransform(scrollYProgress, (v) => (still ? 0 : v));
  const scale = useTransform(p, (v) => {
    if (!v || !ring.current) return 1;
    // Big enough at the end for the painting to cover the screen
    const full = 1.04 * Math.max(innerWidth / 2 / ((1 - X) * ring.current.offsetWidth), innerHeight * 0.54 / (Y * ring.current.offsetHeight));
    return Math.pow(full, Math.min(1, v / 0.85));
  });
  const x = useTransform(p, [0, 0.3], ["0.215em", "0em"]); // the ring is off the middle of the word
  const letters = useTransform(p, [0.45, 0.65], [1, 0]);
  const painting = useTransform(p, [0.08, 0.85], [0, 1]);
  const color = useMotionValue(0);
  const fade = useTransform(p, [0.02, 0.14], [1, 0]);

  useEffect(() => {
    if (still) {
      color.set(1);
      return;
    }
    const painted = animate(color, 1, { duration: 3, delay: 0.9, ease: "easeInOut" });
    return () => painted.stop();
  }, [still, color]);

  return (
    <header ref={header} className="relative h-[300svh] motion-reduce:h-[100svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div style={{ scale, x }} className="absolute inset-0 origin-[50%_46%] text-[min(25vw,62svh)]">
          <div ref={ring} aria-hidden className="absolute left-1/2 top-[46%] aspect-[3/4] w-[0.86em]" style={{ transform: `translate(${-X * 100}%, ${-Y * 100}%)` }}>
            <img src="/scenes/akira-ink.webp" alt="" className="absolute inset-0 h-full w-full" />
            <Paint src="/scenes/akira-ring.webp" progress={color} />
            <Paint src="/scenes/akira.webp" progress={painting} />
          </div>
          <h1 className="headline absolute inset-x-0 top-[46%]">
            <span className="sr-only">Blog</span>
            <motion.span style={{ opacity: letters, y: "-50%" }} aria-hidden className="absolute right-[calc(50%+0.37em)] top-0">
              <Letters>Bl</Letters>
            </motion.span>
            <motion.span style={{ opacity: letters, y: "-50%" }} aria-hidden className="absolute left-[calc(50%+0.33em)] top-0">
              <Letters delay={0.2}>g</Letters>
            </motion.span>
          </h1>
        </motion.div>
        <motion.p style={{ opacity: fade }} className="absolute inset-x-6 bottom-[7svh] mx-auto max-w-[36rem] text-pretty text-center text-lg font-medium leading-relaxed md:text-xl">
          Notes on engineering, design systems, mobile development, and the overlap between code and craft.
        </motion.p>
      </div>
    </header>
  );
}
