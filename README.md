# Northgate Securities: static brokerage template (app-dashboard style, mega menu)

Stack: Tailwind CSS v4 CLI, Preline, AOS, Swiper. Plain HTML, no framework.

## Commands
- `npm install`  installs deps and copies vendor files (Preline, AOS, Swiper, fonts) into `assets/`
- `npm run dev`  builds pages, watches CSS, serves with live reload (market data loads via fetch)
- `npm run build` builds pages and minified `assets/css/output.css` for production

## Where to edit
- `src/partials/` header, footer, logo, page hero, CTA (edit once, applies everywhere)
- `src/pages/` one file per page; `index.html` and `404.html` build to the root, the rest to `pages/`
- `src/data/content.json` articles, FAQs, team, glossary, downloads, branches
- `data/market.json` market data. Replace with your API: change `MARKET_URL` in `assets/js/main.js`
- `npm run demo-data` regenerates sample data

Edit `src/`, then `npm run pages` (done automatically by `npm run dev`). Do not edit generated `index.html` / `pages/*.html`.

## Design rules
Graphite surfaces with a teal accent, dark only. Mega-menu navbar (CSS only, keyboard accessible), app-window hero, bento tiles. Fonts: Bricolage Grotesque (headings), Hanken Grotesk (body), Geist Mono (numbers), plus a Taka glyph subset. No overlapping badges, sliders use arrows only, every hero carries information.

Images are Pexels hotlinks via `{{px:ID:WIDTH}}`; replace with your own before launch.

## Rules to keep when editing
- Every form field needs a `placeholder` (selects get a disabled "Choose..." first option).
- Every card or list item that has a title should carry an icon: use `{{icon:name}}` (names are in `scripts/build-pages.js`, `ICONS`).
- Images that may fail to load need a fallback (`onerror="this.remove()"` with initials or artwork behind).
- Page hero image: pass `img="PEXELS_ID"` to `{{> page-hero ...}}`.
