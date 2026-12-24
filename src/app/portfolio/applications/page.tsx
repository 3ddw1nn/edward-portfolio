import { ArrowLeft, ArrowUpRight, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { projects } from "@/data/projects";
import type { AppProject } from "@/types";

type Size = "lead" | "large" | "small";

// Order comes from data/projects.ts: first is the lead, next four are large, the rest compact.
const [lead, ...others] = projects;
const large = others.slice(0, 4);
const small = others.slice(4);

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

const titleSize: Record<Size, string> = {
  lead: "text-4xl md:text-5xl",
  large: "text-2xl md:text-3xl",
  small: "text-xl",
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
    "group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-zinc-900 ring-1 ring-inset ring-white/15 md:rounded-3xl";

  return (
    <article className={isLead ? "grid gap-8 lg:grid-cols-12 lg:gap-12 lg:items-start" : ""}>
      <div className={isLead ? "lg:col-span-8" : ""}>
        {url ? (
          // The text link below is the accessible one; this just makes the image clickable.
          <a href={url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden className={frame}>
            {screenshot}
          </a>
        ) : (
          <div className={frame}>{screenshot}</div>
        )}
      </div>

      <div className={isLead ? "lg:col-span-4 lg:pt-4" : "mt-6"}>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className={`font-semibold leading-tight tracking-[-0.03em] text-balance ${titleSize[size]}`}>
            {title}
          </h2>
          <span className="shrink-0 text-sm tabular-nums text-white/60">{year}</span>
        </div>
        <p className={`mt-3 max-w-[60ch] leading-relaxed text-white/70 ${isLead ? "text-lg" : ""}`}>
          {description}
        </p>

        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-6 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-medium transition-colors ${
              isLead ? "bg-white text-black hover:bg-white/85" : "bg-white/10 hover:bg-white hover:text-black"
            } ${focusRing}`}
          >
            {url.includes("github.com") ? "View code" : "Visit site"}
            <span className="sr-only"> for {title}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        )}

        <details className="group/details mt-6 border-t border-white/15 [interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden motion-safe:[&::details-content]:[transition:height_300ms_ease-out,content-visibility_300ms_allow-discrete] [&[open]::details-content]:h-auto">
          <summary
            className={`flex cursor-pointer list-none items-center justify-between py-4 text-sm font-medium text-white/70 transition-colors hover:text-white [&::-webkit-details-marker]:hidden ${focusRing}`}
          >
            <span>
              Details<span className="sr-only"> about {title}</span>
            </span>
            <Plus
              className="h-4 w-4 transition-transform duration-300 group-open/details:rotate-45"
              aria-hidden
            />
          </summary>
          <div className="max-w-[70ch] space-y-5 pb-4 pt-1 text-[0.9375rem] leading-relaxed text-white/70">
            <p>{longDescription}</p>
            <ul className="list-disc space-y-1.5 pl-5 marker:text-white/40">
              {features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <p>
              <span className="font-medium text-white">Built with</span> {technologies.join(", ")}
            </p>
          </div>
        </details>
      </div>
    </article>
  );
}

export default function ApplicationsPage() {
  return (
    <div className="w-full min-h-screen bg-black font-sans text-white selection:bg-white selection:text-black">
      <div className="container mx-auto px-4 pb-24 pt-28 md:px-6 md:pb-32 md:pt-32">
        <Link
          href="/#work"
          className={`group rounded-sm inline-flex items-center gap-2 text-sm text-white/60 transition-colors hover:text-white ${focusRing}`}
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden />
          Back to work
        </Link>

        <header className="mb-12 mt-8 grid gap-6 md:mb-16 lg:grid-cols-12 lg:items-end lg:gap-12">
          <h1 className="text-6xl font-semibold leading-none tracking-[-0.04em] md:text-8xl lg:col-span-8">Apps</h1>
          <p className="max-w-[60ch] leading-relaxed text-white/70 lg:col-span-4">
            I learned to code before AI tools existed — which means I know what&apos;s happening
            under the hood. I can leverage AI to work faster, but I&apos;m not dependent on it.
          </p>
        </header>

        <Project project={lead} size="lead" />

        <div className="mt-20 grid items-start gap-x-10 gap-y-16 md:mt-28 md:grid-cols-2 md:gap-y-20">
          {large.map((project) => (
            <Project key={project.id} project={project} size="large" />
          ))}
        </div>

        <div className="mt-20 grid items-start gap-x-8 gap-y-14 sm:grid-cols-2 md:mt-28 lg:grid-cols-3">
          {small.map((project) => (
            <Project key={project.id} project={project} size="small" />
          ))}
        </div>
      </div>
    </div>
  );
}
