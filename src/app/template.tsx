"use client";

import { useEffect } from "react";

export default function Template({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo(0, 0);
    }
  }, []);

  return (
    <>
      {/* Slanted cut between pages, same as the one between shots in the hero */}
      <div className="page-cut" aria-hidden />
      {children}
    </>
  );
}
