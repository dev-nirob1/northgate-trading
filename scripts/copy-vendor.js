// NOTE: assets/fonts/taka.woff2 is a pre-made 1-glyph subset (Taka sign) and is committed, not copied.
// Copies third-party browser assets from node_modules into /assets so the
// deployed site never depends on node_modules.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const nm = (...p) => path.join(root, "node_modules", ...p);
const out = (...p) => path.join(root, "assets", ...p);
const fonts = (pkg, file) => nm(...pkg.split("/"), "files", file);

const files = [
  [nm("preline", "dist", "preline.js"), out("js", "preline.js")],
  [nm("aos", "dist", "aos.js"), out("js", "aos.js")],
  [nm("aos", "dist", "aos.css"), out("css", "aos.css")],
  [nm("swiper", "swiper-bundle.min.js"), out("js", "swiper-bundle.min.js")],
  [nm("swiper", "swiper-bundle.min.css"), out("css", "swiper-bundle.min.css")],
  [fonts("@fontsource-variable/bricolage-grotesque", "bricolage-grotesque-latin-wght-normal.woff2"), out("fonts", "bricolage.woff2")],
  [fonts("@fontsource-variable/hanken-grotesk", "hanken-grotesk-latin-wght-normal.woff2"), out("fonts", "hanken.woff2")],
  [fonts("@fontsource-variable/geist-mono", "geist-mono-latin-wght-normal.woff2"), out("fonts", "geist-mono.woff2")],
];

let missing = false;
for (const [src, dest] of files) {
  if (!fs.existsSync(src)) {
    console.error("Missing:", path.relative(root, src), "- run `npm install` first.");
    missing = true;
    continue;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}
if (missing) process.exit(1);
console.log(`Copied ${files.length} vendor files into assets/`);
