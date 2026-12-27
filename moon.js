/* Mesiac a Slnko – zjednodušené efemeridy podľa J. Meeus, Astronomical Algorithms, kap. 25 a 47
   (hlavné členy radov; presnosť dĺžky Mesiaca ≈ 0,1–0,3°, časov fáz ≈ ± 15 min). Bez knižníc, offline. */
(function (root) {
  const RAD = Math.PI / 180;
  const n360 = x => ((x % 360) + 360) % 360;
  const sin = d => Math.sin(d * RAD), cos = d => Math.cos(d * RAD);

  function jd(date) { return date.getTime() / 86400000 + 2440587.5; }

  // [D, M, M', F, Σl (1e-6°), Σr (m)]
  const LR = [
    [0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],
    [0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],
    [2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],
    [0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],
    [4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],
    [2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],
    [2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],
    [2,0,-1,2,-2602,0],[2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884]
  ];
  // [D, M, M', F, Σb (1e-6°)]
  const B = [
    [0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],
    [2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],
    [2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463]
  ];

  function moon(date) {
    const T = (jd(date) - 2451545) / 36525;
    const Lp = n360(218.3164477 + 481267.88123421 * T);
    const D = n360(297.8501921 + 445267.1114034 * T);
    const M = n360(357.5291092 + 35999.0502909 * T);
    const Mp = n360(134.9633964 + 477198.8675055 * T);
    const F = n360(93.2720950 + 483202.0175233 * T);
    const E = 1 - 0.002516 * T;
    let sl = 0, sr = 0, sb = 0;
    for (const [d, m, mp, f, l, r] of LR) {
      const a = d * D + m * M + mp * Mp + f * F, e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
      sl += l * e * sin(a); sr += r * e * cos(a);
    }
    for (const [d, m, mp, f, b] of B) {
      const a = d * D + m * M + mp * Mp + f * F, e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
      sb += b * e * sin(a);
    }
    const A1 = n360(119.75 + 131.849 * T), A2 = n360(53.09 + 479264.29 * T), A3 = n360(313.45 + 481266.484 * T);
    sl += 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2);
    sb += -2235 * sin(Lp) + 382 * sin(A3) + 175 * sin(A1 - F) + 175 * sin(A1 + F) + 127 * sin(Lp - Mp) - 115 * sin(Lp + Mp);
    const lon = n360(Lp + sl / 1e6), lat = sb / 1e6, dist = 385000.56 + sr / 1000;
    const eps = 23.4392911 - 0.0130042 * T;
    const dec = Math.asin(sin(lat) * cos(eps) + cos(lat) * sin(eps) * sin(lon)) / RAD;
    // Slnko (kap. 25, nízka presnosť)
    const L0 = n360(280.46646 + 36000.76983 * T);
    const C = (1.914602 - 0.004817 * T) * sin(M) + 0.019993 * sin(2 * M) + 0.000289 * sin(3 * M);
    const sunLon = n360(L0 + C);
    const elong = n360(lon - sunLon);
    return { lon, lat, dist, dec, sunLon, elong, illum: (1 - cos(elong)) / 2, T };
  }

  // Hranice súhvezdí na ekliptike (IAU, ekliptikálna dĺžka J2000) – biodynamický (Thunov) kalendár
  const CONST = [
    [28.69, "Baran", "P"], [53.42, "Býk", "K"], [90.14, "Blíženci", "Kv"], [118.26, "Rak", "L"],
    [138.18, "Lev", "P"], [174.16, "Panna", "K"], [218.03, "Váhy", "Kv"], [241.12, "Škorpión", "L"],
    [247.68, "Škorpión (Hadonos)", "L"], [266.27, "Strelec", "P"], [299.71, "Kozorožec", "K"],
    [327.49, "Vodnár", "Kv"], [351.57, "Ryby", "L"]
  ];
  function constellation(lonDate, T) {
    const l = n360(lonDate - 1.396971 * T); // posun na J2000 (precesia)
    let cur = CONST[CONST.length - 1];      // Ryby (351,57° → 28,69°)
    for (const c of CONST) if (l >= c[0]) cur = c;
    return { name: cur[1], el: cur[2] };
  }

  const ELEMENTS = {
    K: { name: "Koreňový deň", short: "Koreň", key: "K", crops: "mrkva, petržlen, zeler, cvikla, zemiaky, cibuľa, cesnak, reďkovka, paštrnák" },
    L: { name: "Listový deň", short: "List", key: "L", crops: "šalát, špenát, kapusta, kel, kaleráb, mangold, pór, bylinky na list" },
    Kv: { name: "Kvetový deň", short: "Kvet", key: "Kv", crops: "brokolica, karfiol, kvety, liečivé byliny na kvet, výsadba kvetín" },
    P: { name: "Plodový deň", short: "Plod", key: "P", crops: "rajčiny, papriky, uhorky, tekvice, cukety, fazuľa, hrach, kukurica, jahody, ovocie" }
  };

  const PHASES = ["nov", "dorastajúci kosák", "prvá štvrť", "dorastajúci mesiac", "spln", "cúvajúci mesiac", "posledná štvrť", "cúvajúci kosák"];
  function phaseName(elong) { return PHASES[Math.floor(((elong + 22.5) % 360) / 45)]; }

  // Prechod cez danú elongáciu (0 nov, 90 prvá štvrť, 180 spln, 270 posl. štvrť) v intervale [t0,t1]
  function findPhase(t0, t1, target) {
    const f = t => { const e = moon(new Date(t)).elong; return ((e - target + 540) % 360) - 180; };
    let a = t0, b = t1, fa = f(a), fb = f(b);
    if (!(fa < 0 && fb >= 0)) return null;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2, fm = f(m); if (fm < 0) { a = m; fa = fm; } else { b = m; fb = fm; } }
    return new Date((a + b) / 2);
  }

  /* Deň (lokálny čas zariadenia): hodinové vzorky 0–24 h → znamenia, prechody, uzly, fázy */
  function dayInfo(y, mo, d) {
    const start = new Date(y, mo, d, 0, 0, 0).getTime(), H = 3600000;
    const S = [];
    for (let h = 0; h <= 24; h++) { const t = start + h * H, m = moon(new Date(t)); S.push({ t, m, c: constellation(m.lon, m.T) }); }
    const noon = S[12];
    const segs = [];
    let cur = { el: S[0].c.el, name: S[0].c.name, from: start };
    const changes = [];
    for (let i = 1; i < S.length; i++) {
      if (S[i].c.name !== S[i - 1].c.name) {
        // spresnenie na minúty
        let a = S[i - 1].t, b = S[i].t;
        for (let k = 0; k < 12; k++) { const mid = (a + b) / 2; if (constellation(moon(new Date(mid)).lon, moon(new Date(mid)).T).name === S[i - 1].c.name) a = mid; else b = mid; }
        if (i < S.length - 1 || true) changes.push({ t: new Date(b), from: S[i - 1].c, to: S[i].c });
        segs.push({ ...cur, to: b });
        cur = { el: S[i].c.el, name: S[i].c.name, from: b };
      }
    }
    segs.push({ ...cur, to: start + 24 * H });
    // hlavný prvok dňa = najdlhší úsek
    const main = segs.reduce((a, s) => (s.to - s.from > a.to - a.from ? s : a), segs[0]);
    // uzol (prechod ekliptikou)
    let node = null;
    for (let i = 1; i < S.length; i++) if (Math.sign(S[i].m.lat) !== Math.sign(S[i - 1].m.lat)) {
      let a = S[i - 1].t, b = S[i].t, sa = Math.sign(S[i - 1].m.lat);
      for (let k = 0; k < 14; k++) { const mid = (a + b) / 2; if (Math.sign(moon(new Date(mid)).lat) === sa) a = mid; else b = mid; }
      node = { t: new Date((a + b) / 2), asc: sa < 0 };
    }
    // stúpajúci / klesajúci (deklinácia)
    const rising = S[24].m.dec > S[0].m.dec;
    // fázy
    const phases = [];
    for (const [tg, nm] of [[0, "nov"], [90, "prvá štvrť"], [180, "spln"], [270, "posledná štvrť"]]) {
      const p = findPhase(start, start + 24 * H, tg); if (p) phases.push({ t: p, name: nm });
    }
    return { noon: noon.m, elong: noon.m.elong, illum: noon.m.illum, phase: phaseName(noon.m.elong), waxing: noon.m.elong < 180,
             main, segs, changes, node, rising, dec: noon.m.dec, dist: noon.m.dist, phases };
  }

  // perigeá / apogeá v mesiaci (lokálne minimum/maximum vzdialenosti)
  function apsides(y, mo) {
    const out = [], start = new Date(y, mo, 1).getTime() - 2 * 86400000, end = new Date(y, mo + 1, 1).getTime() + 2 * 86400000, step = 6 * 3600000;
    let prev2 = moon(new Date(start - step)).dist, prev = moon(new Date(start)).dist;
    const refine = (tc, sgn) => { let a = tc - step, b = tc + step; for (let k = 0; k < 30; k++) { const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3; const f1 = sgn * moon(new Date(m1)).dist, f2 = sgn * moon(new Date(m2)).dist; if (f1 < f2) b = m2; else a = m1; } const t = (a + b) / 2; return { t: new Date(t), km: moon(new Date(t)).dist }; };
    for (let t = start + step; t <= end; t += step) {
      const d = moon(new Date(t)).dist;
      if (prev < prev2 && prev < d) { const r = refine(t - step, 1); out.push({ t: r.t, type: "perigeum", km: r.km }); }
      if (prev > prev2 && prev > d) { const r = refine(t - step, -1); out.push({ t: r.t, type: "apogeum", km: r.km }); }
      prev2 = prev; prev = d;
    }
    return out.filter(a => a.t.getMonth() === mo && a.t.getFullYear() === y);
  }

  function nextPhases(from, n) {
    const out = []; let t = from.getTime();
    const names = [[0, "nov"], [90, "prvá štvrť"], [180, "spln"], [270, "posledná štvrť"]];
    while (out.length < n) {
      for (const [tg, nm] of names) { const p = findPhase(t, t + 6 * 3600000, tg); if (p) out.push({ t: p, name: nm }); }
      t += 6 * 3600000;
    }
    return out.sort((a, b) => a.t - b.t).slice(0, n);
  }

  root.Luna = { moon, constellation, dayInfo, apsides, nextPhases, phaseName, ELEMENTS, CONST };
})(typeof window !== "undefined" ? window : globalThis);
