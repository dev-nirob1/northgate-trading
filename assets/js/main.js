/* ==========================================================================
   Northgate Securities template — site scripts
   - Market data is loaded from data/market.json (swap for your real API)
   - Charts are hand-built SVG (no chart library)
   - AOS, Swiper, calculators, filters, demo forms
   ========================================================================== */
(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ROOT = document.body.dataset.root || "";
  const MARKET_URL = ROOT + "data/market.json"; // <- replace with your API endpoint

  document.documentElement.classList.remove("no-js");

  /* ---------- helpers ---------- */
  const nf = (n, d = 2) => Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const up = (n) => n >= 0;
  const arrow = (n) => (up(n) ? "▲" : "▼");
  const chipHtml = (pct) => `<span class="${up(pct) ? "chip-up" : "chip-down"}">${arrow(pct)} ${nf(Math.abs(pct))}%</span>`;
  const crore = (n) => nf(n, 1);
  const skel = (w, h = "h-4") => `<span class="skeleton ${h} ${w}"></span>`;

  /* ---------- AOS ---------- */
  const aosOn = !!window.AOS && !reduceMotion;
  if (window.AOS) {
    AOS.init({ duration: 700, easing: "ease-out-cubic", once: true, offset: 48, delay: 0, disable: reduceMotion, anchorPlacement: "top-bottom" });
    // layout shifts (lazy images, fonts, JSON-rendered content) move elements, so recalculate positions
    window.addEventListener("load", () => AOS.refresh());
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => AOS.refresh());
  }
  const aosRefresh = () => { if (window.AOS) requestAnimationFrame(() => AOS.refresh()); };

  /* ---------- header scrolled state ---------- */
  const header = $("#site-header");
  if (header) {
    const onScroll = () => header.setAttribute("data-scrolled", window.scrollY > 24 ? "true" : "false");
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- market open/closed pill (Dhaka time, Sun–Thu 10:00–14:30) ---------- */
  (function marketStatus() {
    const els = $$("[data-market-status]");
    if (!els.length) return;
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const mins = (parseInt(get("hour"), 10) % 24) * 60 + parseInt(get("minute"), 10);
    const open = !["Fri", "Sat"].includes(get("weekday")) && mins >= 600 && mins <= 870;
    els.forEach((el) => {
      el.textContent = open ? "Market open" : "Market closed";
      const dot = el.previousElementSibling;
      if (dot && !open) { dot.classList.remove("bg-bull", "animate-pulse-dot"); dot.classList.add("bg-accent-500"); }
    });
  })();

  /* ====================================================================
     Charts (SVG)
     ==================================================================== */
  function smooth(pts) {
    if (pts.length < 3) return pts.map((p, i) => (i ? "L" : "M") + p[0] + "," + p[1]).join(" ");
    let d = "M" + pts[0][0] + "," + pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  }

  const compact = (v) => (Math.abs(v) >= 1e6 ? nf(v / 1e6, 2) + "M" : Math.abs(v) >= 1e4 ? nf(v / 1e3, 0) + "k" : null);
  let chartUid = 0;
  /** Draw an area chart into `host` from an array of numbers. */
  function drawChart(host, data, opts = {}) {
    const label = opts.label || "Chart";
    const dec = opts.decimals ?? (Math.max(...data) > 1000 ? 0 : 2);
    const n = data.length;
    const W = Math.max(280, host.clientWidth || 800), H = Math.max(150, host.clientHeight || 320), padL = 8, padR = 58, padT = 20, padB = 28;
    const min = Math.min(...data) * 0.995, max = Math.max(...data) * 1.005;
    const x = (i) => padL + (i / (n - 1)) * (W - padL - padR);
    const y = (v) => padT + (1 - (v - min) / (max - min || 1)) * (H - padT - padB);
    const pts = data.map((v, i) => [x(i), y(v)]);
    const line = smooth(pts);
    const upTrend = data[n - 1] >= data[0];
    const color = opts.neutral ? "var(--color-accent-400)" : upTrend ? "var(--color-bull)" : "var(--color-bear)";
    const gid = "area" + ++chartUid;
    let grid = "";
    for (let g = 0; g <= 4; g++) {
      const gy = padT + (g / 4) * (H - padT - padB);
      const val = max - (g / 4) * (max - min);
      grid += `<line x1="${padL}" x2="${W - padR}" y1="${gy}" y2="${gy}" stroke="currentColor" stroke-opacity=".1" stroke-dasharray="3 5"/>` +
        `<text x="${W - padR + 8}" y="${gy + 4}" fill="currentColor" fill-opacity=".55" font-size="11" font-family="Geist Mono, monospace">${(opts.compact && compact(val)) || nf(val, dec)}</text>`;
    }
    const summary = `${label}: from ${nf(data[0], dec)} to ${nf(data[n - 1], dec)} (low ${nf(Math.min(...data), dec)}, high ${nf(Math.max(...data), dec)}).`;
    host.innerHTML =
      `<svg viewBox="0 0 ${W} ${H}" class="h-full w-full" role="img" aria-label="${summary}">` +
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".3"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>` +
      grid +
      `<path d="${line} L${x(n - 1)},${H - padB} L${x(0)},${H - padB} Z" fill="url(#${gid})"/>` +
      `<path d="${line}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<g class="hover" style="display:none"><line y1="${padT}" y2="${H - padB}" stroke="currentColor" stroke-opacity=".35"/><circle r="5" fill="${color}" stroke="#fff" stroke-width="2"/></g>` +
      `<circle cx="${x(n - 1)}" cy="${y(data[n - 1])}" r="4.5" fill="${color}"/></svg>` +
      `<p class="sr-only">${summary}</p>` +
      `<div class="tip pointer-events-none absolute z-10 hidden -translate-x-1/2 rounded-md border border-white/15 bg-graphite-900 px-3 py-1.5 text-xs text-snow-50 shadow-xl num"></div>`;

    host._redraw = () => drawChart(host, data, opts);
    if (window.ResizeObserver && !host._ro) {
      let lastW = W, t;
      host._ro = new ResizeObserver(() => {
        clearTimeout(t);
        t = setTimeout(() => { if (Math.abs(host.clientWidth - lastW) > 8) { lastW = host.clientWidth; host._redraw(); } }, 150);
      });
      host._ro.observe(host);
    }
    const svg = host.firstElementChild, hover = $(".hover", svg), tip = $(".tip", host);
    const hLine = hover.firstElementChild, hDot = hover.lastElementChild;
    svg.addEventListener("mousemove", (e) => {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(n - 1, Math.round(((px - padL) / (W - padL - padR)) * (n - 1))));
      hover.style.display = "";
      hLine.setAttribute("x1", x(i)); hLine.setAttribute("x2", x(i));
      hDot.setAttribute("cx", x(i)); hDot.setAttribute("cy", y(data[i]));
      tip.textContent = (opts.tipLabel ? opts.tipLabel(i) + " · " : "") + nf(data[i], dec);
      tip.style.left = (x(i) / W) * r.width + "px";
      tip.style.top = Math.max(0, (y(data[i]) / H) * r.height - 44) + "px";
      tip.classList.remove("hidden");
    });
    svg.addEventListener("mouseleave", () => { hover.style.display = "none"; tip.classList.add("hidden"); });
  }

  function drawSpark(svg, data) {
    const w = 120, h = 36;
    const min = Math.min(...data), max = Math.max(...data);
    const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / (max - min || 1)) * (h - 6)]);
    const color = data[data.length - 1] >= data[0] ? "var(--color-bull)" : "var(--color-bear)";
    const id = "sp" + ++chartUid;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.innerHTML =
      `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".3"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>` +
      `<path d="${smooth(pts)} L${w},${h} L0,${h} Z" fill="url(#${id})"/>` +
      `<path d="${smooth(pts)}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  }

  /* ====================================================================
     Market data (JSON) — loading, error and "as of" states
     ==================================================================== */
  const SOURCES = "[data-ticker],[data-movers],[data-table],[data-sectors],[data-ipos],[data-chart],[data-index],[data-stock],[data-breadth],[data-turnover],[data-related-stocks],[data-watch]";
  let market = null;

  function skeletons() {
    $$("[data-movers]").forEach((el) => {
      el.innerHTML = Array.from({ length: 5 }, () => `<li class="flex items-center gap-4 border-t border-white/[0.07] py-4 first:border-0">${skel("size-10", "h-10")}<div class="flex-1 space-y-2">${skel("w-24")}${skel("w-36", "h-3")}</div>${skel("w-16")}</li>`).join("");
    });
    $$("[data-table]").forEach((el) => {
      el.innerHTML = Array.from({ length: 5 }, () => `<tr>${Array.from({ length: 8 }, () => `<td>${skel("w-16")}</td>`).join("")}</tr>`).join("");
    });
    $$("[data-watch]").forEach((el) => { el.innerHTML = Array.from({ length: 8 }, () => `<li class="border-b border-white/[0.06] px-4 py-3">${skel("w-full")}</li>`).join(""); });
    $$("[data-ipos]").forEach((el) => {
      el.innerHTML = Array.from({ length: 3 }, () => `<tr>${Array.from({ length: 6 }, () => `<td>${skel("w-20")}</td>`).join("")}</tr>`).join("");
    });
    $$("[data-sectors]").forEach((el) => { el.innerHTML = Array.from({ length: 8 }, () => `<div class="skeleton h-24 w-full"></div>`).join(""); });
    $$("[data-chart]").forEach((el) => { el.innerHTML = `<div class="skeleton size-full"></div>`; });
    $$("[data-index] [data-f=value]").forEach((el) => (el.innerHTML = skel("w-28", "h-7")));
  }

  function showError() {
    $$(SOURCES).forEach((el) => {
      const msg = `<div class="state-error flex flex-wrap items-center justify-between gap-3"><span>Market data is unavailable right now.</span><button type="button" data-retry class="link-arrow !text-xs">Try again</button></div>`;
      if (el.matches("[data-ticker]")) el.innerHTML = '<span class="text-bear">Market data unavailable</span>';
      else if (el.matches("[data-table],[data-ipos]")) el.innerHTML = `<tr><td colspan="9">${msg}</td></tr>`;
      else if (el.matches("[data-movers],[data-watch]")) el.innerHTML = `<li>${msg}</li>`;
      else if (el.matches("[data-chart],[data-sectors]")) el.innerHTML = msg;
    });
    $$("[data-asof-short]").forEach((el) => (el.textContent = "Data unavailable"));
    $$("[data-asof]").forEach((el) => (el.textContent = "Data unavailable"));
    $$("[data-retry]").forEach((b) => b.addEventListener("click", () => { skeletons(); loadMarket(); }));
  }

  function bySymbol(sym) {
    return market.stocks.find((s) => s.symbol === sym) || market.indices.find((s) => s.symbol === sym);
  }

  function renderMarket() {
    const m = market;
    // as-of stamps
    const d = new Date(m.meta.asOf);
    const when = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
    const delay = m.meta.delayMinutes ? `delayed ${m.meta.delayMinutes} min` : "live";
    $$("[data-asof]").forEach((el) => (el.textContent = `As of ${when} BST · ${delay} · ${m.meta.source}`));
    $$("[data-asof-short]").forEach((el) => (el.textContent = `${m.meta.source} · ${delay}`));

    // ticker
    $$("[data-ticker]").forEach((el) => {
      const html = m.ticker.map((sym) => {
        const s = bySymbol(sym); if (!s) return "";
        const val = s.ltp ?? s.value, pct = s.pct;
        return `<span class="inline-flex items-center gap-2"><b class="font-semibold text-snow-100">${sym === "CSEASI" ? "CSE ASI" : sym}</b><span>${nf(val)}</span><span class="${up(pct) ? "text-bull" : "text-bear"}">${arrow(pct)} ${nf(Math.abs(pct))}%</span></span>`;
      }).join("");
      el.innerHTML = html + html;
    });

    // index cards / headline fields
    $$("[data-index]").forEach((el) => {
      const s = m.indices.find((i) => i.symbol === el.dataset.index); if (!s) return;
      $$("[data-f]", el).filter((f) => f.closest("[data-index]") === el).forEach((f) => {
        const k = f.dataset.f;
        if (k === "value") f.textContent = nf(s.value);
        if (k === "change") { f.textContent = (up(s.change) ? "+" : "") + nf(s.change); f.className = up(s.change) ? "text-bull" : "text-bear"; }
        if (k === "pct") f.innerHTML = chipHtml(s.pct);
        if (k === "pct-text") { f.textContent = `${arrow(s.pct)}${nf(Math.abs(s.pct))}%`; f.className = up(s.pct) ? "text-bull" : "text-bear"; }
      });
    });

    // breadth + turnover
    $$("[data-breadth]").forEach((el) => {
      const b = m.breadth, tot = b.advancers + b.decliners + b.unchanged;
      const set = (k, v) => { const f = $(`[data-f=${k}]`, el); if (f) f.textContent = v; };
      set("adv", b.advancers); set("dec", b.decliners); set("unch", b.unchanged);
      const bars = $$("[data-bar]", el);
      if (bars.length === 3) { bars[0].style.width = (b.advancers / tot) * 100 + "%"; bars[1].style.width = (b.unchanged / tot) * 100 + "%"; bars[2].style.width = (b.decliners / tot) * 100 + "%"; }
    });
    $$("[data-turnover]").forEach((el) => {
      const a = $("[data-f=value]", el), v = $("[data-f=volume]", el);
      if (a) a.textContent = `৳ ${crore(m.turnover.valueCr)} Cr`;
      if (v) v.textContent = `${crore(m.turnover.volumeM)} M shares`;
    });

    // movers list (home) and table (markets)
    $$("[data-movers]").forEach((el) => {
      el.innerHTML = m.movers[el.dataset.movers].map((sym, i) => {
        const s = bySymbol(sym);
        const right = el.dataset.movers === "active" ? `<span class="num text-xs text-snow-300/70">Vol ${nf(s.volume, 1)}M</span>` : chipHtml(s.pct);
        return `<li class="flex items-center gap-4 border-t border-white/[0.07] py-4 first:border-0"><div class="grid size-10 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.04] text-[10px] font-bold tracking-wide text-accent-300">${sym.slice(0, 2)}</div><div class="min-w-0 flex-1"><a href="${ROOT}pages/stock-detail.html" class="text-sm font-semibold text-snow-50 hover:text-accent-300">${sym}</a><p class="truncate text-xs text-snow-300/70">${s.name}</p></div><svg data-spark="${sym}" class="hidden h-8 w-20 sm:block" aria-hidden="true"></svg><div class="text-right"><p class="num text-sm text-snow-50">${nf(s.ltp)}</p>${right}</div></li>`;
      }).join("");
    });
    $$("[data-table]").forEach((el) => {
      el.innerHTML = m.movers[el.dataset.table].map((sym) => {
        const s = bySymbol(sym);
        return `<tr><td><a href="${ROOT}pages/stock-detail.html" class="font-semibold text-snow-50 hover:text-accent-300">${sym}</a></td><td class="text-snow-300">${s.name}</td><td><span class="rounded-md border border-white/10 px-2 py-1 text-xs text-snow-200">${s.sector}</span></td><td class="num text-right">${nf(s.ltp)}</td><td class="num text-right ${up(s.change) ? "text-bull" : "text-bear"}">${up(s.change) ? "+" : ""}${nf(s.change)}</td><td class="text-right">${chipHtml(s.pct)}</td><td class="num text-right text-snow-300">${nf(s.volume, 1)}M</td><td><svg data-spark="${sym}" class="ml-auto h-7 w-24" aria-hidden="true"></svg></td></tr>`;
      }).join("");
    });

    // sectors heatmap
    $$("[data-sectors]").forEach((el) => {
      const sec = [...m.sectors].sort((a, b) => b.pct - a.pct);
      el.innerHTML = sec.map((s, i) => {
        const a = Math.min(1, Math.abs(s.pct) / 3);
        const c = up(s.pct) ? "52 224 161" : "255 107 107";
        const span = "min-h-24";
        return `<div class="${span} flex flex-col justify-between rounded-md border p-5" style="background:rgb(${c}/${(0.05 + a * 0.2).toFixed(2)});border-color:rgb(${c}/${(0.15 + a * 0.3).toFixed(2)})"><span class="text-sm font-semibold text-snow-50">${s.name}</span><span class="num text-xl ${up(s.pct) ? "text-bull" : "text-bear"}">${up(s.pct) ? "+" : "−"}${nf(Math.abs(s.pct))}%</span></div>`;
      }).join("");
    });

    // IPOs
    $$("[data-ipos]").forEach((el) => {
      const cls = { "Open soon": "chip-up", Approved: "inline-flex rounded-md bg-accent-500/10 px-2 py-1 text-xs font-semibold text-accent-300" };
      el.innerHTML = m.ipos.map((p) => `<tr><td><a href="${ROOT}pages/ipo-detail.html" class="font-semibold text-snow-50 hover:text-accent-300">${p.company}</a></td>${el.hasAttribute("data-compact") ? "" : `<td class="text-snow-300">${p.sector}</td>`}<td class="num text-right">৳ ${nf(p.price)}</td>${el.hasAttribute("data-compact") ? "" : `<td class="num text-right">৳ ${p.sizeCr} Cr</td>`}<td class="num text-snow-300">${p.window}</td><td><span class="${cls[p.status] || "inline-flex rounded-md bg-white/10 px-2 py-1 text-xs font-semibold text-snow-200"}">${p.status}</span></td></tr>`).join("");
    });

    // single stock page
    $$("[data-stock]").forEach((el) => {
      const s = m.stocks.find((x) => x.symbol === el.dataset.stock); if (!s) return;
      const map = {
        name: s.name, symbol: s.symbol, sector: s.sector, ltp: nf(s.ltp), open: nf(s.open), high: nf(s.high), low: nf(s.low),
        prevClose: nf(s.prevClose), volume: nf(s.volume, 1) + " M", marketCap: "৳ " + nf(s.marketCap / 1e7, 0) + " Cr", pe: nf(s.pe, 1), divYield: nf(s.divYield, 1) + "%",
        change: (up(s.change) ? "+" : "") + nf(s.change),
      };
      $$("[data-f]", el).forEach((f) => {
        const k = f.dataset.f;
        if (k === "chip") f.innerHTML = chipHtml(s.pct);
        else if (k === "range") f.style.left = Math.min(98, Math.max(2, ((s.ltp - s.low) / (s.high - s.low || 1)) * 100)) + "%";
        else if (k in map) f.textContent = map[k];
        if (k === "change") f.className = up(s.change) ? "text-bull" : "text-bear";
      });
    });
    $$("[data-related-stocks]").forEach((el) => {
      el.innerHTML = m.stocks.filter((s) => s.symbol !== (el.dataset.exclude || "")).slice(0, 4).map((s) => `<li class="flex items-center justify-between gap-4 py-3 text-sm"><a href="${ROOT}pages/stock-detail.html" class="font-semibold text-snow-50 hover:text-accent-300">${s.symbol}</a><span class="num text-snow-300">${nf(s.ltp)}</span>${chipHtml(s.pct)}</li>`).join("");
    });

    // watchlist (all stocks)
    $$("[data-watch]").forEach((el) => {
      el.innerHTML = m.stocks.map((s) => `<li class="flex items-center gap-3 border-b border-white/[0.06] px-4 py-2.5"><a href="${ROOT}pages/stock-detail.html" class="num w-24 shrink-0 truncate text-xs font-semibold text-snow-50 hover:text-accent-300">${s.symbol}</a><svg data-spark="${s.symbol}" class="h-6 min-w-0 flex-1" aria-hidden="true"></svg><span class="num w-16 shrink-0 text-right text-xs text-snow-100">${nf(s.ltp)}</span><span class="num w-16 shrink-0 text-right text-xs ${up(s.pct) ? "text-bull" : "text-bear"}">${up(s.pct) ? "+" : "−"}${nf(Math.abs(s.pct))}%</span></li>`).join("");
    });

    // sparklines (after lists exist)
    $$("svg[data-spark]").forEach((svg) => { const d = m.sparks[svg.dataset.spark]; if (d) drawSpark(svg, d); });

    const pv = $("#pv"); if (pv && m.series.PORTFOLIO) pv.textContent = "৳ " + nf(m.series.PORTFOLIO["1M"].slice(-1)[0], 0);

    // charts with range buttons
    $$("[data-chart]").forEach((host) => {
      let sym = host.dataset.chart || host.dataset.symbol;
      if (!m.series[sym]) return;
      const group = host.closest("[data-chart-group]") || document;
      const buttons = $$("[data-range]", group);
      const symBtns = $$("[data-sym]", group);
      const ranges = ["1D", "1W", "1M", "1Y"];
      let current = host.dataset.default && ranges.includes(host.dataset.default) ? host.dataset.default : "1M";
      const paintBoard = () => {
        const s = m.indices.find((i) => i.symbol === sym); if (!s) return;
        $$("[data-board] [data-f]", group).forEach((f) => {
          const k = f.dataset.f;
          if (k === "name") f.textContent = s.name;
          if (k === "value") f.textContent = nf(s.value);
          if (k === "change") { f.textContent = (up(s.change) ? "+" : "") + nf(s.change); f.className = up(s.change) ? "text-bull" : "text-bear"; }
          if (k === "pct") f.innerHTML = chipHtml(s.pct);
        });
      };
      const draw = (key) => {
        current = key;
        const sers = m.series[sym];
        drawChart(host, sers[key], { label: `${sym} chart, ${key}`, neutral: host.hasAttribute("data-neutral"), decimals: sym === "PORTFOLIO" ? 0 : undefined, compact: sym === "PORTFOLIO" });
        buttons.forEach((b) => {
          const on = b.dataset.range === key;
          b.classList.toggle("bg-accent-500", on);
          b.classList.toggle("text-graphite-950", on);
          b.classList.toggle("text-snow-200", !on);
          b.setAttribute("aria-pressed", on);
        });
      };
      buttons.forEach((b) => (b.onclick = () => draw(b.dataset.range)));
      symBtns.forEach((b) => (b.onclick = () => {
        sym = b.dataset.sym;
        symBtns.forEach((x) => { const on = x === b; x.classList.toggle("bg-accent-400", on); x.classList.toggle("text-graphite-950", on); x.classList.toggle("text-snow-200", !on); x.classList.toggle("border-accent-400", on); x.setAttribute("aria-pressed", on); });
        paintBoard(); draw(current);
      }));
      symBtns.forEach((x) => { const on = x.dataset.sym === sym; x.classList.toggle("bg-accent-400", on); x.classList.toggle("text-graphite-950", on); x.classList.toggle("text-snow-200", !on); x.classList.toggle("border-accent-400", on); x.setAttribute("aria-pressed", on); });
      paintBoard();
      draw(current);
    });
  }

  function loadMarket() {
    fetch(MARKET_URL, { cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then((json) => { market = json; renderMarket(); aosRefresh(); })
      .catch((err) => { console.warn("[market] could not load", MARKET_URL, err.message); showError(); });
  }
  if ($(SOURCES)) { skeletons(); loadMarket(); }

  $$("[data-hs-tab]").forEach((t) => t.addEventListener("click", aosRefresh));

  /* ---------- counters ---------- */
  const counters = $$("[data-count]");
  if (counters.length) {
    const run = (el) => {
      const end = parseFloat(el.dataset.count), dec = parseInt(el.dataset.decimals || "0", 10);
      const prefix = el.dataset.prefix || "", suffix = el.dataset.suffix || "";
      if (reduceMotion) { el.textContent = prefix + nf(end, dec) + suffix; return; }
      const t0 = performance.now(), dur = 1600;
      (function tick(t) {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = prefix + nf(end * (1 - Math.pow(1 - p, 3)), dec) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), { threshold: 0.4 });
      counters.forEach((c) => io.observe(c));
    } else counters.forEach(run);
  }

  /* ---------- Swiper (arrows only, no pagination) ---------- */
  if (window.Swiper) {
    if ($(".swiper-research")) {
      new Swiper(".swiper-research", {
        slidesPerView: 1.15, spaceBetween: 20, grabCursor: true,
        navigation: { nextEl: ".research-next", prevEl: ".research-prev" },
        breakpoints: { 640: { slidesPerView: 2.1 }, 1024: { slidesPerView: 3, spaceBetween: 24 } },
      });
    }
    if ($(".swiper-testimonials")) {
      new Swiper(".swiper-testimonials", {
        slidesPerView: 1, spaceBetween: 24, loop: true, grabCursor: true,
        autoplay: reduceMotion ? false : { delay: 7000, disableOnInteraction: false },
        navigation: { nextEl: ".testimonial-next", prevEl: ".testimonial-prev" },
      });
    }
  }

  /* ---------- filter chips (research categories, branch cities) ---------- */
  $$("[data-filter-scope]").forEach((scope) => {
    const chips = $$("[data-filter]", scope);
    const items = $$("[data-category],[data-city]", scope);
    chips.forEach((chip) => chip.addEventListener("click", () => {
      const f = chip.dataset.filter;
      chips.forEach((c) => {
        const on = c === chip;
        c.classList.toggle("bg-accent-500", on); c.classList.toggle("border-accent-500", on); c.classList.toggle("text-graphite-950", on);
        c.setAttribute("aria-pressed", on);
      });
      items.forEach((it) => it.classList.toggle("hidden", !(f === "all" || (it.dataset.category || it.dataset.city) === f)));
      if (window.AOS) AOS.refresh();
    }));
  });

  /* ====================================================================
     Calculators
     ==================================================================== */
  const taka = (n, d = 2) => "৳ " + nf(n, d);
  const paintRange = (el) => el.style.setProperty("--fill", ((el.value - el.min) / (el.max - el.min)) * 100 + "%");

  $$("[data-calc]").forEach((calc) => {
    const type = calc.dataset.calc;
    const val = (n) => parseFloat($(`[name=${n}]`, calc).value) || 0;
    const out = (k, text) => { const e = $(`[data-out=${k}]`, calc); if (e) e.textContent = text; };
    const show = (k, text) => { const e = $(`[data-show=${k}]`, calc); if (e) e.textContent = text; };

    const calcs = {
      brokerage() {
        const rates = { retail: 0.4, premier: 0.3, institutional: 0.2 };
        const p = val("price"), q = val("qty"), rate = rates[$("[name=tier]", calc).value] / 100;
        const value = p * q, fee = value * rate;
        out("value", taka(value)); out("fee", taka(fee)); out("total", taka(value + fee));
        out("be", taka((p * (1 + rate)) / (1 - rate))); out("rate", (rate * 100).toFixed(2) + "%");
        show("price", nf(p, 0)); show("qty", nf(q, 0));
      },
      sip() {
        const m = val("monthly"), yrs = val("years"), r = val("return") / 100;
        const i = r / 12, n = yrs * 12;
        const fv = (months) => (i === 0 ? m * months : m * ((Math.pow(1 + i, months) - 1) / i) * (1 + i));
        const total = fv(n), invested = m * n;
        out("invested", taka(invested, 0)); out("gain", taka(total - invested, 0)); out("fv", taka(total, 0));
        show("monthly", nf(m, 0)); show("years", yrs); show("return", r * 100);
        const host = $("[data-sip-chart]", calc);
        if (host) drawChart(host, Array.from({ length: yrs + 1 }, (_, y) => fv(y * 12)), { label: "Projected value by year", neutral: true, decimals: 0, compact: true, tipLabel: (i2) => "Year " + i2 });
      },
      margin() {
        const eq = val("equity"), ratio = parseFloat($("[name=ratio]", calc).value), rate = val("rate") / 100;
        const loan = eq * ratio, power = eq + loan;
        const callLevel = loan / 0.75; // margin call when equity falls to 25% of portfolio value
        const drop = loan > 0 ? (1 - callLevel / power) * 100 : 100;
        out("power", taka(power, 0)); out("loan", taka(loan, 0)); out("drop", nf(Math.max(0, drop), 1) + "%"); out("interest", taka((loan * rate) / 12, 0));
        show("equity", nf(eq, 0)); show("rate", nf(rate * 100, 1));
      },
    };
    const update = () => { calcs[type](); $$("input[type=range]", calc).forEach(paintRange); };
    $$("input, select", calc).forEach((el) => el.addEventListener("input", update));
    update();
  });

  /* ---------- demo forms ---------- */
  $$("form[data-demo-form]").forEach((form) =>
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const ok = $("[data-form-ok]", form.parentElement) || $("[data-form-ok]");
      if (ok) { ok.classList.remove("hidden"); ok.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
      form.reset();
    })
  );
})();
