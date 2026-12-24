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
      <a href={`mailto:${EMAIL}`} className="block w-fit text-xl font-semibold underline-offset-4 hover:underline">
        {EMAIL}
      </a>
      <button onClick={copy} className="mt-4 rounded-full bg-tan px-6 py-3 font-semibold text-pitch transition-colors hover:bg-vermilion">
        <span aria-live="polite">{status}</span>
      </button>
    </>
  );
}
