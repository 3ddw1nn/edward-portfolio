"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Letters } from "@/components/shared/Letters";

/** Edward's "Lucifer Christ Capricorn", full bleed. Scrolling travels from the horns to the tail while the title parts. */
export function BlogHero() {
  const header = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: header, offset: ["start start", "end end"] });
  // Share of the picture's overflow that is already above the screen: 20% shows the wings and face
  const y = useTransform(p, (v) => {
    const at = still ? 20 : 20 + v * 80;
    return `calc(${at}svh - ${at}%)`;
  });
  const left = useTransform(p, [0.1, 0.8], ["0vw", still ? "0vw" : "-60vw"]);
  const right = useTransform(p, [0.1, 0.8], ["0vw", still ? "0vw" : "60vw"]);

  return (
    <header ref={header} className="relative h-[200svh] motion-reduce:h-[100svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="painting-in absolute inset-0">
          <motion.div style={{ y, x: "-50%" }} className="absolute left-1/2 top-0 aspect-[2544/3510] h-[max(138vw,130svh)]">
            <picture>
              <source media="(max-width: 767px)" srcSet="/scenes/lucifer-sm.webp" />
              <img src="/scenes/lucifer.webp" alt="" className="h-full w-full" />
            </picture>
          </motion.div>
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(transparent_45%,#0d0d0d)]" />

        <div className="absolute inset-x-0 bottom-[6svh] px-6 text-center">
          <h1 className="headline text-[min(31vw,40svh)] leading-[0.9] text-vermilion md:text-[min(23vw,52svh)]">
            <span className="sr-only">Blog</span>
            <span aria-hidden className="flex justify-center md:gap-[17vw]">
              <motion.span style={{ x: left }}>
                <Letters>Bl</Letters>
              </motion.span>
              <motion.span style={{ x: right }}>
                <Letters delay={0.2}>og</Letters>
              </motion.span>
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-[34rem] text-pretty text-lg font-medium leading-relaxed [text-shadow:0_0_14px_#0d0d0d,0_0_5px_#0d0d0d] md:text-xl">
            Notes on engineering, design systems, mobile development, and the overlap between code and craft.
          </p>
        </div>
      </div>
    </header>
  );
}
