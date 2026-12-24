"use client";

import { Fragment } from "react";

/** Large statement. Words light up on scroll; the pointer opens a circle onto a second line. Wrap accents in *stars*. */
export function RevealText({ text, under, accent, underColor }: { text: string; under: string; accent: string; underColor: string }) {
  const words = text.split(" ");
  let on = false;
  const type = "font-display text-[clamp(2rem,5.1vw,5.6rem)] leading-[1.02] tracking-[-0.03em]";

  return (
    <div
      className="reveal relative -m-6 p-6 md:-m-12 md:p-12"
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        // The hidden layer reaches 12rem past this box, so the circle never gets cut off.
        const past = 12 * parseFloat(getComputedStyle(document.documentElement).fontSize);
        e.currentTarget.style.setProperty("--x", `${e.clientX - box.left + past}px`);
        e.currentTarget.style.setProperty("--y", `${e.clientY - box.top + past}px`);
      }}
    >
      <p className={`lit ${type}`}>
        {words.map((word, i) => {
          if (word.startsWith("*")) on = true;
          const color = on ? accent : "";
          if (/\*[.,]?$/.test(word)) on = false;
          return (
            <Fragment key={i}>
              <span className={`inline-block ${color}`} style={{ "--i": i / words.length } as React.CSSProperties}>
                {word.replaceAll("*", "")}
              </span>{" "}
            </Fragment>
          );
        })}
      </p>
      <div aria-hidden className={`reveal-under pointer-events-none absolute -inset-48 z-10 hidden p-48 md:block ${underColor}`}>
        <p className={`p-12 text-pitch ${type}`}>{under}</p>
      </div>
    </div>
  );
}
