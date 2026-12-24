"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { collections, illustrations } from "@/data/illustrations";
import { CompareSlider } from "@/components/shared/CompareSlider";
import { ImageModal } from "@/components/shared/ImageModal";
import type { Illustration } from "@/types";
import { Gallery } from "./Gallery";

const pairs = [
  ["Geisha", "Demon Geisha"],
  ["Akira Ink", "Akira"],
].map((pair) => pair.map((title) => illustrations.find((i) => i.title === title)!));

export default function IllustrationsPage() {
  const [selected, setSelected] = useState<Illustration | null>(null);
  const [list, setList] = useState(false);
  const [room, setRoom] = useState<number | null>(null); // collection to land on in the list
  const played = useRef(false);

  useEffect(() => {
    if (list && room !== null) document.getElementById(`room-${room}`)?.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [list, room]);

  const show = (asList: boolean, at: number | null = null) => {
    setRoom(at);
    setList(asList);
  };

  return (
    <div className="bg-pitch">
      <h1 className="sr-only">Illustration</h1>
      <div className="fixed left-1/2 top-6 z-50 flex -translate-x-1/2 rounded-full bg-pitch/90 p-1 font-semibold md:top-12">
        {["Gallery", "List"].map((name, i) => (
          <button key={name} aria-pressed={list === !!i} onClick={() => show(!!i)} className="rounded-full px-4 py-1.5 transition-colors aria-pressed:bg-tan aria-pressed:text-pitch">
            {name}
          </button>
        ))}
      </div>

      {!list ? (
        <Gallery played={played} paused={!!selected} onOpen={setSelected} onRoom={(at) => show(true, at)} onFail={() => show(true)} />
      ) : (
        <div className="mx-auto max-w-[110rem] px-4 pb-20 pt-32 md:px-14 md:pb-28 md:pt-52">
          <h2 className="font-display text-4xl md:text-6xl">Drag to transform</h2>
          <div className="mt-8 grid gap-10 md:mt-12 md:grid-cols-2 md:gap-12">
            {pairs.map(([before, after]) => (
              <CompareSlider key={after.id} before={before} after={after} />
            ))}
          </div>

          {collections.map(({ title, items }, i) => (
            <section key={title} aria-labelledby={`room-${i}`} className="mt-24 md:mt-36">
              <h2 id={`room-${i}`} className="scroll-mt-24 font-display text-4xl md:scroll-mt-32 md:text-6xl">
                {title}
              </h2>
              <div className="mt-8 columns-2 gap-3 md:mt-12 md:columns-3 md:gap-5 xl:columns-4">
                {items.map((item) => (
                  <button key={item.id} onClick={() => setSelected(item)} className="group relative mb-3 block w-full overflow-hidden bg-pitch text-left md:mb-5">
                    <Image
                      src={item.src}
                      alt={item.title}
                      width={800}
                      height={Math.round(800 * item.aspectRatio)}
                      className="h-auto w-full transition-transform duration-500 ease-out motion-safe:group-hover:scale-105"
                    />
                    <span className="absolute bottom-3 left-3 hidden bg-vermilion px-3 py-1.5 font-semibold text-pitch opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:block">
                      {item.title}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {selected && <ImageModal image={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
