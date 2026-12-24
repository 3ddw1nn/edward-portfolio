"use client";

import { useEffect, useRef, useState } from "react";
import { collections, illustrations, roomHash, thumb } from "@/data/gallery";
import { CompareSlider } from "@/components/shared/CompareSlider";
import { ImageModal } from "@/components/shared/ImageModal";
import type { Illustration } from "@/types";
import { Gallery } from "./Gallery";

const pairs = [
  ["Geisha", "Demon Geisha"],
  ["Akira Ink", "Akira"],
].map((pair) => pair.map((title) => illustrations.find((i) => i.title === title)!));

const row = "grid gap-6 border-t border-tan/20 py-10 md:py-14 lg:grid-cols-[14rem_1fr] lg:gap-10";

export default function GalleryPage() {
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

  const walkTo = (title: string) => {
    window.history.replaceState(null, "", roomHash(title)); // the gallery opens at the room in the address
    show(false);
  };

  return (
    <div className="bg-pitch">
      {!list && <h1 className="sr-only">Gallery</h1>}
      <div className="fixed left-1/2 top-6 z-50 flex -translate-x-1/2 rounded-full bg-pitch/90 p-1 font-semibold md:top-12">
        {["Walk", "List"].map((name, i) => (
          <button key={name} aria-pressed={list === !!i} onClick={() => show(!!i)} className="rounded-full px-4 py-1.5 transition-colors aria-pressed:bg-tan aria-pressed:text-pitch">
            {name}
          </button>
        ))}
      </div>

      {!list ? (
        <Gallery played={played} paused={!!selected} onOpen={setSelected} onRoom={(at) => show(true, at)} onFail={() => show(true)} />
      ) : (
        <div className="px-6 pb-20 pt-32 md:px-14 md:pb-28 md:pt-44 lg:pl-36">
          <h1 className="headline text-[min(17vw,9rem)] text-vermilion">Gallery</h1>
          <p className="mt-4 text-lg font-medium">
            {illustrations.length} pieces in {collections.length} rooms
          </p>

          <div className="mt-14 md:mt-20">
            {collections.map(({ title, items }, i) => (
              <section key={title} id={`room-${i}`} aria-labelledby={`room-${i}-title`} className={`${row} scroll-mt-20 lg:scroll-mt-0`}>
                <div className="self-start lg:sticky lg:top-44">
                  <h2 id={`room-${i}-title`} className="font-display text-3xl leading-tight">
                    {title}
                  </h2>
                  <button onClick={() => walkTo(title)} className="mt-2 font-medium text-tan/75 underline underline-offset-4 transition-colors hover:text-vermilion">
                    Walk this room
                  </button>
                </div>
                {/* Every picture in a row ends up the same height: each one grows in proportion to its width */}
                <ul className="group/room flex flex-wrap gap-x-4 gap-y-7 [--h:7.5rem] after:grow-[1000] md:gap-x-5 md:[--h:11rem]">
                  {items.map((item) => (
                    <li key={item.id} className="max-w-full" style={{ flex: `${1 / item.aspectRatio} 1 calc(var(--h) / ${item.aspectRatio})` }}>
                      <button
                        onClick={() => setSelected(item)}
                        className="group block w-full text-left transition-opacity duration-300 md:group-has-[button:hover]/room:opacity-40 md:hover:!opacity-100 md:focus-visible:!opacity-100"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={thumb(item.src)} alt="" loading="lazy" style={{ aspectRatio: 1 / item.aspectRatio }} className="w-full bg-tan/10 object-cover" />
                        <span className="mt-2 block font-semibold leading-snug transition-colors group-hover:text-vermilion">{item.title}</span>
                        <span className="block text-sm leading-snug text-tan/75">{item.year ?? item.client}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            <section aria-labelledby="pairs" className={row}>
              <div>
                <h2 id="pairs" className="font-display text-3xl leading-tight">
                  Before and after
                </h2>
                <p className="mt-2 font-medium text-tan/75">Drag across a picture</p>
              </div>
              <div className="grid max-w-[42rem] grid-cols-2 gap-4 md:gap-5">
                {pairs.map(([before, after]) => (
                  <CompareSlider key={after.id} before={before} after={after} />
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {selected && <ImageModal image={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
