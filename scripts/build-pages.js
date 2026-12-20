#!/usr/bin/env node
/**
 * Tiny static page builder (no dependencies).
 *
 *   src/pages/*.html     page bodies with a small front-matter block
 *   src/partials/*.html  shared pieces (head, header, footer, page-hero, cta ...)
 *   src/data/content.json  articles, FAQs, team, glossary, branches, downloads
 *
 * Output: index.html and 404.html in the project root, everything else in /pages.
 *
 * Syntax inside pages/partials:
 *   {{root}}                  "" for root pages, "../" for /pages/*
 *   {{> partial key="value"}} include a partial, {{key}} inside it is replaced
 *   {{px:ID:WIDTH}}           Pexels image URL (replace with your own images later)
 *   {{articles:grid}} {{faq:home}} {{team}} {{glossary}} {{downloads}} {{branches}} {{guides}}
 *
 * Usage: node scripts/build-pages.js [--watch]
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");
const content = () => JSON.parse(fs.readFileSync(path.join(SRC, "data", "content.json"), "utf8"));

const NAV = [
  ["index", "Home", "index.html"],
  ["about", "About", "pages/about.html"],
  ["services", "Services", "pages/services.html"],
  ["markets", "Markets", "pages/markets.html"],
  ["research", "Research", "pages/research.html"],
  ["academy", "Academy", "pages/academy.html"],
  ["contact", "Contact", "pages/contact.html"],
];

const px = (id, w = 1200) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;
const ARROW = '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const CHECK = '<svg class="mt-0.5 size-4 shrink-0 text-accent-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 5 5L20 7"/></svg>';


// ------------------------------------------------------------ icons: {{icon:name}} or {{icon:name:size-6}}
const ICONS = {
  chart: '<path d="M4 19V5M4 19h16M8 15l4-4 3 3 5-6"/>',
  trend: '<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  shield: '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>',
  building: '<path d="M4 21V5l8-2v18M12 9h8v12M7 9h2M7 13h2M7 17h2M15 13h2M15 17h2"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2"/><circle cx="17" cy="17" r="2"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4-4"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  bank: '<path d="m3 10 9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18"/>',
  headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M4 14h3v5H4zM20 14h-3v5h3zM17 19c0 1.5-2 2-5 2"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  flag: '<path d="M5 21V4M5 4h13l-2 4 2 4H5"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  layers: '<path d="m12 3-9 5 9 5 9-5z"/><path d="m3 13 9 5 9-5"/>',
  phoneapp: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  cap: '<path d="m3 9 9-5 9 5-9 5z"/><path d="M7 11.5V16c2.5 2 7.5 2 10 0v-4.5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>',
  coins: '<circle cx="9" cy="9" r="6"/><path d="M15 9.5A6 6 0 1 1 9.5 15"/>',
  scale: '<path d="M12 3v18M5 21h14M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>',
  quote: '<path d="M10 8H6a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h3v1a3 3 0 0 1-3 3"/><path d="M19 8h-4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h3v1a3 3 0 0 1-3 3"/>',
  send: '<path d="M21 3 3 10l7 3 3 7z"/><path d="m10 13 4-4"/>',
};
const icon = (name, cls = "size-5") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.chart}</svg>`;

// ------------------------------------------------------------ macros
function articleCard(a, mode, delay = 0) {
  const open = mode === "slider"
    ? '<div class="swiper-slide !h-auto">'
    : `<div data-category="${a.cat}" data-aos="fade-up" data-aos-delay="${delay}">`;
  return `${open}
<a href="{{root}}pages/research-article.html" class="group card card-hover flex h-full flex-col overflow-hidden">
  <div class="aspect-[16/10] overflow-hidden border-b border-white/10 bg-graphite-800"><img src="${px(a.img, 800)}" alt="" width="800" height="500" loading="lazy" onerror="this.remove()" class="size-full object-cover opacity-90 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100" /></div>
  <div class="flex flex-1 flex-col p-6">
    <div class="flex items-center justify-between gap-3"><span class="tag">${a.label}</span><span class="num text-[11px] text-snow-300/70">${a.date}</span></div>
    <h3 class="mt-4 text-lg leading-snug transition group-hover:text-accent-300">${a.title}</h3>
    <p class="mt-3 flex-1 text-sm leading-relaxed text-snow-300/85">${a.excerpt}</p>
    <div class="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs text-snow-300/70"><span>${a.read} read</span><span class="link-arrow !text-xs">Read ${ARROW}</span></div>
  </div>
</a>
</div>`;
}

const GUIDE_ICONS = { Beginner: "book", Intermediate: "chart", Advanced: "target" };
const MACROS = {
  articles(arg, c) {
    const list = c.articles;
    if (arg === "slider") return list.slice(0, 6).map((a) => articleCard(a, "slider")).join("\n");
    if (arg === "related") return list.slice(1, 4).map((a, i) => articleCard(a, "grid", i * 100)).join("\n");
    return list.map((a, i) => articleCard(a, "grid", (i % 3) * 100)).join("\n");
  },
  faq(key, c) {
    const items = c.faqs[key];
    const rows = items.map(([q, a], i) => {
      const id = `${key}-${i}`;
      return `<div class="hs-accordion${i === 0 ? " active" : ""}" id="faq-${id}">
  <button type="button" class="hs-accordion-toggle flex w-full items-center justify-between gap-6 py-5 text-left font-display text-lg text-snow-50 transition hover:text-accent-300 sm:text-xl" aria-expanded="${i === 0}" aria-controls="faq-c-${id}">
    ${q}
    <span class="grid size-8 shrink-0 place-items-center rounded-md border border-white/15">
      <svg class="size-4 hs-accordion-active:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
      <svg class="hidden size-4 hs-accordion-active:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>
    </span>
  </button>
  <div id="faq-c-${id}" class="hs-accordion-content ${i === 0 ? "" : "hidden "}w-full overflow-hidden transition-[height] duration-300" role="region" aria-labelledby="faq-${id}">
    <p class="max-w-3xl pb-6 text-base leading-relaxed text-snow-300/85">${a}</p>
  </div>
</div>`;
    });
    return `<div class="hs-accordion-group divide-y divide-white/10 border-y border-white/10">\n${rows.join("\n")}\n</div>`;
  },
  team(_, c) {
    const initials = (n) => n.split(" ").map((w) => w[0]).slice(0, 2).join("");
    return c.team.map((m, i) => `<article data-aos="fade-up" data-aos-delay="${i * 100}">
  <div class="relative aspect-[4/5] overflow-hidden rounded-lg border border-white/10 bg-graphite-800">
    <span class="absolute inset-0 grid place-items-center bg-gradient-to-br from-graphite-700 to-graphite-900 font-display text-5xl font-semibold text-accent-300" aria-hidden="true">${initials(m.name)}</span>
    <img src="${px(m.img, 700)}" alt="${m.name}" width="700" height="875" loading="lazy" onerror="this.remove()" class="absolute inset-0 size-full object-cover" />
  </div>
  <h3 class="mt-5 text-lg">${m.name}</h3>
  <p class="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-accent-300">${m.role}</p>
  <p class="mt-3 text-sm leading-relaxed text-snow-300/80">${m.bio}</p>
</article>`).join("\n");
  },
  guides(_, c) {
    return c.guides.map((g, i) => `<a href="{{root}}pages/research-article.html" class="group card card-hover flex flex-col p-7" data-aos="fade-up" data-aos-delay="${(i % 3) * 100}">
  <div class="flex items-center justify-between"><span class="icon-box !size-10">${icon(GUIDE_ICONS[g.level] || "book")}</span><span class="num text-[11px] text-snow-300/70">${g.level} · ${g.time}</span></div>
  <h3 class="mt-5 text-lg transition group-hover:text-accent-300">${g.title}</h3>
  <p class="mt-3 flex-1 text-sm leading-relaxed text-snow-300/85">${g.text}</p>
  <span class="link-arrow mt-6 !text-xs">Start learning ${ARROW}</span>
</a>`).join("\n");
  },
  glossary(_, c) {
    const rows = c.glossary.map(([t, d], i) => `<div class="hs-accordion" id="gl-${i}">
  <button type="button" class="hs-accordion-toggle flex w-full items-center justify-between gap-6 py-5 text-left font-display text-lg text-snow-50 transition hover:text-accent-300" aria-expanded="false" aria-controls="gl-c-${i}">
    ${t}
    <span class="grid size-8 shrink-0 place-items-center rounded-md border border-white/15"><svg class="size-4 hs-accordion-active:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg><svg class="hidden size-4 hs-accordion-active:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg></span>
  </button>
  <div id="gl-c-${i}" class="hs-accordion-content hidden w-full overflow-hidden transition-[height] duration-300" role="region" aria-labelledby="gl-${i}"><p class="max-w-3xl pb-6 text-base leading-relaxed text-snow-300/85">${d}</p></div>
</div>`);
    return `<div class="hs-accordion-group divide-y divide-white/10 border-y border-white/10">\n${rows.join("\n")}\n</div>`;
  },
  downloads(_, c) {
    return c.downloads.map((g, gi) => `<div data-aos="fade-up" data-aos-delay="${gi * 80}">
  <h3 class="text-xs font-semibold uppercase tracking-[0.2em] text-accent-400">${g.group}</h3>
  <ul class="card mt-4 divide-y divide-white/10">
${g.items.map(([name, type, size]) => `    <li class="flex items-center justify-between gap-4 p-5"><div class="flex min-w-0 items-center gap-4"><span class="icon-box !size-10 shrink-0"><svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg></span><div class="min-w-0"><p class="truncate text-sm font-semibold text-snow-50">${name}</p><p class="num text-xs text-snow-300/70">${type} · ${size}</p></div></div><a href="#" class="link-arrow !text-xs shrink-0">Download</a></li>`).join("\n")}
  </ul>
</div>`).join("\n");
  },
  branches(_, c) {
    return c.branches.map((b, i) => `<article class="card flex flex-col p-7" data-city="${b.city}" data-aos="fade-up" data-aos-delay="${(i % 3) * 80}">
  <div class="flex items-center justify-between"><span class="flex items-center gap-2"><span class="icon-box !size-9">${icon("pin", "size-4")}</span><span class="tag">${b.city}</span></span>${b.hq ? '<span class="rounded-md border border-accent-400/40 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-accent-300">Head office</span>' : ""}</div>
  <h3 class="mt-4 text-lg">${b.name}</h3>
  <p class="mt-2 text-sm leading-relaxed text-snow-300/85">${b.address}</p>
  <dl class="mt-5 space-y-2 border-t border-white/10 pt-5 text-sm"><div class="flex justify-between gap-4"><dt class="text-snow-300">Dealer desk</dt><dd class="num text-snow-50"><a href="tel:${b.tel.replace(/\s/g, "")}" class="hover:text-accent-300">${b.tel}</a></dd></div><div class="flex justify-between gap-4"><dt class="text-snow-300">Hours</dt><dd class="text-snow-50">${b.hours}</dd></div></dl>
</article>`).join("\n");
  },
};

// ------------------------------------------------------------ template engine
function parseFront(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return [{}, src];
  const meta = {};
  m[1].split("\n").forEach((l) => {
    const i = l.indexOf(":");
    if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim();
  });
  return [meta, src.slice(m[0].length)];
}
const partial = (name) => fs.readFileSync(path.join(SRC, "partials", `${name}.html`), "utf8");

function navHtml(active, mobile) {
  return NAV.map(([key, label, href]) => {
    const cur = key === active ? ' aria-current="page"' : "";
    return mobile
      ? `<a href="{{root}}${href}" class="nav-link block border-b border-white/10 py-4 font-display text-xl text-snow-50"${cur}>${label}</a>`
      : `<a href="{{root}}${href}" class="nav-link relative text-sm font-medium text-snow-100/80 transition hover:text-accent-300"${cur}>${label}</a>`;
  }).join("");
}

function render(html, ctx, c, depth = 0) {
  if (depth > 6) throw new Error("Partial nesting too deep");
  // partial includes with optional key="value" params
  html = html.replace(/\{\{>\s*([\w-]+)((?:\s+[\w-]+="[^"]*")*)\s*\}\}/g, (_, name, params) => {
    const vars = {};
    params.replace(/([\w-]+)="([^"]*)"/g, (__, k, v) => (vars[k] = v));
    let p = partial(name);
    p = p.replace(/\{\{([\w-]+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
    return render(p, ctx, c, depth + 1);
  });
  // macros
  html = html.replace(/\{\{(articles|faq):([\w-]+)\}\}/g, (_, n, a) => MACROS[n](a, c));
  html = html.replace(/\{\{(team|guides|glossary|downloads|branches)\}\}/g, (_, n) => MACROS[n](null, c));
  // simple tokens
  html = html.replace(/\{\{icon:([\w-]+)(?::([^}]+))?\}\}/g, (_, n, c) => icon(n, c || "size-5"));
  html = html.replace(/\{\{px:(\d+):(\d+)\}\}/g, (_, id, w) => px(id, w));
  html = html.replace(/\{\{nav-mobile\}\}/g, navHtml(ctx.nav, true)).replace(/\{\{nav\}\}/g, navHtml(ctx.nav, false));
  html = html.replace(/\{\{title\}\}/g, ctx.title || "").replace(/\{\{description\}\}/g, ctx.description || "");
  html = html.replace(/\{\{year\}\}/g, new Date().getFullYear());
  return html;
}

function build() {
  const c = content();
  const dir = path.join(SRC, "pages");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".html"));
  for (const f of files) {
    const name = f.replace(/\.html$/, "");
    const [meta, body] = parseFront(fs.readFileSync(path.join(dir, f), "utf8"));
    const atRoot = name === "index" || name === "404";
    const ctx = { nav: meta.nav || name, title: meta.title || name, description: meta.description || "" };
    let page = render(`{{> head}}\n{{> header}}\n${body}\n{{> footer}}`, ctx, c);
    page = page.replace(/\{\{root\}\}/g, atRoot ? "" : "../");
    page = page.replace(/\{\{depth\}\}/g, atRoot ? "" : "../");
    const left = page.match(/\{\{[^}]+\}\}/g);
    if (left) console.warn(`  ! unresolved in ${f}:`, [...new Set(left)].join(", "));
    const out = atRoot ? path.join(ROOT, `${name}.html`) : path.join(ROOT, "pages", `${name}.html`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, page);
  }
  console.log(`Built ${files.length} pages`);
}

build();
if (process.argv.includes("--watch")) {
  let t;
  fs.watch(SRC, { recursive: true }, () => {
    clearTimeout(t);
    t = setTimeout(() => {
      try { build(); } catch (e) { console.error(e.message); }
    }, 120);
  });
  console.log("Watching src/ for changes...");
}
