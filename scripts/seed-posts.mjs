// Publish content/blog/*.md to the posts table. Existing slugs are never changed.
// Dry run: node --env-file=.env.local scripts/seed-posts.mjs
// Publish: node --env-file=.env.local scripts/seed-posts.mjs --publish
import { readdir, readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

const dir = new URL("../content/blog/", import.meta.url);
const publish = process.argv.includes("--publish");
const files = (await readdir(dir)).filter((f) => f.endsWith(".md"));

// Parse everything before writing, so one bad file publishes nothing.
const posts = await Promise.all(
  files.map(async (file) => {
    const match = /^---\n([\s\S]*?)\n---\n([\s\S]+)$/.exec(await readFile(new URL(file, dir), "utf8"));
    if (!match) throw new Error(`${file}: missing frontmatter`);
    // ponytail: one "key: value" per line, not full YAML.
    const meta = Object.fromEntries(match[1].split("\n").map((l) => [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1).trim()]));
    for (const key of ["title", "excerpt", "tags"]) if (!meta[key]) throw new Error(`${file}: missing ${key}`);
    const content = match[2].trim();
    return {
      ...meta,
      slug: file.slice(0, -3),
      tags: meta.tags.split(",").map((t) => t.trim()),
      content,
      readTime: `${Math.max(1, Math.round(content.split(/\s+/).length / 200))} min read`,
    };
  }),
);

const sql = neon(process.env.DATABASE_URL);
const date = new Date().toLocaleDateString("en-CA"); // local YYYY-MM-DD
const existing = new Set((await sql`SELECT slug FROM posts`).map((r) => r.slug));

for (const p of posts) {
  if (existing.has(p.slug)) {
    console.log(`exists     ${p.slug}`);
    continue;
  }
  if (publish) {
    await sql`
      INSERT INTO posts (slug, title, excerpt, content, tags, date, read_time)
      VALUES (${p.slug}, ${p.title}, ${p.excerpt}, ${p.content}, ${p.tags}, ${date}, ${p.readTime})
      ON CONFLICT (slug) DO NOTHING
    `;
  }
  console.log(`${publish ? "published " : "would add "} ${p.slug} (${p.readTime}, title ${p.title.length}, excerpt ${p.excerpt.length})`);
}
