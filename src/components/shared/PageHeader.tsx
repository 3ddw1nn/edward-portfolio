import { Scene, type SceneName } from "@/components/sections/Scene";

/** Centered headline over a dark 3D clip, same as the homepage opening. */
export function PageHeader({ title, scene, color, children }: { title: string; scene: SceneName; color: string; children: React.ReactNode }) {
  return (
    <header className="relative flex h-[82svh] min-h-[32rem] flex-col items-center justify-center px-6 text-center">
      <Scene name={scene} className="opacity-80 [mask-image:linear-gradient(#000_65%,transparent)]" />
      <h1 className={`headline relative text-[min(11.6vw,14rem)] ${color}`}>{title}</h1>
      <p className="relative mt-8 max-w-[34rem] text-pretty text-lg font-medium leading-relaxed [text-shadow:0_0_14px_#0d0d0d,0_0_5px_#0d0d0d] md:text-xl">{children}</p>
    </header>
  );
}
