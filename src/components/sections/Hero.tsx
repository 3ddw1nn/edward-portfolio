"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";

// Ranges sit between the cuts in heroScene.ts (0.2, 0.46, 0.72).
const disciplines = [
  { title: "Engineering", line: "Web and mobile products, built end to end.", link: "See the apps", href: "/portfolio/applications", from: 0.225, to: 0.435, color: "bg-sulfur text-pitch" },
  { title: "Art", line: "Digital painting, ink, sculpture and concept art.", link: "See the art", href: "/portfolio/illustrations", from: 0.485, to: 0.695, color: "bg-bone text-pitch" },
  { title: "Architecture", line: "Homes and spaces, from sketch to drawing set.", link: "See the buildings", href: "/portfolio/architecture", from: 0.745, to: 0.94, color: "bg-cobalt text-bone" },
];

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const [active, setActive] = useState(-1);
  const [intro, setIntro] = useState(true);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (still) return;
    setIntro(p < 0.05);
    setActive(disciplines.findIndex((d) => p > d.from && p < d.to));
  });

  useEffect(() => {
    if (still || !canvas.current) return;
    let stop: (() => void) | undefined;
    let gone = false;
    import("./heroScene")
      .then(({ createHeroScene }) => createHeroScene(canvas.current!, () => scrollYProgress.get()))
      .then((dispose) => {
        if (gone) return dispose();
        stop = dispose;
        setLive(true);
      })
      .catch((error) => console.warn("Hero stays a still image:", error));
    return () => {
      gone = true;
      stop?.();
    };
  }, [still, scrollYProgress]);

  return (
    <section ref={section} className="relative h-[700vh] bg-pitch motion-reduce:h-auto">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-blood text-bone">
        <h1 className="sr-only">Edward Lee</h1>
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet="/scenes/wasteland-sm.webp" />
          <img src="/scenes/wasteland.webp" alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
        </picture>
        <canvas ref={canvas} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${live ? "opacity-100" : "opacity-0"}`} />

        <div className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 px-6 pb-7 transition-opacity duration-300 md:px-10 ${intro ? "" : "opacity-0"}`}>
          <p className="text-lg font-medium md:text-xl">Engineer. Artist. Architect.</p>
          <p className="hidden text-base md:block">Los Angeles</p>
        </div>

        {disciplines.map((d, i) => (
          <div
            key={d.title}
            className={`absolute inset-x-0 bottom-0 px-6 pb-12 transition-[opacity,transform,visibility] duration-300 ease-out md:inset-y-0 md:right-auto md:flex md:flex-col md:justify-center md:px-10 md:pb-0 ${active === i ? "visible translate-x-0 opacity-100" : "invisible -translate-x-10 opacity-0"}`}
          >
            <h2 className={`${d.color} w-fit -skew-x-6 px-4 pb-2 pt-1 font-display text-[clamp(2.4rem,6.4vw,6.5rem)] leading-[1.1]`}>{d.title}</h2>
            <p className="mt-3 w-fit max-w-[25rem] -skew-x-6 bg-pitch px-4 py-3 text-lg text-bone">{d.line}</p>
            <Link href={d.href} className="mt-3 inline-flex w-fit -skew-x-6 items-center gap-3 bg-blood px-6 py-4 text-lg font-semibold text-white transition-colors hover:bg-pitch">
              {d.link} <ArrowRight className="h-5 w-5" aria-hidden />
            </Link>
          </div>
        ))}
      </div>

      <nav aria-label="Portfolio" className="relative hidden motion-reduce:grid md:grid-cols-3">
        {disciplines.map((d) => (
          <Link key={d.href} href={d.href} className={`${d.color} px-6 py-14 font-display text-3xl hover:underline`}>
            {d.title}
          </Link>
        ))}
      </nav>
    </section>
  );
}
