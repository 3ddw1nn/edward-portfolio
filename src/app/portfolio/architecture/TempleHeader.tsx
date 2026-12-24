"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Letters } from "@/components/shared/Letters";
import { Temple } from "./Temple";

/** Pinned header: scrolling flies through the temple and pulls the two halves of the title apart. */
export function TempleHeader({ children }: { children: React.ReactNode }) {
  const header = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: header, offset: ["start start", "end end"] });
  const p = useTransform(scrollYProgress, (v) => (still ? 0 : v));
  const left = useTransform(p, [0.04, 0.45], ["0vw", "-75vw"]);
  const right = useTransform(p, [0.04, 0.45], ["0vw", "75vw"]);
  const fade = useTransform(p, [0.02, 0.14], [1, 0]);

  return (
    <header ref={header} className="relative h-[360svh] motion-reduce:h-[100svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div aria-hidden className="absolute inset-0">
          <Temple p={p} />
        </div>
        <motion.div style={{ opacity: fade }} className="absolute inset-0 bg-[linear-gradient(transparent_45%,#0d0d0d)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-[6svh] px-4 text-center">
          <h1 className="headline text-[min(11.8vw,28svh)] text-periwinkle">
            <span className="sr-only">Architecture</span>
            <span aria-hidden className="flex justify-center">
              <motion.span style={{ x: left }}>
                <Letters>Archi</Letters>
              </motion.span>
              <motion.span style={{ x: right }}>
                <Letters delay={0.2}>tecture</Letters>
              </motion.span>
            </span>
          </h1>
          <motion.p style={{ opacity: fade }} className="mx-auto mt-6 w-fit max-w-[36rem] text-pretty bg-pitch px-5 py-3 text-lg font-medium leading-relaxed md:text-xl">
            {children}
          </motion.p>
        </div>
      </div>
    </header>
  );
}
