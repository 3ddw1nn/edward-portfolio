import type { MetadataRoute } from "next";
import { getAllPosts } from "@/lib/blog";

export const runtime = "edge";
export const dynamic = "force-dynamic";

const site = "https://www.edwardleedev.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAllPosts().catch(() => []);
  return [
    ...["", "/portfolio/applications", "/portfolio/illustrations", "/portfolio/architecture", "/blog"].map((path) => ({ url: site + path })),
    ...posts.map((p) => ({ url: `${site}/blog/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
