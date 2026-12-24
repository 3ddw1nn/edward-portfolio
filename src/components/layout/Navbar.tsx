"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navLinks = [
  { label: "Work", href: "/#work" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [menuOpen]);

  const tab = "-skew-x-6 bg-pitch text-bone";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-start justify-between p-4 md:px-8 md:py-6">
      <Link href="/" className={`${tab} pointer-events-auto relative z-10 px-4 py-2.5 font-display text-base transition-colors hover:bg-blood md:text-lg`}>
        Edward Lee
      </Link>

      <nav aria-label="Main" className={`${tab} pointer-events-auto hidden md:flex`}>
        {navLinks.map((link) => {
          const isActive = pathname === link.href || pathname.startsWith(link.href + "/");
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive ? "page" : undefined}
              className={`px-5 py-3 text-[0.9375rem] font-semibold transition-colors hover:bg-blood hover:text-white ${isActive ? "bg-bone text-pitch" : ""}`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      <button
        className={`${tab} pointer-events-auto relative z-10 px-4 py-3 text-[0.9375rem] font-semibold md:hidden`}
        onClick={() => setMenuOpen((v) => !v)}
        aria-expanded={menuOpen}
        aria-controls="mobile-menu"
      >
        {menuOpen ? "Close" : "Menu"}
      </button>

      {menuOpen && (
        <nav id="mobile-menu" aria-label="Main" className="pointer-events-auto fixed inset-0 flex flex-col justify-center gap-3 bg-blood px-6 md:hidden">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className={`${tab} w-fit px-5 py-3 font-display text-4xl active:bg-bone active:text-pitch`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
