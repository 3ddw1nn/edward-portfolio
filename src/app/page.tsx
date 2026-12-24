import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Hero } from "@/components/sections/Hero";
import { CopyEmail } from "@/components/shared/CopyEmail";
import { projects } from "@/data/projects";
import { codeSkills, programSkills } from "@/data/skills";

const [featured, ...rest] = projects;
const selected = rest.slice(0, 4);
// Two wide panels and two narrow ones, like a manga page.
const panels = ["md:col-span-7", "md:col-span-5", "md:col-span-5", "md:col-span-7"];

const facts = [
  ["Started", "Fine art and illustration, then self-taught architecture and code"],
  ["Built", "Mobile apps, production dashboards, full-stack web products"],
  ["Education", "Pratt Institute, California College of the Arts"],
  ["Based in", "Los Angeles, CA"],
  ["Now", "Open to full-time and contract engineering roles"],
];

export default function Home() {
  return (
    <>
      <Hero />

      <section id="work" className="overflow-hidden bg-blood text-white">
        <div className="grid items-center gap-10 px-6 py-20 md:px-10 md:py-32 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <h2 className="font-display text-[clamp(3rem,7vw,7rem)] leading-none">{featured.title}</h2>
            <p className="mt-8 max-w-[34rem] text-xl leading-relaxed">
              A trading card marketplace where every graded slab carries a scannable price and ownership history. Scan a card
              to see live market prices and recent sales. Built with Next.js, React Native, and NestJS.
            </p>
            {featured.url && (
              <a href={featured.url} target="_blank" rel="noopener noreferrer" className="mt-10 inline-flex -skew-x-6 items-center gap-3 bg-pitch px-7 py-4 text-lg font-semibold transition-colors hover:bg-bone hover:text-pitch">
                Visit CardDojo <ArrowRight className="h-5 w-5" aria-hidden />
              </a>
            )}
          </div>
          <div className="relative aspect-[4/3] -skew-x-3 overflow-hidden border-[6px] border-pitch bg-pitch lg:col-span-7 lg:-mr-20">
            <Image src={featured.screenshotUrl!} alt="CardDojo marketplace homepage" fill sizes="(min-width: 1024px) 60vw, 100vw" className="skew-x-3 scale-[1.06] object-cover object-top" />
          </div>
        </div>
      </section>

      <section aria-label="More apps" className="bg-pitch p-2 md:p-3">
        <div className="grid gap-2 md:grid-cols-12 md:gap-3">
          {selected.map((p, i) => (
            <Link key={p.id} href="/portfolio/applications" className={`group relative block h-[62vw] overflow-hidden bg-bone md:h-[36vw] ${panels[i]}`}>
              <Image src={p.screenshotUrl!} alt={`${p.title} screenshot`} fill sizes="(min-width: 768px) 58vw, 100vw" className="object-cover object-left-top transition-transform duration-500 ease-out motion-safe:group-hover:scale-105" />
              <h3 className="absolute bottom-4 left-4 -skew-x-6 bg-pitch px-4 pb-1.5 pt-1 font-display text-2xl transition-colors group-hover:bg-blood md:text-4xl">{p.title}</h3>
            </Link>
          ))}
        </div>
        <Link href="/portfolio/applications" className="mt-2 flex items-center justify-between bg-sulfur px-6 py-8 font-display text-2xl text-pitch transition-colors hover:bg-bone md:mt-3 md:px-10 md:py-12 md:text-5xl">
          All {projects.length} apps <ArrowRight className="h-8 w-8 md:h-14 md:w-14" aria-hidden />
        </Link>
      </section>

      <section id="about" className="bg-bone text-pitch">
        <div className="px-6 py-24 md:px-10 md:py-36">
          <h2 className="max-w-[20ch] font-display text-[clamp(2.1rem,5.4vw,5.5rem)] leading-[1.12]">
            Artist, then architect, then engineer.
          </h2>
          <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-2 lg:gap-24">
            <div className="max-w-[62ch] space-y-6 text-lg leading-relaxed md:text-xl md:leading-relaxed">
              <p>I&apos;m Edward Lee, a self-taught engineer with a background in fine art and architectural design.</p>
              <p>
                I started in art, developing an eye for composition, proportion, and detail. From there I taught myself
                architectural drafting and designed residential homes. Then, before AI made it easy, I taught myself to code
                from scratch: built and published a full mobile application, shipped client websites, and engineered the
                infrastructure dashboard that Knoxlabs still runs on today.
              </p>
              <p>I don&apos;t separate aesthetics from function. Every product I touch is designed to feel as good as it works.</p>
            </div>
            <dl className="border-t-4 border-pitch">
              {facts.map(([label, value]) => (
                <div key={label} className="grid gap-1 border-b-2 border-pitch py-5 sm:grid-cols-[9rem_1fr]">
                  <dt className="font-bold">{label}</dt>
                  <dd className="text-lg">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <blockquote className="mt-20 w-fit -skew-x-6 bg-pitch px-6 py-6 text-bone md:mt-28 md:px-10 md:py-8">
            <p className="font-display text-2xl leading-snug md:text-5xl md:leading-tight">Any information. Three clicks. No exceptions.</p>
            <footer className="mt-3 text-lg">The three-click rule I design by</footer>
          </blockquote>
        </div>
      </section>

      <section aria-label="Skills" className="bg-pitch px-6 py-24 md:px-10 md:py-32">
        {[
          ["I build with", codeSkills],
          ["I draw and cut with", programSkills],
        ].map(([title, skills]) => (
          <div key={title as string} className="grid gap-4 py-8 lg:grid-cols-[18rem_1fr] lg:gap-14">
            <h2 className="font-display text-2xl leading-tight text-sulfur md:text-3xl">{title as string}</h2>
            <p className="max-w-[75ch] text-xl leading-relaxed md:text-2xl md:leading-relaxed">
              {(skills as typeof codeSkills).map((s) => s.title).join(", ")}
            </p>
          </div>
        ))}
      </section>

      <section id="contact" className="bg-cobalt px-6 py-28 text-bone md:px-10 md:py-44">
        <h2 className="mb-6 text-xl font-semibold md:text-2xl">Got something to build? Write to me.</h2>
        <CopyEmail />
      </section>
    </>
  );
}
