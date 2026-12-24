"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { Letters } from "@/components/shared/Letters";
import { projects } from "@/data/projects";
import type { AppProject } from "@/types";

const GAP = 520; // px of depth between two screenshots
const START = 250; // how close the nearest one already is on load

type Device = "laptop" | "monitor" | "tablet" | "phone";

// The order you fly past them. Phones and tablets show a real capture at that size, "<name>-phone.webp".
const flight: [title: string, device: Device][] = [
  ["CardDojo", "laptop"],
  ["Trovr", "phone"],
  ["Post Train", "tablet"],
  ["Momo", "laptop"],
  ["Muffin App", "phone"],
  ["Bloom Studios", "monitor"],
  ["Knoxlabs VR Partner Portal", "laptop"],
  ["JobSignal", "tablet"],
  ["StartupFiles", "monitor"],
  ["ContentDesk", "laptop"],
  ["ClosedAI", "phone"],
  ["Content Farmer", "monitor"],
  ["Story Discount", "laptop"],
  ["Lexcalibur AI", "tablet"],
];
const shots = flight.map(([title, device]) => ({ project: projects.find((p) => p.title === title)!, device }));

const metal = "bg-gradient-to-b from-[#b9b4aa] to-[#6d6961]";

function Screen({ src, device }: { src: string; device: Device }) {
  if (device === "phone")
    return (
      <div className="relative rounded-[13%/6.2%] bg-[#1c1b1a] p-[4%] ring-2 ring-[#8a857b]">
        <img src={src.replace(".webp", "-phone.webp")} alt="" className="aspect-[390/844] w-full rounded-[10%/4.8%] object-cover" />
        <div className="absolute left-1/2 top-[2.8%] h-[2.6%] w-[28%] -translate-x-1/2 rounded-full bg-[#1c1b1a]" />
      </div>
    );
  if (device === "tablet")
    return (
      <div className="relative rounded-[5.5%/4.2%] bg-[#1c1b1a] p-[4.5%] ring-2 ring-[#8a857b]">
        <img src={src.replace(".webp", "-tablet.webp")} alt="" className="aspect-[3/4] w-full rounded-[1.5%/1.1%] object-cover object-top" />
        <div className="absolute left-1/2 top-[1.4%] aspect-square w-[1.4%] -translate-x-1/2 rounded-full bg-[#4a4740]" />
      </div>
    );
  return (
    <div>
      <div className="relative z-10 rounded-[2%] bg-[#1c1b1a] p-[1.8%] ring-1 ring-[#8a857b]">
        <img src={src} alt="" className="aspect-[16/10] w-full object-cover object-top" />
      </div>
      {device === "laptop" ? (
        <div className={`relative -mx-[7%] aspect-[100/5.5] rounded-b-[2%/40%] [clip-path:polygon(6%_0,94%_0,100%_62%,99%_100%,1%_100%,0_62%)] ${metal}`}>
          <div className="absolute inset-x-[11%] top-0 h-[46%] bg-[repeating-linear-gradient(90deg,#1c1b1a_0_2.2%,transparent_2.2%_2.6%)]" />
          <div className="absolute left-[42%] top-[62%] h-[14%] w-[16%] bg-[#4a4740]" />
        </div>
      ) : (
        <>
          <div className={`mx-auto aspect-[2/1] w-[17%] ${metal}`} />
          <div className={`mx-auto aspect-[14/1] w-[38%] rounded-t-full ${metal}`} />
        </>
      )}
    </div>
  );
}

const width: Record<Device, string> = { laptop: "w-[max(28vw,14rem)]", monitor: "w-[max(29vw,14rem)]", tablet: "w-[max(18vw,9.5rem)]", phone: "w-[max(11vw,6.5rem)]" };

/** A device hanging in space at its own depth, fading in from the dark as the camera nears. */
function Shot({ project, device, i, camera }: { project: AppProject; device: Device; i: number; camera: MotionValue<number> }) {
  const z = START - i * GAP;
  const opacity = useTransform(camera, (c) => {
    const d = z + c;
    return d > 0 ? Math.max(0, Math.min(1, (850 - d) / 250)) : Math.max(0, 1 + d / 3600);
  });
  const visibility = useTransform(opacity, (o) => (o > 0 ? "visible" : "hidden"));
  // The golden angle spreads them around the middle without a pattern
  const angle = i * 2.4 + 2.7;
  const Tag = project.url ? "a" : "div";
  return (
    <motion.div
      style={{ opacity, visibility, z, x: "-50%", y: "-50%", rotateY: -Math.cos(angle) * 22, left: `${50 + Math.cos(angle) * 36}%`, top: `${50 + Math.sin(angle) * 34}%` }}
      className={`absolute ${width[device]}`}
    >
      <Tag {...(project.url && { href: project.url, target: "_blank", rel: "noopener noreferrer", tabIndex: -1, "data-cursor": "Visit" })} className="block">
        <Screen src={project.screenshotUrl!} device={device} />
      </Tag>
    </motion.div>
  );
}

/** Scrolling flies through the title, then past every project. */
export function AppsHero({ children }: { children: React.ReactNode }) {
  const header = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: header, offset: ["start start", "end end"] });
  const p = useTransform(scrollYProgress, (v) => (still ? 0 : v));
  const camera = useTransform(p, [0, 1], [0, (projects.length - 1.5) * GAP]);
  const scale = useTransform(p, [0, 0.22], [1, 9]);
  const fade = useTransform(p, [0.1, 0.2], [1, 0]);
  const dim = useTransform(p, [0, 0.16], [0.4, 1]); // keeps the title readable
  const textFade = useTransform(p, [0, 0.06], [1, 0]);

  return (
    <header ref={header} className="relative h-[420svh] motion-reduce:h-[100svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div style={{ opacity: dim }} aria-hidden className="absolute inset-0 [perspective:1000px]">
          <motion.div style={{ z: camera }} className="absolute inset-0 [transform-style:preserve-3d]">
            {shots.map(({ project, device }, i) => (
              <Shot key={project.id} project={project} device={device} i={i} camera={camera} />
            ))}
          </motion.div>
        </motion.div>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <motion.h1 style={{ scale, opacity: fade }} className="headline text-[min(30vw,40svh)] text-mustard md:text-[min(23vw,46svh)]">
            <Letters>Apps</Letters>
          </motion.h1>
          <motion.p
            style={{ opacity: textFade }}
            className="mt-6 max-w-[38rem] text-pretty bg-pitch px-5 py-3 text-lg font-medium leading-relaxed md:text-xl"
          >
            {children}
          </motion.p>
        </div>
      </div>
    </header>
  );
}
