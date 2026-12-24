import type { Metadata } from "next";
import { ArrowUpRight, Plus } from "lucide-react";
import Image from "next/image";
import { projects } from "@/data/projects";
import { AppsHero } from "./AppsHero";
import type { AppProject } from "@/types";

export const metadata: Metadata = {
  title: "Apps — Edward Lee",
  description: `${projects.length} web and mobile products I've built, including CardDojo, Post Train, Bloom Studios and the Knoxlabs partner portal.`,
  alternates: { canonical: "/portfolio/applications" },
};

type Size = "lead" | "large" | "small";

// Order comes from data/projects.ts: first is the lead, next four are large, the rest compact.
const [lead, ...others] = projects;
const large = others.slice(0, 4);
const small = others.slice(4);

const titleSize: Record<Size, string> = {
  lead: "text-5xl md:text-7xl",
  large: "text-3xl md:text-5xl",
  small: "text-3xl",
};

const imageSizes: Record<Size, string> = {
  lead: "(min-width: 1024px) 66vw, 100vw",
  large: "(min-width: 768px) 50vw, 100vw",
  small: "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
};

function Project({ project, size }: { project: AppProject; size: Size }) {
  const { title, year, description, longDescription, features, technologies, url, screenshotUrl } =
    project;
  const isLead = size === "lead";

  const screenshot = screenshotUrl && (
    <Image
      src={screenshotUrl}
      alt={`${title} screenshot`}
      fill
      priority={isLead}
      sizes={imageSizes[size]}
      className="object-cover object-top transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.02]"
    />
  );
  const frame =
    "group relative block aspect-[4/3] overflow-hidden bg-pitch ring-1 ring-inset ring-tan/25";

  return (
    <article className={isLead ? "grid gap-8 lg:grid-cols-12 lg:gap-12 lg:items-start" : ""}>
      <div className={isLead ? "lg:col-span-8" : ""}>
        {url ? (
          // The text link below is the accessible one; this just makes the image clickable.
          <a href={url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden data-cursor="Visit" className={frame}>
            {screenshot}
          </a>
        ) : (
          <div className={frame}>{screenshot}</div>
        )}
      </div>

      <div className={isLead ? "lg:col-span-4 lg:pt-4" : "mt-6"}>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className={`font-display leading-none tracking-[-0.02em] text-balance ${titleSize[size]}`}>
            {title}
          </h2>
          <span className="shrink-0 tabular-nums">{year}</span>
        </div>
        <p className={`mt-3 max-w-[60ch] leading-relaxed ${isLead ? "text-xl" : "text-lg"}`}>
          {description}
        </p>

        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-tan px-5 py-3 font-semibold text-pitch transition-colors hover:bg-mustard"
          >
            {url.includes("github.com") ? "View code" : "Visit site"}
            <span className="sr-only"> for {title}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        )}

        <details className="group/details mt-6 border-t border-tan/30 [interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden motion-safe:[&::details-content]:[transition:height_300ms_ease-out,content-visibility_300ms_allow-discrete] [&[open]::details-content]:h-auto">
          <summary
            className="flex cursor-pointer list-none items-center justify-between py-4 font-semibold [&::-webkit-details-marker]:hidden"
          >
            <span>
              Details<span className="sr-only"> about {title}</span>
            </span>
            <Plus
              className="h-4 w-4 transition-transform duration-300 group-open/details:rotate-45"
              aria-hidden
            />
          </summary>
          <div className="max-w-[70ch] space-y-5 pb-4 pt-1 leading-relaxed">
            <p>{longDescription}</p>
            <ul className="list-disc space-y-1.5 pl-5 marker:text-mustard">
              {features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <p>
              <span className="font-bold">Built with</span> {technologies.join(", ")}
            </p>
          </div>
        </details>
      </div>
    </article>
  );
}

export default function ApplicationsPage() {
  return (
    <div className="bg-pitch">
      <AppsHero>
        I learned to code before AI tools existed, which means I know what&apos;s happening under the hood. I can leverage
        AI to work faster, but I&apos;m not dependent on it.
      </AppsHero>

      <div className="px-4 pt-16 md:px-14 md:pt-24">
        <Project project={lead} size="lead" />
      </div>

      <div className="px-4 py-24 md:px-14 md:py-36">
        <div className="grid items-start gap-x-12 gap-y-20 md:grid-cols-2 md:gap-y-28">
          {large.map((project) => (
            <Project key={project.id} project={project} size="large" />
          ))}
        </div>

        <div className="mt-24 grid items-start gap-x-10 gap-y-16 sm:grid-cols-2 md:mt-36 lg:grid-cols-3">
          {small.map((project) => (
            <Project key={project.id} project={project} size="small" />
          ))}
        </div>
      </div>
    </div>
  );
}
