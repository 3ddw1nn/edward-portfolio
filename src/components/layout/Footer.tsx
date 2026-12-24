import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CopyEmail } from "@/components/shared/CopyEmail";

const links = [
  { label: "Apps", href: "/portfolio/applications", hover: "hover:text-mustard", arrow: "text-mustard" },
  { label: "Illustration", href: "/portfolio/illustrations", hover: "hover:text-vermilion", arrow: "text-vermilion" },
  { label: "Architecture", href: "/portfolio/architecture", hover: "hover:text-periwinkle", arrow: "text-periwinkle" },
  { label: "Blog", href: "/blog", hover: "hover:text-verdigris", arrow: "text-verdigris" },
  { label: "GitHub", href: "https://github.com/3ddw1nn", hover: "hover:text-tan", arrow: "text-tan" },
];

export function Footer() {
  return (
    <footer className="bg-pitch px-6 pb-16 pt-24 md:pb-24 md:pl-[17vw] md:pr-[12vw] md:pt-40">
      <h2 className="label">Connect</h2>
      <div className="mt-10 grid gap-14 md:grid-cols-[1.4fr_1fr]">
        <ul className="grid gap-x-10 gap-y-1 sm:grid-cols-2">
          {links.map((l) => (
            <li key={l.label}>
              <Link href={l.href} className={`inline-flex items-center gap-3 font-display text-4xl leading-tight transition-colors ${l.hover}`}>
                <ArrowUpRight className={`h-5 w-5 ${l.arrow}`} aria-hidden />
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div>
          <CopyEmail />
          <p className="mt-8 text-tan/75">Edward Lee © {new Date().getFullYear()}, Los Angeles</p>
        </div>
      </div>
    </footer>
  );
}
