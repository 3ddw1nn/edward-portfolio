import type { Metadata } from "next";

// The gallery page is a client component, so its metadata lives here.
export const metadata: Metadata = {
  title: "Gallery — Edward Lee",
  description: "Painting, ink, sculpture and architectural renderings by Edward Lee, hung in a 3D room.",
  alternates: { canonical: "/portfolio/gallery" },
};

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
