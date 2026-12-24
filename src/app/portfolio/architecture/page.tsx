import Image from "next/image";
import { archProjects } from "@/data/architecture";
import { PageHeader } from "@/components/shared/PageHeader";

export default function ArchitecturePage() {
  return (
    <div className="bg-pitch">
      <PageHeader title="Architecture" scene="tower" color="text-periwinkle">
        10 residential design concepts across the US, where form meets function and space tells a story.
      </PageHeader>

      <div className="space-y-24 py-24 md:space-y-40 md:py-36">
        {archProjects.map((p, i) => (
          <article key={p.id} className={`flex flex-col ${i % 2 ? "md:items-end" : ""}`}>
            <div className="relative w-full md:w-[86%]">
              <Image src={p.src} alt={p.title} width={2000} height={1201} sizes="(min-width: 768px) 86vw, 100vw" loading={i ? "lazy" : "eager"} className="h-auto w-full" />
            </div>
            <div className="mt-8 grid w-full gap-4 px-6 md:w-[86%] md:grid-cols-[1.3fr_1fr] md:gap-12 md:px-14">
              <h2 className="font-display text-4xl leading-none tracking-[-0.02em] md:row-span-2 md:text-7xl">{p.title}</h2>
              <p className="text-lg font-semibold text-periwinkle">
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
