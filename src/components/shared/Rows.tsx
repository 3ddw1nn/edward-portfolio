import Link from "next/link";

export type Row = { title: string; text: string; href: string; band: string };

/** Huge full-width links. Hover or focus opens a band of color with a short description. */
export function Rows({ rows }: { rows: Row[] }) {
  const title = "headline text-[clamp(2.3rem,9.2vw,4.5rem)] lg:whitespace-nowrap lg:text-[min(6.5vw,8.5rem)]";
  const grid = "grid items-center px-6 pb-3 pt-4 md:pl-[17vw] md:pr-[12vw] lg:grid-cols-[1fr_17vw] lg:gap-10 lg:pr-[6vw]";
  return (
    <ul className="border-b border-tan/20">
      {rows.map((r) => {
        const outside = r.href.startsWith("http");
        return (
          <li key={r.title} className="border-t border-tan/20">
            <Link href={r.href} {...(outside && { target: "_blank", rel: "noopener noreferrer" })} className="group relative block focus-visible:outline-none">
              <div className={grid}>
                <span className={`${title} relative w-fit`}>
                  <span className="opacity-20">{r.title}</span>
                  <span aria-hidden className="lit-row absolute inset-0">
                    {r.title}
                  </span>
                </span>
                <span className="mt-2 max-w-[46ch] pb-2 text-base leading-relaxed text-tan/80 lg:hidden">{r.text}</span>
              </div>
              <div
                className={`absolute inset-0 hidden text-pitch transition-[clip-path] duration-300 ease-out [clip-path:inset(50%_0)] group-hover:[clip-path:inset(0)] group-focus-visible:[clip-path:inset(0)] lg:block ${r.band}`}
              >
                <div className={`${grid} h-full`}>
                  <span aria-hidden className={title}>
                    {r.title}
                  </span>
                  <span className="line-clamp-5 text-xs font-semibold leading-tight xl:text-base xl:leading-tight">{r.text}</span>
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
