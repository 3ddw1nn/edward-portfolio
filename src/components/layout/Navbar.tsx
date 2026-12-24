"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Github, Mail } from "lucide-react";

const navLinks = [
  { label: "About", href: "/#about" },
  { label: "Work", href: "/#work" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "#contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [section, setSection] = useState("");

  useEffect(() => {
    setMenuOpen(false);
    setSection("");
    // Highlight whichever homepage section crosses the middle of the screen
    const seen = new IntersectionObserver(
      (entries) => entries.forEach(({ isIntersecting, target: { id } }) => setSection((now) => (isIntersecting ? `/#${id}` : now === `/#${id}` ? "" : now))),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    document.querySelectorAll("section[id]").forEach((s) => seen.observe(s));
    return () => seen.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [menuOpen]);

  const isActive = (href: string) => (href.startsWith("/#") ? pathname === "/" && section === href : pathname.startsWith(href));

  return (
    <>
      <header className={`pointer-events-none fixed inset-x-0 top-0 flex ${menuOpen ? "z-[60]" : "z-50"} items-start justify-between bg-gradient-to-b from-pitch to-transparent p-6 md:bg-none md:px-14 md:pt-12`}>
        <Link
          href="/"
          aria-label="Edward Lee, home"
          className="pointer-events-auto relative z-10 grid h-12 w-12 place-items-center rounded-full bg-tan pb-0.5 font-display text-xl tracking-[-0.06em] text-pitch transition-colors hover:bg-vermilion"
        >
          EL
        </Link>

        <nav aria-label="Main" className="pointer-events-auto -mr-4 -mt-3 hidden flex-col items-end gap-1.5 rounded-xl bg-pitch/75 px-4 py-3 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "true" : undefined}
              className={`font-semibold uppercase transition-colors hover:text-vermilion ${isActive(link.href) ? "text-tan" : "text-tan/80"}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          className="pointer-events-auto relative z-10 rounded-full bg-pitch/80 px-4 py-3 font-semibold uppercase md:hidden"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
        >
          {menuOpen ? "Close" : "Menu"}
        </button>

        {menuOpen && (
          <nav id="mobile-menu" aria-label="Main" className="pointer-events-auto fixed inset-0 flex flex-col justify-center gap-4 bg-pitch px-6 md:hidden">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)} className="headline w-fit text-6xl active:text-vermilion">
                {link.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <div className="fixed bottom-10 left-11 z-40 hidden flex-col gap-7 rounded-full bg-pitch/75 px-3 py-4 lg:flex">
        <a href="https://github.com/3ddw1nn" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="transition-colors hover:text-vermilion">
          <Github className="h-5 w-5" />
        </a>
        <a href="mailto:ehleedev@gmail.com" aria-label="Email" className="transition-colors hover:text-vermilion">
          <Mail className="h-5 w-5" />
        </a>
      </div>
    </>
  );
}
