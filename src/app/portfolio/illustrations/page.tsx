"use client";

import { useState } from "react";
import Image from "next/image";
import { illustrations } from "@/data/illustrations";
import { CompareSlider } from "@/components/shared/CompareSlider";
import { ImageModal } from "@/components/shared/ImageModal";
import { PageHeader } from "@/components/shared/PageHeader";
import type { Illustration } from "@/types";

const pairs = [
  ["Geisha", "Demon Geisha"],
  ["Akira Ink", "Akira"],
].map((pair) => pair.map((title) => illustrations.find((i) => i.title === title)!));
const wall = illustrations.filter((i) => !pairs.flat().includes(i));

export default function IllustrationsPage() {
  const [selected, setSelected] = useState<Illustration | null>(null);

  return (
    <div className="bg-bone text-pitch">
      <PageHeader title="Illustration" scene="dragon" tag="bg-pitch text-bone">
        {illustrations.length} pieces spanning digital painting, concept art, vector design, and sculpture, 2019 to 2022.
      </PageHeader>

      <div className="mx-auto max-w-[110rem] px-4 py-20 md:px-10 md:py-28">
        <h2 className="font-display text-3xl md:text-5xl">Drag to transform</h2>
        <div className="mt-8 grid gap-10 md:mt-12 md:grid-cols-2 md:gap-12">
          {pairs.map(([before, after]) => (
            <CompareSlider key={after.id} before={before} after={after} />
          ))}
        </div>

        <h2 className="mt-24 font-display text-3xl md:mt-36 md:text-5xl">The wall</h2>
        <div className="mt-8 columns-2 gap-3 md:mt-12 md:columns-3 md:gap-5 xl:columns-4">
          {wall.map((item) => (
            <button key={item.id} onClick={() => setSelected(item)} className="group relative mb-3 block w-full overflow-hidden border-4 border-pitch bg-pitch text-left md:mb-5">
              <Image
                src={item.src}
                alt={item.title}
                width={800}
                height={Math.round(800 * item.aspectRatio)}
                className="h-auto w-full transition-transform duration-500 ease-out motion-safe:group-hover:scale-105"
              />
              <span className="absolute bottom-3 left-3 hidden -skew-x-6 bg-pitch px-3 py-1.5 font-semibold text-bone opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:block">
                {item.title}
              </span>
            </button>
          ))}
        </div>
      </div>

      {selected && <ImageModal image={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
