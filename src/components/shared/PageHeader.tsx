/* Full-bleed title card: a still from the homepage's 3D scenes with the page name on it. */
export function PageHeader({ title, scene, tag, children }: { title: string; scene: string; tag: string; children: React.ReactNode }) {
  return (
    <header className="relative flex h-[78svh] min-h-[30rem] items-end overflow-hidden bg-pitch">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/scenes/${scene}.webp`} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-[72%_40%] md:object-center" />
      <div className="relative w-full px-4 pb-10 md:px-10 md:pb-14">
        <h1 className={`${tag} w-fit -skew-x-6 px-4 pb-2 pt-1 font-display text-[clamp(2.6rem,9.5vw,9rem)] leading-[1.08]`}>{title}</h1>
        <p className="mt-3 w-fit max-w-[36rem] -skew-x-6 bg-pitch px-5 py-4 text-lg leading-relaxed text-bone">{children}</p>
      </div>
    </header>
  );
}
