/* Záhradník – aplikácia: denník, lunárny/fenologický kalendár, semená, zásoby, barter. Údaje v zariadení + záloha JSON. */
(function () {
  "use strict";
  const KEY = "zahradnik-v1";
  const $ = s => document.querySelector(s);
  const el = (t, a = {}, ...ch) => {
    const e = document.createElement(t);
    for (const [k, v] of Object.entries(a)) {
      if (v == null) continue;
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
    }
    for (const c of ch) if (c != null && c !== false) e.append(c);
    return e;
  };
  const fmt = n => (Math.round(n * 10) / 10).toLocaleString("sk-SK");
  const pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const skDate = s => (s || "").split("-").reverse().map(x => x.replace(/^0/, "")).join(". ");
  const mdTxt = s => { const [m, d] = s.split("-"); return (+d) + ". " + (+m) + "."; };
  const hm = d => pad(d.getHours()) + ":" + pad(d.getMinutes());
  const DNI = ["nedeľa", "pondelok", "utorok", "streda", "štvrtok", "piatok", "sobota"];
  const MES = ["január", "február", "marec", "apríl", "máj", "jún", "júl", "august", "september", "október", "november", "december"];
  const MES2 = ["januára", "februára", "marca", "apríla", "mája", "júna", "júla", "augusta", "septembra", "októbra", "novembra", "decembra"];
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const EL = Luna.ELEMENTS;
  const TYPES = { vysev: "Výsev", vysadba: "Výsadba", zber: "Zber", hnojenie: "Hnojenie / kompost", ochrana: "Ochrana", zavlaha: "Závlaha", praca: "Práca", poznamka: "Pozorovanie" };

  /* ---------- úložisko ---------- */
  const blank = () => ({ zaznamy: [], semena: SEMENA_PLAN.map(([p, o]) => ({ id: uid(), plodina: p, odroda: o, rok: null, klicivost: null, mnozstvo: "", zdroj: "kúpené", stav: "objednať" })), zasoby: [], barter: [], feno: {}, nast: { rezim: "luna", tPody: null, tDatum: null }, ulozene: null, zaloha: null });
  let D;
  try { D = JSON.parse(localStorage.getItem(KEY)); } catch (e) { D = null; }
  if (!D || !D.nast) D = Object.assign(blank(), D || {});
  let storageOk = true;
  function persist() {
    D.ulozene = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(D)); storageOk = true; } catch (e) { storageOk = false; }
    renderBackupHint();
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  function toast(t) { const e = $("#toast"); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 2400); }

  /* ---------- lunárne výpočty s cache ---------- */
  const cache = new Map();
  function info(d) { const k = iso(d); if (!cache.has(k)) cache.set(k, Luna.dayInfo(d.getFullYear(), d.getMonth(), d.getDate())); return cache.get(k); }
  const apsCache = new Map();
  function aps(y, m) { const k = y + "-" + m; if (!apsCache.has(k)) apsCache.set(k, Luna.apsides(y, m)); return apsCache.get(k); }
  function warn(d) {
    const i = info(d), w = [];
    if (i.node) w.push("uzol Mesiaca " + hm(i.node.t) + " (±6 h nesiať)");
    for (const a of aps(d.getFullYear(), d.getMonth())) if (a.type === "perigeum" && iso(a.t) === iso(d)) w.push("perigeum " + hm(a.t) + " – Mesiac najbližšie");
    for (const p of i.phases) if (p.name === "nov" || p.name === "spln") w.push(p.name + " " + hm(p.t) + " – tradične sa nesieje");
    return w;
  }
  function inWindow(d, od, doo) { const md = iso(d).slice(5); return md >= od && md <= doo; }
  function activeCrops(d) {
    const out = [];
    for (const [n, e, t, wins, z] of PLODINY) for (const [typ, od, doo] of wins) if (inWindow(d, od, doo)) out.push({ n, e, t, typ, od, doo, z });
    return out;
  }
  function nextGoodDay(crop, from) {
    for (let i = 1; i <= 20; i++) {
      const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
      if (!inWindow(d, crop.od, crop.doo)) return null;
      if (info(d).main.el === crop.e && !warn(d).length) return d;
    }
    return null;
  }

  /* ---------- kresba Mesiaca ---------- */
  function moonSVG(elong, size) {
    const r = size / 2 - 1, c = size / 2, k = Math.cos(elong * Math.PI / 180), rx = Math.abs(k) * r;
    const wax = elong < 180, ls = wax ? 1 : 0, ts = wax ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
    const d = `M${c},${c - r} A${r},${r} 0 0 ${ls} ${c},${c + r} A${rx},${r} 0 0 ${ts} ${c},${c - r} Z`;
    const svg = `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${c}" cy="${c}" r="${r}" fill="var(--moon-dark)"/><path d="${d}" fill="var(--moon-lit)"/><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line)" stroke-width="1"/></svg>`;
    return el("span", { class: "moonicon", html: svg });
  }
  const elChip = (key, txt) => el("span", { class: "chip el-" + key, text: txt || EL[key].short });

  /* ---------- navigácia ---------- */
  const TABS = ["dnes", "kalendar", "dennik", "semena", "viac"];
  function show(tab) {
    TABS.forEach(t => { $("#p-" + t).hidden = t !== tab; document.querySelector(`nav.bottom [data-t="${t}"]`).setAttribute("aria-current", t === tab ? "page" : "false"); });
    if (location.hash !== "#" + tab) history.replaceState(null, "", "#" + tab);
    window.scrollTo(0, 0);
    render(tab);
  }
  function render(tab) { ({ dnes: renderDnes, kalendar: renderKal, dennik: renderDennik, semena: renderSemena, viac: renderViac })[tab](); }

  /* ================= DNES ================= */
  function renderDnes() {
    const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), i = info(today);
    const box = $("#p-dnes"); box.replaceChildren();
    box.append(el("div", { class: "dayhead" }, el("div", { class: "dname", text: DNI[now.getDay()] }), el("h1", { text: now.getDate() + ". " + MES2[now.getMonth()] + " " + now.getFullYear() })));
    // Mesiac
    const ws = warn(today);
    const mcard = el("section", { class: "card mooncard" },
      moonSVG(Luna.moon(now).elong, 92),
      el("div", { class: "mtext" },
        el("div", { class: "mphase", text: Luna.phaseName(Luna.moon(now).elong) }),
        el("div", { class: "muted", text: Math.round(Luna.moon(now).illum * 100) + " % osvetlenia · Mesiac v znamení " + i.main.name }),
        el("div", { class: "chips" }, elChip(i.main.el, EL[i.main.el].name), el("span", { class: "chip", text: i.rising ? "▲ stúpajúci" : "▼ klesajúci" }), el("span", { class: "chip", text: i.waxing ? "◐ dorastá" : "◑ cúva" })),
        i.changes.length ? el("div", { class: "muted small", text: "Zmena znamenia: " + i.changes.map(c => hm(c.t) + " → " + c.to.name + " (" + EL[c.to.el].short + ")").join(", ") }) : null,
        ws.length ? el("div", { class: "warnbox", text: "⚠ " + ws.join(" · ") }) : null
      ));
    box.append(mcard);
    // čo robiť podľa Mesiaca
    const tips = [];
    tips.push((i.rising ? "Stúpajúci Mesiac: " : "Klesajúci Mesiac: ") + (i.rising ? "výsev, zber nadzemných plodov a bylín, štepenie." : "výsadba a presádzanie, rez, hnojenie, práca s pôdou, zber koreňovej zeleniny na uskladnenie."));
    tips.push(EL[i.main.el].name + ": " + EL[i.main.el].crops + ".");
    tips.push(i.waxing ? "Dorastajúci Mesiac (ľudová prax): nadzemné plodiny, prihnojenie." : "Cúvajúci Mesiac (ľudová prax): koreňová zelenina, rez, burina, zber na uskladnenie.");
    box.append(el("section", { class: "card" }, el("h2", { text: "Podľa Mesiaca dnes" }), el("ul", { class: "tips" }, ...tips.map(t => el("li", { text: t })))));
    // najbližšie fázy
    const nf = Luna.nextPhases(now, 4);
    box.append(el("section", { class: "card" }, el("h2", { text: "Najbližšie fázy" }), el("div", { class: "phases" }, ...nf.map(p => el("div", { class: "ph" },
      moonSVG({ "nov": 0, "prvá štvrť": 90, "spln": 180, "posledná štvrť": 270 }[p.name], 30), el("div", {}, el("b", { text: p.name }), el("div", { class: "muted small", text: p.t.getDate() + ". " + (p.t.getMonth() + 1) + ". " + hm(p.t) })))))));
    // výsevy dnes
    box.append(cropsCard(today, "Výsevy a výsadby v tomto termíne"));
    // práce mesiaca
    const pr = PRACE[now.getMonth()];
    box.append(el("section", { class: "card" }, el("h2", { text: "Práce – " + pr[0].toLowerCase() }),
      el("dl", { class: "dl" }, el("dt", { text: "Liaheň / skleník" }), el("dd", { text: pr[1] }), el("dt", { text: "Vonku" }), el("dd", { text: pr[2] }), el("dt", { text: "Zber" }), el("dd", { text: pr[3] }), el("dt", { text: "Ostatné" }), el("dd", { text: pr[4] }))));
    // fenológia
    box.append(fenoCard(false));
    box.append(el("button", { class: "btn wide", type: "button", text: "+ Zapísať do denníka", onclick: () => show("dennik") }));
  }

  function cropsCard(d, title) {
    const crops = activeCrops(d), i = info(d), w = warn(d), mode = D.nast.rezim, tp = D.nast.tPody;
    const card = el("section", { class: "card" }, el("h2", { text: title }));
    // prepínač režimu
    const modes = [["luna", "Podľa Mesiaca"], ["teplota", "Podľa teploty pôdy"], ["kalendar", "Len kalendár"]];
    card.append(el("div", { class: "seg", role: "group", "aria-label": "Režim odporúčaní" }, ...modes.map(([k, t]) => el("button", { type: "button", class: mode === k ? "on" : "", text: t, onclick: () => { D.nast.rezim = k; persist(); render(currentTab()); } }))));
    if (mode === "teplota") {
      const inp = el("input", { id: "tpody", type: "number", step: "0.5", inputmode: "decimal", value: tp ?? "", placeholder: "°C" });
      card.append(el("div", { class: "trow" }, el("label", { for: "tpody", text: "Teplota pôdy v hĺbke 10 cm, ráno:" }), inp,
        el("button", { class: "btn small", type: "button", text: "Uložiť", onclick: () => { const v = parseFloat(inp.value); D.nast.tPody = isNaN(v) ? null : v; D.nast.tDatum = iso(new Date()); persist(); render(currentTab()); } })));
      if (D.nast.tDatum) card.append(el("div", { class: "muted small", text: "Naposledy zmerané " + skDate(D.nast.tDatum) + ". Meria sa pôdnym teplomerom ráno o 8:00, 3 dni po sebe." }));
    }
    if (!crops.length) { card.append(el("p", { class: "muted", text: "V tomto termíne sa podľa plánu nič nesieje ani nesadí. Pozrite kalendár na ďalšie týždne." })); return card; }
    const list = el("div", { class: "crops" });
    for (const c of crops) {
      let st = "", cls = "";
      const temp = c.typ === "V" || c.typ === "VS";
      if (mode === "luna") {
        if (w.length) { st = "dnes radšej nie"; cls = "no"; }
        else if (c.e === i.main.el) { st = "✓ ideálny deň"; cls = "ok"; }
        else { const nd = nextGoodDay(c, d); st = nd ? "lepšie " + nd.getDate() + ". " + (nd.getMonth() + 1) + "." : "dá sa (iný prvok)"; cls = nd ? "wait" : "meh"; }
      } else if (mode === "teplota") {
        if (!temp) { st = "liaheň/skleník – áno"; cls = "ok"; }
        else if (tp == null) { st = "zadajte teplotu"; cls = "meh"; }
        else if (tp >= c.t) { st = "✓ pôda " + fmt(tp) + " ≥ " + c.t + " °C"; cls = "ok"; }
        else { st = "chladno – treba " + c.t + " °C"; cls = "no"; }
      } else { st = "v termíne"; cls = "ok"; }
      list.append(el("div", { class: "crop " + cls },
        el("div", { class: "cmain" }, el("b", { text: c.n }), el("div", { class: "muted small", text: TYPY[c.typ] + " · " + mdTxt(c.od) + "–" + mdTxt(c.doo) + " · " + c.z })),
        el("div", { class: "cside" }, elChip(c.e), el("span", { class: "st", text: st }))));
    }
    card.append(list);
    if (mode === "luna") card.append(el("p", { class: "muted small", text: "Termín a teplota pôdy majú vždy prednosť. Mesiac slúži na doladenie dňa v rámci okna." }));
    return card;
  }
  const currentTab = () => (TABS.find(t => !$("#p-" + t).hidden) || "dnes");

  function fenoCard(full) {
    const y = String(new Date().getFullYear()); D.feno[y] = D.feno[y] || {};
    const seen = D.feno[y];
    let last = null; for (const f of FENO) if (seen[f.key]) last = f;
    const card = el("section", { class: "card" }, el("h2", { text: "Fenológia – čo ukazuje príroda" }));
    card.append(el("p", { class: "muted small", text: last ? "Aktuálna fáza: " + last.faza + " (" + skDate(seen[last.key]) + ": " + last.znak.toLowerCase() + ")" : "Zatiaľ nič zaznamenané v roku " + y + ". Keď uvidíte znak, ťuknite naň." }));
    if (last) card.append(el("div", { class: "infobox", text: "Teraz: " + last.co }));
    const items = full ? FENO : FENO.filter((f, idx) => { const li = last ? FENO.indexOf(last) : -1; return idx >= li && idx <= li + 2; });
    card.append(el("div", { class: "fenolist" }, ...items.map(f => el("button", { type: "button", class: "feno" + (seen[f.key] ? " seen" : ""),
      onclick: () => { if (seen[f.key]) delete seen[f.key]; else seen[f.key] = iso(new Date()); persist(); render(currentTab()); } },
      el("span", { class: "fz", text: f.faza }), el("b", { text: f.znak }), el("span", { class: "muted small", text: f.co }),
      el("span", { class: "fs", text: seen[f.key] ? "✓ " + skDate(seen[f.key]) : "videl som" })))));
    return card;
  }

  /* ================= KALENDÁR ================= */
  let calY, calM, selD;
  function renderKal() {
    const now = new Date();
    if (calY == null) { calY = now.getFullYear(); calM = now.getMonth(); selD = new Date(calY, calM, now.getDate()); }
    const box = $("#p-kalendar"); box.replaceChildren();
    box.append(el("div", { class: "calhead" },
      el("button", { class: "btn ghost small", type: "button", "aria-label": "Predchádzajúci mesiac", text: "‹", onclick: () => { calM--; if (calM < 0) { calM = 11; calY--; } selD = new Date(calY, calM, 1); renderKal(); } }),
      el("h1", { text: MES[calM] + " " + calY }),
      el("button", { class: "btn ghost small", type: "button", "aria-label": "Ďalší mesiac", text: "›", onclick: () => { calM++; if (calM > 11) { calM = 0; calY++; } selD = new Date(calY, calM, 1); renderKal(); } })));
    const grid = el("div", { class: "cal", role: "grid" });
    ["Po", "Ut", "St", "Št", "Pi", "So", "Ne"].forEach(d => grid.append(el("div", { class: "dow", text: d })));
    const first = new Date(calY, calM, 1), off = (first.getDay() + 6) % 7, days = new Date(calY, calM + 1, 0).getDate();
    for (let k = 0; k < off; k++) grid.append(el("div", { class: "blank" }));
    const recDays = new Set(D.zaznamy.map(r => r.datum));
    for (let dd = 1; dd <= days; dd++) {
      const d = new Date(calY, calM, dd), i = info(d), w = warn(d), isToday = iso(d) === iso(now), isSel = iso(d) === iso(selD);
      const ev = i.phases.find(p => p.name === "nov" || p.name === "spln");
      grid.append(el("button", { type: "button", class: "day el-" + i.main.el + (isToday ? " today" : "") + (isSel ? " sel" : ""), "aria-label": dd + ". " + EL[i.main.el].name, onclick: () => { selD = d; renderKal(); } },
        el("span", { class: "dn", text: dd }),
        moonSVG(i.elong, 16),
        el("span", { class: "de", text: EL[i.main.el].short }),
        el("span", { class: "dflags", text: (i.rising ? "▲" : "▼") + (w.length ? " ⚠" : "") + (recDays.has(iso(d)) ? " •" : "") }),
        ev ? el("span", { class: "dev", text: ev.name }) : null));
    }
    box.append(el("div", { class: "card calwrap" }, grid,
      el("div", { class: "legend" }, ...["K", "L", "Kv", "P"].map(k => el("span", {}, el("i", { class: "sw el-" + k }), EL[k].short)), el("span", { text: "▲ stúpa · ▼ klesá · ⚠ nevhodné · • záznam" }))));
    // detail dňa
    const i = info(selD), w = warn(selD);
    const det = el("section", { class: "card" }, el("h2", { text: DNI[selD.getDay()] + " " + selD.getDate() + ". " + MES2[selD.getMonth()] }),
      el("div", { class: "mrow" }, moonSVG(i.elong, 46), el("div", {},
        el("div", { text: i.phase + " · " + Math.round(i.illum * 100) + " %" }),
        el("div", { class: "muted small", text: "Deklinácia " + fmt(i.dec) + "° · " + (i.rising ? "stúpajúci" : "klesajúci") + " · vzdialenosť " + Math.round(i.dist).toLocaleString("sk-SK") + " km" }))),
      el("div", { class: "segs" }, ...i.segs.map(s => el("div", { class: "segrow" }, elChip(s.el), el("span", { text: s.name + " " + hm(new Date(s.from)) + "–" + (new Date(s.to).getHours() === 0 && s.to - s.from > 0 ? "24:00" : hm(new Date(s.to))) })))),
      i.phases.length ? el("div", { class: "muted small", text: i.phases.map(p => p.name + " " + hm(p.t)).join(" · ") }) : null,
      w.length ? el("div", { class: "warnbox", text: "⚠ " + w.join(" · ") }) : null,
      el("p", { class: "small", text: EL[i.main.el].name + ": " + EL[i.main.el].crops + "." }));
    const recs = D.zaznamy.filter(r => r.datum === iso(selD));
    if (recs.length) det.append(el("div", { class: "small" }, el("b", { text: "V denníku: " }), document.createTextNode(recs.map(r => (TYPES[r.typ] || r.typ) + " " + r.plodina + " (" + r.zahon + ")").join(", "))));
    box.append(det);
    box.append(cropsCard(selD, "Plán výsevov pre tento deň"));
    // najbližšie dni podľa prvku
    const next = { K: [], L: [], Kv: [], P: [] };
    for (let k = 0; k < 30; k++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k), ii = info(d); if (!warn(d).length && next[ii.main.el].length < 4) next[ii.main.el].push(d); }
    box.append(el("section", { class: "card" }, el("h2", { text: "Najbližšie vhodné dni (30 dní)" }),
      ...["K", "L", "Kv", "P"].map(k => el("div", { class: "nextrow" }, elChip(k, EL[k].name), el("span", { text: next[k].map(d => d.getDate() + ". " + (d.getMonth() + 1) + ".").join(", ") || "—" })))));
  }

  /* ================= DENNÍK ================= */
  function bedOptions() {
    const dl = $("#bedList"); if (dl.childElementCount) return;
    ["A", "B", "C", "D"].forEach(f => ZAHONY[f].forEach((c, i) => dl.append(el("option", { value: f + (i + 1), label: c }))));
    ZAHONY.P.forEach((c, i) => dl.append(el("option", { value: "P" + (i + 1), label: c })));
    ["S1 skleník", "S2 skleník – teplé jadro", "S3 skleník", "Sad", "Drobné ovocie", "Bylinky", "Parenisko", "Tunel", "Liaheň"].forEach(v => dl.append(el("option", { value: v })));
    const cl = $("#cropList"); const s = new Set(PLODINY.map(p => p[0].toLowerCase())); CIELE.forEach(c => s.add(c[0].toLowerCase()));
    [...s].sort((a, b) => a.localeCompare(b, "sk")).forEach(c => cl.append(el("option", { value: c })));
  }
  let flt = { typ: "", q: "", rok: String(new Date().getFullYear()) };
  function delBtn(arr, id, after) {
    const b = el("button", { class: "btn small danger", type: "button", text: "Zmazať" });
    b.onclick = () => { if (b.dataset.arm) { D[arr] = D[arr].filter(x => x.id !== id); persist(); toast("Zmazané"); after(); } else { b.dataset.arm = 1; b.textContent = "Naozaj?"; setTimeout(() => { delete b.dataset.arm; b.textContent = "Zmazať"; }, 3000); } };
    return b;
  }
  function renderDennik() {
    bedOptions();
    const box = $("#p-dennik"); box.replaceChildren();
    const f = el("form", { class: "card form", id: "fZ" },
      el("h2", { text: "Nový záznam" }),
      el("div", { class: "row2" }, field("Dátum", el("input", { id: "z_d", type: "date", value: iso(new Date()), required: "" })), field("Činnosť", sel("z_t", Object.entries(TYPES)))),
      field("Záhon / miesto", el("input", { id: "z_z", list: "bedList", placeholder: "A3, P1, S2…", required: "" })),
      el("div", { class: "row2" }, field("Plodina", el("input", { id: "z_p", list: "cropList", required: "" })), field("Odroda", el("input", { id: "z_o" }))),
      el("div", { class: "row2" }, field("Množstvo", el("input", { id: "z_m", type: "number", step: "0.01", min: "0", inputmode: "decimal" })), field("Jednotka", sel("z_j", [["kg", "kg"], ["ks", "ks"], ["g", "g"], ["bm", "bm"], ["l", "l"]]))),
      field("Poznámka", el("textarea", { id: "z_n", rows: "2", placeholder: "počasie, choroby, čo fungovalo…" })),
      el("div", { class: "muted small", id: "z_luna" }),
      el("button", { class: "btn wide", type: "submit", text: "Uložiť záznam" }));
    f.onsubmit = e => {
      e.preventDefault();
      const d = $("#z_d").value, ii = info(new Date(d + "T12:00:00"));
      D.zaznamy.push({ id: uid(), datum: d, typ: $("#z_t").value, zahon: $("#z_z").value.trim(), plodina: $("#z_p").value.trim(), odroda: $("#z_o").value.trim(), mnozstvo: parseFloat($("#z_m").value) || 0, jednotka: $("#z_j").value, pozn: $("#z_n").value.trim(), luna: ii.main.el + (ii.rising ? "▲" : "▼") });
      persist(); toast("Záznam uložený"); renderDennik();
    };
    box.append(f);
    const upd = () => { const v = $("#z_d").value; if (!v) return; const ii = info(new Date(v + "T12:00:00")); $("#z_luna").textContent = "Mesiac v ten deň: " + EL[ii.main.el].name + " · " + (ii.rising ? "stúpajúci" : "klesajúci") + (warn(new Date(v + "T12:00:00")).length ? " · ⚠ nevhodný deň" : ""); };
    $("#z_d").addEventListener("change", upd); upd();
    // zoznam
    const years = [...new Set(D.zaznamy.map(r => (r.datum || "").slice(0, 4)).concat([String(new Date().getFullYear())]))].sort().reverse();
    const fl = el("div", { class: "filters" },
      sel("f_r", years.map(y => [y, y]), flt.rok), sel("f_t", [["", "Všetky činnosti"], ...Object.entries(TYPES)], flt.typ),
      el("input", { id: "f_q", placeholder: "Hľadať…", value: flt.q, "aria-label": "Hľadať" }));
    const list = el("div", { class: "reclist" });
    const card = el("section", { class: "card" }, el("h2", { text: "Záznamy" }), fl, list);
    box.append(card);
    const draw = () => {
      flt = { rok: $("#f_r").value, typ: $("#f_t").value, q: $("#f_q").value.toLowerCase() };
      const rows = D.zaznamy.filter(r => (r.datum || "").startsWith(flt.rok)).filter(r => !flt.typ || r.typ === flt.typ)
        .filter(r => !flt.q || [r.plodina, r.zahon, r.odroda, r.pozn].join(" ").toLowerCase().includes(flt.q))
        .sort((a, b) => (b.datum || "").localeCompare(a.datum || ""));
      list.replaceChildren(...(rows.length ? rows.map(r => el("div", { class: "rec" },
        el("div", { class: "rtop" }, el("b", { text: skDate(r.datum) }), el("span", { class: "chip " + (r.typ === "zber" ? "ok" : "soil"), text: TYPES[r.typ] || r.typ }), el("span", { class: "zah", text: r.zahon }), r.luna ? el("span", { class: "muted small", text: r.luna }) : null),
        el("div", { text: r.plodina + (r.odroda ? " – " + r.odroda : "") + (r.mnozstvo ? " · " + fmt(r.mnozstvo) + " " + r.jednotka : "") }),
        r.pozn ? el("div", { class: "muted small", text: r.pozn }) : null,
        el("div", { class: "ract" }, delBtn("zaznamy", r.id, draw)))) : [el("div", { class: "empty", text: "Žiadne záznamy. Prvý zapíšte formulárom vyššie – napr. výsadbu cesnaku do B7." })]));
    };
    ["#f_r", "#f_t"].forEach(s => $(s).onchange = draw); $("#f_q").oninput = draw; draw();
  }
  function field(label, input) { const id = input.id || uid(); input.id = id; return el("label", { class: "fld", for: id }, el("span", { text: label }), input); }
  function sel(id, opts, val) { const s = el("select", { id }); for (const [v, t] of opts) s.append(el("option", { value: v, text: t })); if (val != null) s.value = val; return s; }

  /* ================= SEMENÁ ================= */
  const life = p => { p = (p || "").toLowerCase(); for (const k in ZIVOTNOST) if (p.includes(k)) return ZIVOTNOST[k]; return 4; };
  let sEdit = null, sFlt = "";
  function renderSemena() {
    bedOptions();
    const box = $("#p-semena"); box.replaceChildren();
    const s = sEdit ? D.semena.find(x => x.id === sEdit) || {} : {};
    const f = el("form", { class: "card form" }, el("h2", { text: sEdit ? "Upraviť semená" : "Pridať semená" }),
      el("div", { class: "row2" }, field("Plodina", el("input", { id: "s_p", list: "cropList", required: "", value: s.plodina || "" })), field("Odroda", el("input", { id: "s_o", required: "", value: s.odroda || "" }))),
      el("div", { class: "row2" }, field("Rok zberu / balenia", el("input", { id: "s_r", type: "number", min: "2000", max: "2100", inputmode: "numeric", value: s.rok || "" })), field("Klíčivosť %", el("input", { id: "s_k", type: "number", min: "0", max: "100", inputmode: "numeric", value: s.klicivost ?? "" }))),
      el("div", { class: "row2" }, field("Množstvo", el("input", { id: "s_m", placeholder: "2 g, 50 ks", value: s.mnozstvo || "" })), field("Zdroj", sel("s_z", [["kúpené", "kúpené"], ["vlastné", "vlastné"], ["výmena", "výmena"], ["génová banka", "génová banka"]], s.zdroj))),
      field("Stav", sel("s_s", [["máme", "máme"], ["objednať", "objednať"], ["dochádza", "dochádza"]], s.stav)),
      el("div", { class: "row2" }, el("button", { class: "btn", type: "submit", text: "Uložiť" }), el("button", { class: "btn ghost", type: "button", text: "Nové", onclick: () => { sEdit = null; renderSemena(); } })));
    f.onsubmit = e => {
      e.preventDefault();
      const o = { plodina: $("#s_p").value.trim(), odroda: $("#s_o").value.trim(), rok: parseInt($("#s_r").value) || null, klicivost: $("#s_k").value === "" ? null : parseInt($("#s_k").value), mnozstvo: $("#s_m").value.trim(), zdroj: $("#s_z").value, stav: $("#s_s").value };
      if (sEdit) Object.assign(D.semena.find(x => x.id === sEdit), o); else D.semena.push({ id: uid(), ...o });
      sEdit = null; persist(); toast("Uložené"); renderSemena();
    };
    box.append(f);
    const y = new Date().getFullYear();
    const fl = sel("s_f", [["", "Všetky"], ["máme", "máme"], ["objednať", "objednať"], ["dochádza", "dochádza"], ["stare", "po životnosti"]], sFlt);
    const list = el("div", { class: "reclist" });
    box.append(el("section", { class: "card" }, el("h2", { text: "Zásobník semien" }), el("div", { class: "filters" }, fl), list,
      el("p", { class: "muted small", text: "Vek / životnosť: cibuľa a paštrnák 1 rok, mrkva a paprika 3, rajčina 5, uhorka 6. Test klíčivosti v januári: 10 semien na vlhký obrúsok." })));
    const draw = () => {
      sFlt = fl.value;
      const rows = D.semena.filter(x => !sFlt || (sFlt === "stare" ? x.rok && y - x.rok >= life(x.plodina) : x.stav === sFlt)).sort((a, b) => (a.plodina || "").localeCompare(b.plodina || "", "sk"));
      list.replaceChildren(...(rows.length ? rows.map(x => {
        const L = life(x.plodina), age = x.rok ? y - x.rok : null;
        return el("div", { class: "rec" },
          el("div", { class: "rtop" }, el("b", { text: x.plodina }), el("span", { text: "– " + (x.odroda || "") }),
            el("span", { class: "chip " + (x.stav === "máme" ? "ok" : x.stav === "objednať" ? "wait" : "no"), text: x.stav })),
          el("div", { class: "muted small", text: [x.rok ? "rok " + x.rok : null, age != null ? "vek " + age + " / " + L + " r." + (age >= L ? " – OBNOVIŤ" : "") : null, x.klicivost != null ? "klíčivosť " + x.klicivost + " %" : null, x.mnozstvo, x.zdroj].filter(Boolean).join(" · ") }),
          el("div", { class: "ract" }, el("button", { class: "btn small ghost", type: "button", text: "Upraviť", onclick: () => { sEdit = x.id; renderSemena(); window.scrollTo(0, 0); } }), delBtn("semena", x.id, draw)));
      }) : [el("div", { class: "empty", text: "Nič pre tento filter." })]));
    };
    fl.onchange = draw; draw();
  }

  /* ================= VIAC ================= */
  let viac = "zasoby";
  function renderViac() {
    const box = $("#p-viac"); box.replaceChildren();
    const subs = [["zasoby", "Zásoby"], ["zber", "Zber vs. cieľ"], ["barter", "Barter"], ["feno", "Fenológia"], ["zaloha", "Záloha"], ["info", "O kalendári"]];
    box.append(el("div", { class: "subnav" }, ...subs.map(([k, t]) => el("button", { type: "button", class: viac === k ? "on" : "", text: t, onclick: () => { viac = k; renderViac(); } }))));
    ({ zasoby: vZasoby, zber: vZber, barter: vBarter, feno: () => box.append(fenoCard(true)), zaloha: vZaloha, info: vInfo })[viac](box);
  }
  function vZasoby(box) {
    const f = el("form", { class: "card form" }, el("h2", { text: "Pridať zásobu" }),
      field("Položka", el("input", { id: "a_p", required: "", placeholder: "zemiaky Agria, kyslá kapusta…" })),
      el("div", { class: "row2" }, field("Množstvo", el("input", { id: "a_m", type: "number", step: "0.1", min: "0", required: "", inputmode: "decimal" })), field("Jednotka", sel("a_j", [["kg", "kg"], ["ks", "ks"], ["pohár", "pohár"], ["l", "l"], ["vrecko", "vrecko"]]))),
      el("div", { class: "row2" }, field("Miesto", sel("a_l", [["pivnica – komora 1", "pivnica – komora 1"], ["pivnica – komora 2", "pivnica – komora 2"], ["predsieň pivnice", "predsieň pivnice"], ["krecht", "krecht"], ["špajza", "špajza"], ["mraznička", "mraznička"]])), field("Dátum", el("input", { id: "a_d", type: "date", value: iso(new Date()) }))),
      el("button", { class: "btn wide", type: "submit", text: "Pridať" }));
    f.onsubmit = e => { e.preventDefault(); D.zasoby.push({ id: uid(), polozka: $("#a_p").value.trim(), mnozstvo: parseFloat($("#a_m").value) || 0, jednotka: $("#a_j").value, miesto: $("#a_l").value, datum: $("#a_d").value }); persist(); toast("Pridané"); renderViac(); };
    box.append(f);
    const rows = [...D.zasoby].sort((a, b) => (a.miesto || "").localeCompare(b.miesto || "", "sk") || (a.polozka || "").localeCompare(b.polozka || "", "sk"));
    box.append(el("section", { class: "card" }, el("h2", { text: "Stav zásob" }), el("div", { class: "reclist" }, ...(rows.length ? rows.map(a => el("div", { class: "rec" },
      el("div", { class: "rtop" }, el("b", { text: a.polozka }), el("span", { class: "chip soil", text: a.miesto })),
      el("div", { class: "qty" }, el("button", { class: "btn small ghost", type: "button", "aria-label": "Odobrať", text: "−", onclick: () => { a.mnozstvo = Math.max(0, (a.mnozstvo || 0) - 1); persist(); renderViac(); } }),
        el("span", { class: "big", text: fmt(a.mnozstvo) + " " + a.jednotka }),
        el("button", { class: "btn small ghost", type: "button", "aria-label": "Pridať", text: "+", onclick: () => { a.mnozstvo = (a.mnozstvo || 0) + 1; persist(); renderViac(); } }),
        el("span", { class: "muted small", text: "od " + skDate(a.datum) })),
      el("div", { class: "ract" }, delBtn("zasoby", a.id, renderViac)))) : [el("div", { class: "empty", text: "Zásoby sú prázdne. Po zbere zapíšte, čo ide do pivnice, krechtu či mrazničky." })]))));
  }
  function vZber(box) {
    const y = String(new Date().getFullYear()), z = D.zaznamy.filter(r => r.typ === "zber" && r.jednotka === "kg" && (r.datum || "").startsWith(y));
    box.append(el("section", { class: "card" }, el("h2", { text: "Zber " + y + " vs. ročný cieľ" }),
      ...CIELE.map(([n, keys, goal]) => { const kg = z.filter(r => keys.some(k => (r.plodina || "").toLowerCase().includes(k))).reduce((a, r) => a + r.mnozstvo, 0), p = Math.min(100, kg / goal * 100);
        return el("div", { class: "goal" }, el("div", { class: "gtop" }, el("span", { text: n }), el("span", { class: "num", text: fmt(kg) + " / " + goal + " kg" })), el("div", { class: "bar" }, el("i", { style: "width:" + p + "%" }))); }),
      el("p", { class: "muted small", text: "Cieľ: 4 osoby + 25 % na barter (Pestovanie, kap. 3). Počítajú sa záznamy typu Zber v kg." })));
  }
  function vBarter(box) {
    const f = el("form", { class: "card form" }, el("h2", { text: "Nová výmena" }),
      el("div", { class: "row2" }, field("Dátum", el("input", { id: "b_d", type: "date", value: iso(new Date()) })), field("Hodnota €", el("input", { id: "b_h", type: "number", step: "0.5", min: "0", inputmode: "decimal" }))),
      field("Partner", el("input", { id: "b_p", required: "", placeholder: "sused – včelár" })),
      field("Dali sme", el("input", { id: "b_dal", required: "" })), field("Dostali sme", el("input", { id: "b_dos", required: "" })),
      el("button", { class: "btn wide", type: "submit", text: "Zapísať" }));
    f.onsubmit = e => { e.preventDefault(); D.barter.push({ id: uid(), datum: $("#b_d").value, partner: $("#b_p").value.trim(), dal: $("#b_dal").value.trim(), dostal: $("#b_dos").value.trim(), hodnota: parseFloat($("#b_h").value) || 0 }); persist(); toast("Zapísané"); renderViac(); };
    box.append(f);
    const rows = [...D.barter].sort((a, b) => (b.datum || "").localeCompare(a.datum || ""));
    const sum = rows.filter(b => (b.datum || "").startsWith(String(new Date().getFullYear()))).reduce((a, b) => a + (b.hodnota || 0), 0);
    box.append(el("section", { class: "card" }, el("h2", { text: "História – tento rok " + fmt(sum) + " €" }), el("div", { class: "reclist" }, ...(rows.length ? rows.map(b => el("div", { class: "rec" },
      el("div", { class: "rtop" }, el("b", { text: skDate(b.datum) }), el("span", { text: b.partner }), b.hodnota ? el("span", { class: "chip ok", text: fmt(b.hodnota) + " €" }) : null),
      el("div", { class: "small", text: "dali: " + b.dal + " → dostali: " + b.dostal }), el("div", { class: "ract" }, delBtn("barter", b.id, renderViac)))) : [el("div", { class: "empty", text: "Zatiaľ žiadne výmeny." })]))));
  }
  function download(name, text, type) { const a = el("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); }
  function csv(rows) { return "\ufeff" + rows.map(r => r.map(v => { v = v == null ? "" : String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(";")).join("\n"); }
  function vZaloha(box) {
    const fileIn = el("input", { type: "file", accept: ".json,application/json", id: "imp", hidden: "" });
    fileIn.onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => {
        try {
          const j = JSON.parse(t);
          if (j.format === "zahradny-dennik") { ["zaznamy", "semena", "zasoby", "barter"].forEach(k => { if (Array.isArray(j[k])) D[k] = j[k]; }); }
          else if (j.format === "zahradnik") { const keep = D.nast; D = Object.assign(blank(), j.data); D.nast = j.data.nast || keep; }
          else throw new Error("format");
          persist(); toast("Záloha načítaná – " + D.zaznamy.length + " záznamov"); renderViac();
        } catch (err) { toast("Tento súbor nie je záloha Záhradníka ani Záhradného denníka."); }
      }); e.target.value = "";
    };
    box.append(el("section", { class: "card" }, el("h2", { text: "Záloha a prenos" }),
      el("p", { class: "small", text: "Údaje sú uložené len v tomto zariadení (v prehliadači). Raz za mesiac – a pred vymazaním prehliadača alebo výmenou telefónu – uložte zálohu do súboru." }),
      el("div", { class: "muted small", id: "bkinfo" }),
      el("div", { class: "btncol" },
        el("button", { class: "btn wide", type: "button", text: "Uložiť zálohu (.json)", onclick: () => { D.zaloha = new Date().toISOString(); persist(); download("zahradnik-zaloha-" + iso(new Date()) + ".json", JSON.stringify({ format: "zahradnik", verzia: 1, data: D }, null, 1), "application/json"); } }),
        el("label", { class: "btn ghost wide", for: "imp", text: "Načítať zálohu / starý Záhradný denník" }), fileIn,
        el("button", { class: "btn ghost wide", type: "button", text: "Export denníka do CSV (Excel)", onclick: () => download("zahradnik-dennik.csv", csv([["Dátum", "Činnosť", "Záhon", "Plodina", "Odroda", "Množstvo", "Jednotka", "Mesiac", "Poznámka"], ...[...D.zaznamy].sort((a, b) => (a.datum || "").localeCompare(b.datum || "")).map(r => [r.datum, TYPES[r.typ] || r.typ, r.zahon, r.plodina, r.odroda, r.mnozstvo, r.jednotka, r.luna, r.pozn])]), "text/csv") }),
        el("button", { class: "btn ghost wide", type: "button", text: "Export zásob do CSV", onclick: () => download("zahradnik-zasoby.csv", csv([["Položka", "Množstvo", "Jednotka", "Miesto", "Dátum"], ...D.zasoby.map(a => [a.polozka, a.mnozstvo, a.jednotka, a.miesto, a.datum])]), "text/csv") }))));
    renderBackupHint();
  }
  function renderBackupHint() {
    const b = $("#bkinfo"); if (b) b.textContent = (storageOk ? "Uložené v zariadení: " + (D.ulozene ? new Date(D.ulozene).toLocaleString("sk-SK") : "—") : "⚠ Prehliadač neukladá údaje (súkromné okno?) – uložte zálohu.") + " · Posledná záloha: " + (D.zaloha ? new Date(D.zaloha).toLocaleDateString("sk-SK") : "nikdy");
    const banner = $("#bkbanner");
    if (banner) { const days = D.zaloha ? (Date.now() - new Date(D.zaloha)) / 86400000 : 999; banner.hidden = !(D.zaznamy.length >= 5 && days > 30); }
  }
  function vInfo(box) {
    box.append(el("section", { class: "card prose" }, el("h2", { text: "Ako aplikácia počíta" }),
      el("p", { html: "<b>Fázy a poloha Mesiaca</b> sa počítajú priamo v telefóne podľa astronomických vzorcov (J. Meeus). Overené voči efemeridám: časy fáz ± 3 min, poloha ± 0,03°. Funguje bez internetu na roky dopredu." }),
      el("p", { html: "<b>Biodynamický kalendár (M. Thunová):</b> rozhoduje skutočné súhvezdie, v ktorom stojí Mesiac (nie astrologické znamenie). Koreňové dni – Býk, Panna, Kozorožec; listové – Rak, Škorpión, Ryby; kvetové – Blíženci, Váhy, Vodnár; plodové – Baran, Lev, Strelec. <b>Stúpajúci</b> Mesiac (deklinácia rastie) – výsev a zber nadzemných plodov; <b>klesajúci</b> – výsadba, presádzanie, rez, hnojenie. Nevhodné: ±6 h okolo uzla, perigeum, tradične nov a spln." }),
      el("p", { html: "<b>Fenologický kalendár</b> sa riadi tým, čo robí príroda vo vašej záhrade (kvitnutie liesky, forzýtie, jabloní, bazy…). Je presnejší ako dátum, lebo zohľadňuje konkrétny rok a polohu." }),
      el("p", { html: "<b>Teplota pôdy</b> je najspoľahlivejšie kritérium výsevu: hrach a bôb od 4–5 °C, mrkva a cibuľa od 7 °C, zemiaky od 8 °C, kukurica od 10 °C, fazuľa od 12 °C, uhorky a tekvice od 14–15 °C." }),
      el("div", { class: "infobox", html: "<b>Úprimne:</b> vplyv lunárneho kalendára na úrodu vedecké pokusy nepotvrdili. Termín, teplota pôdy, vlaha a počasie majú vždy prednosť. Mesiac berte ako spôsob, ako si v rámci vhodného týždňa vybrať deň – aplikácia ho preto ukazuje ako doplnok, nie ako príkaz." }),
      el("p", { class: "muted small", text: "Termíny plodín: Pestovanie pre sebestačnosť v1.2 (Považie, 220–300 m n. m.). Časy sú v časovom pásme telefónu." })));
  }

  /* ---------- štart ---------- */
  document.querySelectorAll("nav.bottom button").forEach(b => b.onclick = () => show(b.dataset.t));
  $("#bkgo").onclick = () => { viac = "zaloha"; show("viac"); };
  const start = (location.hash || "#dnes").slice(1);
  show(TABS.includes(start) ? start : "dnes");
  renderBackupHint();
  // obnova pri návrate do aplikácie (nový deň)
  let lastDay = iso(new Date());
  document.addEventListener("visibilitychange", () => { if (!document.hidden && iso(new Date()) !== lastDay) { lastDay = iso(new Date()); render(currentTab()); } });
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
