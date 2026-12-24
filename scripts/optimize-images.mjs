// Regenerates web images from originals/. Run: node scripts/optimize-images.mjs
import { createRequire } from "node:module";
import { mkdirSync, readdirSync } from "node:fs";
import { parse } from "node:path";

const require = createRequire(import.meta.url);
// sharp ships with next, so resolve it from there instead of adding a dependency.
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next/package.json")] }));

const jobs = [
  ["originals/art", "public/art", 1600],
  ["originals/arch", "public/arch", 2000],
];

for (const [from, to, size] of jobs) {
  mkdirSync(to, { recursive: true });
  for (const file of readdirSync(from).filter((f) => /\.(jpe?g|png)$/i.test(f))) {
    const out = `${to}/${parse(file).name}.webp`;
    // Step quality down until the file is under 500 KB.
    for (const quality of [82, 72, 60, 48]) {
      const { size: bytes, width, height } = await sharp(`${from}/${file}`)
        .rotate()
        .resize(size, size, { fit: "inside", withoutEnlargement: true })
        .webp({ quality })
        .toFile(out);
      if (bytes < 500_000 || quality === 48) {
        console.log(out, `${width}x${height}`, `${Math.round(bytes / 1024)}KB`, `q${quality}`);
        break;
      }
    }
  }
}
