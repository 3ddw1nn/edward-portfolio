import { codeSkills, programSkills } from "@/data/skills";

const line = (words: string[]) => words.join("  /  ") + "  /  ";
const third = Math.ceil(codeSkills.length / 3);
const tapes = [0, 1, 2].map((i) => line(codeSkills.slice(i * third, (i + 1) * third).map((s) => s.title)));
const programs = line(programSkills.map((s) => s.title));
const roles = line(["Artist", "Architect", "Engineer"]);
const label = "label absolute left-6 top-24 z-10 bg-pitch px-4 py-3 text-tan md:left-[17vw] md:top-6";

const Clip = ({ name, className = "", style }: { name: string; className?: string; style?: React.CSSProperties }) => (
  <img src={`/collage/${name}.webp`} alt="" loading="lazy" className={`max-w-none ${className}`} style={style} />
);

/** Painted faces and the point of each cut-out that sits on the statue's neck, in percent. */
const faces = [
  ["pearl", 46, 74],
  ["mona", 50, 95],
  ["ermine", 34, 94],
  ["medusa", 56, 94],
] as const;

/** Headless marble that keeps getting a new painted head. */
function Statue({ name, neck, offset, className }: { name: string; neck: [number, number]; offset: number; className: string }) {
  return (
    <div className={`jitter absolute bottom-0 w-fit ${className}`}>
      <Clip name={name} className="h-full w-auto" />
      {faces.map(([face, x, y], i) => (
        <div key={face} className="swap absolute h-[42%]" style={{ left: `${neck[0]}%`, top: `${neck[1]}%`, "--i": (i + offset) % 4 } as React.CSSProperties}>
          <Clip name={`face-${face}`} className="h-full w-auto" style={{ transform: `translate(-${x}%, -${y}%)` }} />
        </div>
      ))}
    </div>
  );
}

const wall = [
  ["hadrian", "pop-color", "50%"],
  ["pearl", "", "50%"],
  ["diana", "pop-color", "6%"],
  ["medusa", "", "50%"],
  ["paris", "pop-color max-lg:hidden", "12%"],
];

/**
 * Pop-art collage in four shots, built from Greek marbles and Renaissance paintings (all public domain).
 * Each shot sticks, then the next one cuts over it in rising bars.
 */
export function TitleSequence() {
  return (
    <section aria-label="Tools" className="relative text-pitch">
      <div className="sr-only">
        <h2>Tools</h2>
        <p>{codeSkills.map((s) => s.title).join(", ")}</p>
        <p>{programSkills.map((s) => s.title).join(", ")}</p>
      </div>

      <div aria-hidden className="shot mb-[60svh] bg-vermilion">
        <div className="flex h-full flex-col justify-evenly text-pitch">
          {tapes.map((t, i) => (
            <div key={i} className="tape headline whitespace-pre text-[clamp(5rem,27svh,18rem)]" style={{ animationDirection: i % 2 ? "reverse" : "normal" }}>
              {t + t}
            </div>
          ))}
        </div>
        <div className="jitter absolute left-1/2 top-[4svh] -ml-[min(37svh,48vw)] aspect-[1000/1244] h-[min(92svh,119vw)] max-md:top-[24svh]">
          <Clip name="head" className="h-full w-full" />
          {/* The fourth beat shows the marble's own eyes */}
          {["pearl", "mona", "medusa"].map((eyes, i) => (
            <div key={eyes} className="swap absolute left-[61.6%] top-[51.1%] w-[102%]" style={{ "--i": i } as React.CSSProperties}>
              <Clip name={`eyes-${eyes}`} className="w-full -translate-x-1/2 -translate-y-1/2" style={{ rotate: `${[-2, 1.5, -1][i]}deg` }} />
            </div>
          ))}
        </div>
        <p className={label}>I build with</p>
      </div>

      <div aria-hidden className="shot mb-[60svh] bg-mustard">
        <div className="absolute left-[38vw] top-1/2 h-[min(84svh,96vw)] w-[min(84svh,96vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-tan max-md:left-1/2" />
        <div className="halftone" />
        <Statue name="knidos" neck={[47, 4]} offset={0} className="left-[20vw] h-[min(70svh,128vw)] md:h-[min(70svh,64vw)] max-md:bottom-20 max-md:left-[9vw]" />
        <Statue name="meleager" neck={[31, 5]} offset={2} className="left-[46vw] h-[min(70svh,128vw)] md:h-[min(70svh,64vw)] max-md:bottom-20 max-md:left-[52vw]" />
        <p className={label}>I design with</p>
        <div className="tape headline absolute bottom-0 whitespace-pre bg-pitch pb-6 pt-7 text-6xl text-tan md:hidden">{programs + programs}</div>
        <p className="absolute inset-y-0 right-0 hidden w-[24vw] flex-col justify-end bg-pitch pb-[4svh] pl-[1.5vw] font-display text-[min(4.4svh,2.6vw)] uppercase leading-[1.05] text-tan md:flex">
          {programSkills.map((s) => (
            <span key={s.title}>{s.title}</span>
          ))}
        </p>
      </div>

      <div aria-hidden className="shot mb-[60svh] grid grid-cols-2 grid-rows-2 gap-1.5 bg-pitch lg:grid-cols-5 lg:grid-rows-1 lg:gap-3">
        {wall.map(([name, color, x], i) => (
          <div key={name} className={`relative overflow-hidden ${color}`} style={{ "--i": i / 2 } as React.CSSProperties}>
            <Clip name={`wall-${name}`} className="drift absolute inset-0 h-full w-full object-cover" style={{ animationDelay: `${-i * 1.7}s`, objectPosition: x }} />
          </div>
        ))}
      </div>

      <div aria-hidden className="shot bg-verdigris">
        <div className="absolute left-1/2 top-[7svh] h-[min(76svh,90vw)] w-[min(76svh,90vw)] -translate-x-1/2 rounded-full bg-vermilion max-md:top-[18svh]" />
        <div className="halftone" />
        <div className="tape headline absolute bottom-[3svh] whitespace-pre text-[clamp(7rem,40svh,28rem)]">{roles.repeat(4)}</div>
        <div className="reach-left absolute left-0 top-[34svh] w-[50vw]">
          <Clip name="hand-adam" className="w-full -translate-y-1/2" />
        </div>
        <div className="reach-right absolute right-0 top-[34svh] w-[50vw]">
          <Clip name="hand-god" className="w-full -translate-y-[46%]" />
        </div>
      </div>
      {/* Room for the last shot to stay pinned */}
      <div className="h-[60svh]" />
    </section>
  );
}
