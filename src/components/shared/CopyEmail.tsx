"use client";

import { useState } from "react";

const EMAIL = "ehleedev@gmail.com";

export function CopyEmail() {
  const [status, setStatus] = useState("Copy email");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setStatus("Copied");
    } catch {
      setStatus("Couldn't copy, select it above");
    }
    setTimeout(() => setStatus("Copy email"), 2500);
  };

  return (
    <>
      <a href={`mailto:${EMAIL}`} className="block w-fit font-display text-[clamp(1.45rem,7.1vw,8rem)] leading-tight transition-colors hover:text-pitch">
        {EMAIL}
      </a>
      <button onClick={copy} className="mt-8 -skew-x-6 bg-pitch px-7 py-4 text-lg font-semibold text-bone transition-colors hover:bg-bone hover:text-pitch">
        <span aria-live="polite">{status}</span>
      </button>
    </>
  );
}
