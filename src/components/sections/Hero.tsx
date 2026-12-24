"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Letters } from "@/components/shared/Letters";

/** The Last Judgment as a dot print, black and tan. */
export function JudgmentPrint({ className = "" }: { className?: string }) {
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet="/collage/judgment-sm.webp" />
      <img src="/collage/judgment.webp" alt="" className={`absolute inset-0 h-full w-full object-cover ${className}`} />
    </picture>
  );
}

/** Figures cut out of the Last Judgment in front of its print, with the headline on paper strips. Scrolling pulls the layers apart. */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: section, offset: ["start start", "end end"] });
  const move = (to: string, from = "0vw") => [from, still ? from : to];
  const left = useTransform(p, [0.05, 0.7], move("-115vw"));
  const right = useTransform(p, [0.05, 0.7], move("115vw"));
  const exitLeft = useTransform(p, [0.1, 0.8], move("-45vw"));
  const exitRight = useTransform(p, [0.1, 0.8], move("45vw"));
  const print = useTransform(p, [0, 1], [1, still ? 1 : 1.3]);
  const circle = useTransform(p, [0.15, 0.9], [1, still ? 1 : 4]);
  const christ = useTransform(p, [0.05, 1], [1, still ? 1 : 1.35]);
  const spin = useTransform(p, [0, 1], [0, still ? 0 : 200]);
  const strip = "inline-block px-[0.18em] pb-[0.1em] pt-[0.12em]";
  const br = <br className="md:hidden" />;

  return (
    <section ref={section} className="relative h-[230svh] motion-reduce:h-[100svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div aria-hidden>
          <motion.div style={{ scale: print }} className="absolute inset-0">
            <JudgmentPrint />
          </motion.div>
          <motion.svg style={{ rotate: spin }} viewBox="0 0 56 48" className="absolute left-[8vw] top-[9svh] w-[min(24vw,34svh)] fill-mustard max-md:left-[4vw] max-md:top-[14svh]">
            <polygon points="28,2 2,46 54,46" />
          </motion.svg>
          <motion.div style={{ rotate: spin }} className="absolute right-[10vw] top-[12svh] h-[min(26vw,40svh)] w-[min(26vw,40svh)] rounded-full bg-[linear-gradient(#4aa892_50%,transparent_50%)] max-md:right-[4vw]" />
          <motion.div style={{ scale: circle }} className="absolute left-1/2 top-[7svh] -ml-[min(37svh,43vw)] h-[min(74svh,86vw)] w-[min(74svh,86vw)] rounded-full bg-vermilion max-md:top-[14svh]" />

          <motion.div style={{ x: exitLeft }} className="absolute bottom-[4svh] left-[5vw] h-[min(74svh,96vw)] max-md:-left-[8vw] max-md:bottom-[16svh]">
            <div className="pop-in h-full" style={{ animationDelay: "0.35s" }}>
              <img src="/collage/damned.webp" alt="" className="jitter h-full w-auto max-w-none" />
            </div>
          </motion.div>
          <motion.div style={{ x: exitRight }} className="absolute bottom-[2svh] right-[4vw] h-[min(82svh,104vw)] max-md:-right-[14vw] max-md:bottom-[14svh]">
            <div className="pop-in h-full" style={{ animationDelay: "0.5s" }}>
              <img src="/collage/bart.webp" alt="" className="jitter h-full w-auto max-w-none [animation-delay:-0.4s]" />
            </div>
          </motion.div>
          <motion.div style={{ scale: christ, x: "-50%" }} className="absolute left-1/2 top-[5svh] h-[min(92svh,110vw)] origin-[60%_25%] max-md:top-[17svh] max-md:h-[min(80svh,142vw)]">
            <div className="pop-in h-full" style={{ animationDelay: "0.15s" }}>
              <img src="/collage/christ.webp" alt="" className="jitter h-full w-auto max-w-none [animation-delay:-0.7s]" />
            </div>
          </motion.div>
        </div>

        <div className="absolute inset-x-0 bottom-[5svh] text-center">
          <h1 className="headline text-[min(14vw,7.4svh)] leading-[0.95] md:text-[min(7.2vw,13.5svh)]">
            <motion.span style={{ x: left }} className="block -rotate-1">
              <span className={`${strip} bg-pitch text-tan`}>
                <span className="text-vermilion">
                  <Letters delay={0.7}>Artist</Letters>
                </span>{" "}
                {br}
                <Letters delay={0.85}>turned</Letters>
              </span>
            </motion.span>
            <motion.span style={{ x: right }} className="block rotate-[0.8deg]">
              <span className={`${strip} bg-tan text-pitch`}>
                <Letters delay={1}>architect</Letters> {br}
                <Letters delay={1.2}>turned</Letters>
              </span>
            </motion.span>
            <motion.span style={{ x: left }} className="block -rotate-[0.6deg]">
              <span className={`${strip} bg-mustard text-pitch`}>
                <Letters delay={1.35}>engineer</Letters>
              </span>
            </motion.span>
          </h1>
        </div>
        <p className="label absolute left-1/2 top-6 -translate-x-1/2 whitespace-nowrap bg-pitch px-4 py-3 text-tan max-md:top-[5.5rem]">Edward Lee</p>
      </div>
    </section>
  );
}
