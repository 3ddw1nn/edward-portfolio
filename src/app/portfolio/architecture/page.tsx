import Image from "next/image";
import { archProjects } from "@/data/architecture";
import { PageHeader } from "@/components/shared/PageHeader";

export default function ArchitecturePage() {
  return (
    <div className="bg-cobalt text-bone">
      <PageHeader title="Architecture" scene="city" tag="bg-cobalt text-bone">
        10 residential design concepts across the US, where form meets function and space tells a story.
      </PageHeader>

      <div className="space-y-24 py-24 md:space-y-40 md:py-36">
        {archProjects.map((p, i) => (
          <article key={p.id} className={`flex flex-col ${i % 2 ? "md:items-end" : ""}`}>
            <div className="relative w-full border-y-[6px] border-pitch md:w-[86%]">
              <Image src={p.src} alt={p.title} width={2000} height={1201} sizes="(min-width: 768px) 86vw, 100vw" loading={i ? "lazy" : "eager"} className="h-auto w-full" />
              <h2 className={`absolute -top-6 left-4 -skew-x-6 bg-pitch px-4 pb-2 pt-1 font-display text-2xl leading-tight md:-top-7 md:text-4xl lg:-top-9 lg:text-5xl ${i % 2 ? "" : "md:left-10"}`}>
                {p.title}
              </h2>
            </div>
            <div className="mt-6 grid w-full gap-4 px-6 md:mt-9 md:w-[86%] md:grid-cols-[1fr_2fr] md:gap-12 md:px-10">
              <p className="text-lg font-semibold">
                {p.location}
                <br />
                {p.style}, {p.year}
              </p>
              <p className="max-w-[62ch] text-lg leading-relaxed">{p.description}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
