import Image from "next/image";
import { Scene } from "@/components/sections/Scene";
import { RevealText } from "@/components/shared/RevealText";
import { Rows, type Row } from "@/components/shared/Rows";
import { projects } from "@/data/projects";
import { codeSkills, programSkills } from "@/data/skills";

const bands = ["bg-vermilion", "bg-mustard", "bg-verdigris", "bg-periwinkle", "bg-tan"];
const column = "px-6 md:pl-[17vw] md:pr-[12vw]";

const work: Row[] = [
  { title: "Engineering", text: "Web and mobile products, built end to end.", href: "/portfolio/applications", band: "bg-mustard" },
  { title: "Illustration", text: "Digital painting, ink, vector and concept art.", href: "/portfolio/illustrations", band: "bg-vermilion" },
  { title: "Architecture", text: "Residential concepts, from sketch to drawing set.", href: "/portfolio/architecture", band: "bg-periwinkle" },
  { title: "Writing", text: "Notes on the overlap between code and craft.", href: "/blog", band: "bg-verdigris" },
];

const history = [
  ["Now", "Open to engineering roles", "Full-time and contract, Los Angeles"],
  ["2026", "CardDojo", "Trading card marketplace"],
  ["2025", "Knoxlabs VR Partner Portal", "Orders, logistics and support for headset partners"],
  ["2022", "Residential design", "Ten house concepts across the US"],
  ["2019", "Illustration and sculpture", "Trained at Pratt Institute and California College of the Arts"],
];

const [featured, ...rest] = projects;
const apps: Row[] = rest.slice(0, 5).map((p, i) => ({
  title: p.title.replace(" VR Partner Portal", ""),
  text: p.description,
  href: p.url ?? "/portfolio/applications",
  band: bands[i],
}));

export default function Home() {
  return (
    <>
      <section className="relative flex h-[100svh] min-h-[36rem] flex-col items-center justify-end pb-12 text-center md:pb-14">
        <Scene name="helmet" className="[mask-image:linear-gradient(#000_80%,transparent)]" />
        <p className="label relative mb-6">Edward Lee</p>
        <h1 className="headline relative text-[min(16vw,9.5svh)] md:text-[min(8.4vw,17svh)]">
          <span className="text-vermilion">Artist</span> <br className="md:hidden" />
          turned <br />
          <span className="text-periwinkle">architect</span> <br className="md:hidden" />
          turned <br />
          <span className="text-mustard">engineer</span>
        </h1>
      </section>

      <section id="about" className="relative overflow-x-clip pt-28 md:pt-48">
        <div className={column}>
          <h2 className="label mb-8">About me</h2>
          <RevealText
            text="I'm a *self-taught* engineer with a background in fine art and architecture, building products that feel as good as they work."
            under="I learned to draw, then to draft, then to code. I don't separate aesthetics from function."
            accent="text-vermilion"
            underColor="bg-vermilion"
          />
          <h2 className="label mb-8 mt-32 md:mt-52">What I do</h2>
        </div>
        <Rows rows={work} />
      </section>

      <section id="work">
        <div className="relative mt-28 flex min-h-[100svh] items-center overflow-x-clip md:mt-48">
          <Scene name="engine" className="[mask-image:linear-gradient(transparent,#000_20%,#000_75%,transparent)]" />
          <div className={`${column} relative w-full`}>
            <h2 className="label mb-8">Experience</h2>
            <RevealText
              text="I taught myself to code *from scratch,* then shipped a full mobile app, client websites, and the dashboard Knoxlabs still runs on."
              under="I learned before AI made it easy, so I know what's happening under the hood."
              accent="text-mustard"
              underColor="bg-mustard"
            />
          </div>
        </div>

        <h2 className={`${column} label mb-8 mt-24`}>History</h2>
        <ol className="border-b border-tan/20">
          {history.map(([when, what, where]) => (
            <li key={when} className={`${column} grid gap-1 border-t border-tan/20 py-8 md:grid-cols-[14rem_1fr] md:py-10`}>
              <span className="font-display text-3xl md:text-4xl">{when}</span>
              <div>
                <p className="font-display text-3xl leading-tight md:text-4xl">{what}</p>
                <p className="mt-2 text-lg text-tan/75">{where}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="relative overflow-x-clip pb-28 pt-28 md:pb-48 md:pt-52">
          <Scene name="dragon" className="[mask-image:linear-gradient(transparent,#000_25%,#000_75%,transparent)] max-md:opacity-50" />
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

        <a href={featured.url} target="_blank" rel="noopener noreferrer" className="group relative mx-4 block md:ml-[10vw] md:mr-[12vw]">
          <Image src={featured.screenshotUrl!} alt="CardDojo marketplace homepage" width={1600} height={1200} sizes="(min-width: 768px) 78vw, 92vw" className="h-auto w-full" />
          <span className="absolute left-5 top-0 grid h-28 w-28 -translate-y-1/2 place-items-center rounded-full bg-vermilion text-center text-lg font-semibold leading-tight text-pitch transition-transform duration-300 ease-out group-hover:scale-125 md:left-[10vw] md:h-36 md:w-36">
            Visit
            <br />
            CardDojo
          </span>
        </a>

        <div className={`${column} py-28 md:py-48`}>
          <h2 className="label mb-10">Tools</h2>
          <p className="max-w-[75ch] text-xl leading-relaxed md:text-2xl md:leading-relaxed">{codeSkills.map((s) => s.title).join(", ")}</p>
          <p className="mt-8 max-w-[75ch] text-xl leading-relaxed text-tan/75 md:text-2xl md:leading-relaxed">{programSkills.map((s) => s.title).join(", ")}</p>
        </div>
      </section>

      <section id="contact" className="relative flex min-h-[100svh] flex-col items-center justify-center px-4 text-center">
        <Scene name="tower" className="[mask-image:linear-gradient(transparent,#000_25%,#000_75%,transparent)]" />
        <p className="headline relative text-[min(10.3vw,17svh)] [text-shadow:0_0_40px_#0d0d0d]">
          Any information.
          <br />
          <span className="text-periwinkle">Three clicks.</span>
          <br />
          No exceptions.
        </p>
        <p className="relative mt-8 text-lg font-medium [text-shadow:0_0_12px_#0d0d0d,0_0_5px_#0d0d0d] md:text-xl">The rule I design by</p>
      </section>
    </>
  );
}
