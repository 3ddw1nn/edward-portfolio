"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Letters } from "@/components/shared/Letters";
import { Painting } from "./Painting";

/** Headline pinned over the painting. Scrolling slides its lines apart in opposite directions. */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const left = useTransform(scrollYProgress, [0.1, 1], ["0vw", still ? "0vw" : "-110vw"]);
  const right = useTransform(scrollYProgress, [0.1, 1], ["0vw", still ? "0vw" : "110vw"]);
  const name = useTransform(scrollYProgress, [0, 0.3], [1, 0]);
  const br = <br className="md:hidden" />;

  return (
    <section ref={section} className="relative h-[230svh] motion-reduce:h-[100svh]">
      <Painting />
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center overflow-hidden text-center">
        <motion.p style={{ opacity: name }} className="label mb-6 text-white">
          Edward Lee
        </motion.p>
        <h1 className="headline text-[min(16vw,14svh)] text-white [text-shadow:0_2px_30px_rgb(0_0_0/0.5)] md:text-[min(8.4vw,20svh)]">
          <motion.span style={{ x: left }} className="block">
            <span className="text-vermilion">
              <Letters delay={0.3}>Artist</Letters>
            </span>{" "}
            {br}
            <Letters delay={0.5}>turned</Letters>
          </motion.span>
          <motion.span style={{ x: right }} className="block">
            <span className="text-periwinkle">
              <Letters delay={0.7}>architect</Letters>
            </span>{" "}
            {br}
            <Letters delay={0.95}>turned</Letters>
          </motion.span>
          <motion.span style={{ x: left }} className="block text-mustard">
            <Letters delay={1.15}>engineer</Letters>
          </motion.span>
        </h1>
      </div>
    </section>
  );
}
