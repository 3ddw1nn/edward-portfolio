import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Hero } from "@/components/sections/Hero";
import { TitleSequence } from "@/components/sections/TitleSequence";
import { RevealText } from "@/components/shared/RevealText";
import { Rows, type Row } from "@/components/shared/Rows";
import { projects } from "@/data/projects";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const bands = ["bg-vermilion", "bg-mustard", "bg-verdigris", "bg-periwinkle", "bg-tan"];
const column = "px-6 md:pl-[17vw] md:pr-[12vw]";

const work: Row[] = [
  { title: "Engineering", text: "Web and mobile products, built end to end.", href: "/portfolio/applications", band: "bg-mustard" },
  { title: "Gallery", text: "Painting, ink, sculpture and architectural renderings, hung in a 3D room.", href: "/portfolio/gallery", band: "bg-vermilion" },
  { title: "Writing", text: "Notes on the overlap between code and craft.", href: "/blog", band: "bg-verdigris" },
];

const history = [
  ["Now", "Founder and CTO, CardDojo", "Trading card marketplace", "https://carddojo.app"],
  ["2025", "Knoxlabs VR Partner Portal", "Orders, logistics and support for headset partners", "https://dashboard.knoxlabs.com/"],
  ["2019", "Illustration and sculpture", "Trained at Pratt Institute and California College of the Arts", "/portfolio/gallery"],
  ["Earlier", "Architectural rendering", "Houses and clubhouses for J Bullock & Associates", "/portfolio/gallery#architecture"],
];

const apps: Row[] = projects.slice(0, 6).map((p, i) => ({
  title: p.title.replace(" VR Partner Portal", ""),
  text: p.description,
  href: p.url ?? "/portfolio/applications",
  band: bands[i % bands.length],
}));

export default function Home() {
  return (
    <>
      <Hero />

      <section id="about" className="relative overflow-x-clip pb-8 pt-28 md:pb-24 md:pt-48">
        <div className={`relative ${column}`}>
          <h2 className="label mb-8">About me</h2>
          <RevealText
            text="I'm the *founder and CTO* of CardDojo, a self-taught engineer with a background in fine art and architecture."
            under="I learned to draw, then to draft, then to code. I don't separate aesthetics from function."
            accent="text-vermilion"
            underColor="bg-vermilion"
          />
        </div>
      </section>

      <section id="work" className="relative overflow-x-clip pb-28 pt-24 md:pb-48 md:pt-28">
        <h2 className={`${column} label mb-8`}>What I do</h2>
        <div className="relative">
          <Rows rows={work} />
        </div>
      </section>

      <section>
        <div className="overflow-x-clip pt-28 md:pt-48">
          <div className={column}>
            <h2 className="label mb-8">Experience</h2>
            <RevealText
              text="I taught myself to code *from scratch,* then shipped a full mobile app, client websites, and the dashboard Knoxlabs still runs on."
              under="I learned before AI made it easy, so I know what's happening under the hood."
              accent="text-mustard"
              underColor="bg-mustard"
            />
          </div>
        </div>

        <div className="relative overflow-x-clip py-24 md:py-40">
          <h2 className={`${column} label relative mb-8`}>History</h2>
          <ol className="relative border-b border-tan/20">
            {history.map(([when, what, where, href], i) => (
              <li key={when} className="border-t border-tan/20">
                <Link
                  href={href}
                  {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
                  className="group relative block hover:text-pitch focus-visible:text-pitch focus-visible:outline-none"
                >
                  <div aria-hidden className={`absolute inset-0 transition-[clip-path] duration-300 ease-out [clip-path:inset(50%_0)] group-hover:[clip-path:inset(0)] group-focus-visible:[clip-path:inset(0)] ${bands[i]}`} />
                  <div className={`${column} relative grid items-center gap-1 py-8 md:grid-cols-[14rem_1fr_auto] md:py-10`}>
                    <span className="from-left self-start font-display text-3xl md:text-4xl">{when}</span>
                    <div className="from-right">
                      <p className="font-display text-3xl leading-tight md:text-4xl">{what}</p>
                      <p className="mt-2 text-lg opacity-75 group-hover:opacity-100 group-focus-visible:opacity-100">{where}</p>
                    </div>
                    <ArrowUpRight aria-hidden className="h-8 w-8 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 max-md:absolute max-md:right-6 max-md:top-9 max-md:h-6 max-md:w-6" />
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <div className="relative overflow-x-clip pb-28 pt-28 md:pb-48 md:pt-52">
          <div className="relative">
            <div className={column}>
              <h2 className="label mb-8">Apps</h2>
              <RevealText
                text={`I've built ${projects.length} products, from *trading cards* to AI companions to VR logistics.`}
                under="Any information. Three clicks. No exceptions."
                accent="text-verdigris"
                underColor="bg-verdigris"
              />
            </div>
            <div className="mt-24 md:mt-40">
              <Rows rows={[...apps, { title: `All ${projects.length}`, text: "Every app, with details and links.", href: "/portfolio/applications", band: "bg-vermilion" }]} />
            </div>
          </div>
        </div>

        <TitleSequence />
      </section>

      <section className="clicks relative h-[260svh] text-pitch motion-reduce:h-[100svh]">
        <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center overflow-hidden px-4 text-center">
          {["bg-vermilion", "bg-mustard", "bg-tan"].map((color, i) => (
            <div key={color} aria-hidden className={`click-circle absolute left-1/2 top-1/2 -ml-[75vmax] -mt-[75vmax] h-[150vmax] w-[150vmax] rounded-full ${color}`} style={{ "--i": i } as React.CSSProperties} />
          ))}
          <p className="headline relative text-[min(10.3vw,17svh)]">
            {["Any information.", "Three clicks.", "No exceptions."].map((line, i) => (
              <span key={line} className="click-line block" style={{ "--i": i } as React.CSSProperties}>
                {line}{" "}
              </span>
            ))}
          </p>
          <p className="click-line relative mt-8 text-lg font-medium md:text-xl" style={{ "--i": 2 } as React.CSSProperties}>
            The rule I design by
          </p>
        </div>
      </section>
    </>
  );
}
