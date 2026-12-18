/* Suivi tank FUEL — calculs et interface */
(function () {
  "use strict";
  // ===== Paramètres fixes du tank FUEL (à modifier ici) =====
  // H : hauteur fond→toit, D : diamètre, Rr : radar au-dessus du toit,
  // Rb : zone morte basse (0 %), Rh : réserve haute (100 %), LL / HH : alarmes en %
  const T = { H: 8, D: 7, Rr: 1, Rb: 1.1, Rh: 0.44, LL: 5, HH: 95 };
  const RHO_DEF = 0.95;
  const LOC = { fr: "fr-FR", es: "es-ES", en: "en-GB", ar: "fr-FR" };
  const LS = "tankfuel.v3";
  const $ = (i) => document.getElementById(i);
  let lang = "fr",
    rho = RHO_DEF,
    P = 70;
  try {
    const s = JSON.parse(localStorage.getItem(LS) || "null");
    if (s) {
      if (I18N[s.lang]) lang = s.lang;
      if (s.rho >= 0.6 && s.rho <= 1.2) rho = s.rho;
    }
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(LS, JSON.stringify({ lang, rho }));
    } catch (e) {}
  };
  const tr = (k) => I18N[lang][k] ?? I18N.fr[k];
  const nfc = {};
  const f = (x, d = 2) => {
    if (!Number.isFinite(x)) return "–";
    const key = lang + d;
    return (nfc[key] ??= new Intl.NumberFormat(LOC[lang], {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
      useGrouping: true,
    })).format(x);
  };
  const iso = (s) => "\u2066" + s + "\u2069";
  const geo = () => {
    const S = (Math.PI * T.D * T.D) / 4,
      Hu = T.H - T.Rh - T.Rb,
      A = T.Rr + T.Rh,
      B = T.Rr + T.H - T.Rb;
    return { S, Hu, A, B, Vb: S * T.Rb, V100: S * (Hu + T.Rb) };
  };
  const calc = (P) => {
    const g = geo(),
      Vu = (g.S * g.Hu * P) / 100,
      Vr = Vu + g.Vb;
    return {
      ...g,
      d: g.B - ((g.B - g.A) * P) / 100,
      N: T.Rb + (g.Hu * P) / 100,
      Vu,
      Vr,
      L: Vr * 1000,
      M: Vr * rho,
      free: (g.S * g.Hu * (100 - P)) / 100,
    };
  };
  const alarm = (P) => (P <= T.LL ? "ll" : P >= T.HH ? "hh" : "");

  function drawTank(c) {
    const tot = T.Rr + T.H,
      k = 46,
      top = 34,
      lw = 150,
      w = Math.max(140, Math.min(220, T.D * 30)),
      left = lw,
      W = left + w + 118,
      Hh = top + tot * k + 26;
    const y = (m) => top + m * k,
      roof = y(T.Rr),
      bot = y(tot),
      yA = y(c.A),
      yB = y(c.B),
      yS = y(c.d),
      cx = left + w / 2,
      x = left + 1.5,
      iw = w - 3;
    const yLL = yB - ((yB - yA) * T.LL) / 100,
      yHH = yB - ((yB - yA) * T.HH) / 100,
      al = alarm(P),
      col = al ? "var(--red)" : "var(--green)";
    const L = (yy, ty, txt, cl) =>
      `<line x1="${left - 12}" x2="${left}" y1="${yy}" y2="${yy}" stroke="${cl}" stroke-width="2"/><text x="${left - 16}" y="${ty + 4}" font-size="13" fill="${cl}" font-weight="600" text-anchor="end">${txt}</text>`;
    $("tank").setAttribute("viewBox", `0 0 ${W} ${Hh}`);
    $("tank").setAttribute("aria-label", tr("svg"));
    $("tank").innerHTML =
      `<defs><pattern id="hz" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="var(--red2)" stroke-width="2" opacity=".45"/></pattern>
  <linearGradient id="gG" x1="0" x2="1"><stop offset="0" stop-color="var(--green2)"/><stop offset=".5" stop-color="var(--green)"/><stop offset="1" stop-color="var(--green2)"/></linearGradient>
  <linearGradient id="gR" x1="0" x2="1"><stop offset="0" stop-color="var(--red2)"/><stop offset=".5" stop-color="var(--red)"/><stop offset="1" stop-color="var(--red2)"/></linearGradient>
  <clipPath id="cf"><rect x="${x}" y="${yS}" width="${iw}" height="${Math.max(0, yB - yS)}"/></clipPath></defs>
  <rect x="${cx - 21}" y="${top - 24}" width="42" height="16" rx="3" fill="var(--navy)"/><text x="${cx}" y="${top - 12}" text-anchor="middle" font-size="10" fill="#fff" font-weight="700">RADAR</text>
  <line x1="${cx}" x2="${cx}" y1="${top - 8}" y2="${roof}" stroke="var(--navy)" stroke-width="3"/>
  <rect x="${left}" y="${roof}" width="${w}" height="${bot - roof}" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/>
  <rect x="${x}" y="${roof + 1.5}" width="${iw}" height="${Math.max(0, yA - roof - 1.5)}" fill="url(#hz)"/>
  <rect x="${x}" y="${yA}" width="${iw}" height="${Math.max(0, yHH - yA)}" fill="var(--red)" opacity=".12"/>
  <rect x="${x}" y="${yLL}" width="${iw}" height="${Math.max(0, yB - yLL)}" fill="var(--red)" opacity=".12"/>
  <g clip-path="url(#cf)"><rect x="${x}" y="${yA}" width="${iw}" height="${Math.max(0, yHH - yA)}" fill="url(#gR)"/><rect x="${x}" y="${yHH}" width="${iw}" height="${Math.max(0, yLL - yHH)}" fill="url(#gG)"/><rect x="${x}" y="${yLL}" width="${iw}" height="${Math.max(0, yB - yLL)}" fill="url(#gR)"/></g>
  <line x1="${x}" x2="${x + iw}" y1="${yHH}" y2="${yHH}" stroke="var(--red)" stroke-width="1.5" stroke-dasharray="4 3"/><line x1="${x}" x2="${x + iw}" y1="${yLL}" y2="${yLL}" stroke="var(--red)" stroke-width="1.5" stroke-dasharray="4 3"/>
  <text x="${x + iw - 4}" y="${yHH + 11}" font-size="10" text-anchor="end" fill="var(--red)" font-weight="700" paint-order="stroke" stroke="var(--card)" stroke-width="3">HH ${T.HH} %</text>
  <text x="${x + iw - 4}" y="${yLL - 4}" font-size="10" text-anchor="end" fill="var(--red)" font-weight="700" paint-order="stroke" stroke="var(--card)" stroke-width="3">LL ${T.LL} %</text>
  <rect x="${x}" y="${yB}" width="${iw}" height="${Math.max(0, bot - yB - 1.5)}" fill="var(--red2)" opacity=".55"/><rect x="${x}" y="${yB}" width="${iw}" height="${Math.max(0, bot - yB - 1.5)}" fill="url(#hz)"/>
  <text x="${cx}" y="${(yB + bot) / 2 + 4}" font-size="12" text-anchor="middle" fill="#fff" font-weight="600">${tr("dead")} ${iso(f(T.Rb) + " m")}</text>
  <line x1="${cx}" x2="${cx}" y1="${top - 8}" y2="${yS}" stroke="var(--navy)" stroke-width="2" stroke-dasharray="5 4" opacity=".8"/><circle cx="${cx}" cy="${yS}" r="5" fill="var(--navy)" stroke="#fff" stroke-width="1.5"/>
  ${L(roof, roof - 3, tr("roof") + " · " + iso(f(T.Rr) + " m"), "var(--mute)")}
  ${L(yA, Math.max(yA, roof + 15) + 1, "A · 100 % · " + f(c.A) + " m", "var(--hi)")}
  ${L(yB, yB - 2, "B · 0 % · " + f(c.B) + " m", "var(--hi)")}
  ${L(bot, Math.max(bot, yB + 16), tr("bottom") + " · " + iso(f(tot) + " m"), "var(--mute)")}
  <text x="${cx}" y="${bot + 18}" font-size="11" fill="var(--mute)" text-anchor="middle">H ${f(T.H)} m · Ø ${f(T.D)} m</text>
  <line x1="${left + w}" x2="${left + w + 12}" y1="${yS}" y2="${yS}" stroke="${col}" stroke-width="2.5"/>
  <text x="${left + w + 16}" y="${yS - 1}" font-size="16" fill="${col}" font-weight="700">${f(P, 1)} %</text>
  <text x="${left + w + 16}" y="${yS + 15}" font-size="12" fill="var(--hi)" font-weight="600">↕ ${f(c.d, 3)} m</text>`;
  }

  function renderSpec() {
    const g = geo();
    $("spec").innerHTML = [
      [tr("H"), f(T.H) + " m"],
      [tr("D"), f(T.D) + " m"],
      [tr("Rr"), f(T.Rr) + " m"],
      [tr("Rb"), f(T.Rb) + " m"],
      [tr("Rh"), f(T.Rh) + " m"],
      ["A", f(g.A) + " m"],
      ["B", f(g.B) + " m"],
      ["LL", T.LL + " %"],
      ["HH", T.HH + " %"],
    ]
      .map(([a, b]) => `<span>${a} <b dir="ltr">${b}</b></span>`)
      .join("");
  }

  function render() {
    const c = calc(P),
      al = alarm(P);
    drawTank(c);
    $("k-vr").textContent = f(c.Vr);
    $("k-badge").innerHTML =
      `<span class="badge" style="background:${al ? "var(--red)" : "var(--green)"}">${tr(al || "ok")}</span>`;
    const gb = $("gbar");
    gb.style.width = P + "%";
    gb.style.background = al ? "var(--red)" : "var(--green)";
    $("kpis").innerHTML = [
      ["m", f(P, 2) + " %", "pct"],
      ["m", f(c.L, 0) + " L", "L"],
      ["m", f(c.M) + " t", "t"],
      ["", f(c.N, 3) + " m", "N"],
      ["", f(c.d, 3) + " m", "d"],
      ["", f(c.Vu) + " m³", "Vu"],
      ["", f(c.Vb) + " m³", "Vb"],
      ["", f(c.free) + " m³", "free"],
      ["", f((c.N / T.H) * 100, 1) + " %", "fill"],
    ]
      .map(([k, v, l]) => `<div class="${k}"><b>${v}</b><span>${tr(l)}</span></div>`)
      .join("");
  }

  function applyLang() {
    document.documentElement.lang = lang === "ar" ? "ar-MA" : lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-t]").forEach((e) => (e.textContent = tr(e.dataset.t)));
    document
      .querySelectorAll("[data-lang]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    document.querySelector(".langs").setAttribute("aria-label", tr("lang"));
    $("pct").setAttribute("aria-label", tr("pctLabel"));
    $("pct-r").setAttribute("aria-label", tr("pctLabel"));
    $("dist").setAttribute("aria-label", tr("distLabel"));
    $("dist-r").setAttribute("aria-label", tr("distLabel"));
    $("rho").setAttribute("aria-label", tr("rhoLabel"));
    $("rho-r").setAttribute("aria-label", tr("rhoLabel"));
    document.title = tr("title");
    $("smsg").textContent = "";
    $("pmsg").textContent = "";
    renderSpec();
    render();
  }

  function syncDist() {
    const g = geo();
    for (const id of ["dist", "dist-r"]) {
      $(id).min = g.A.toFixed(3);
      $(id).max = g.B.toFixed(3);
    }
  }
  function setFromP(src) {
    const d = +calc(P).d.toFixed(3);
    if (src !== "pct") $("pct").value = +P.toFixed(2);
    if (src !== "pct-r") $("pct-r").value = P;
    if (src !== "dist") $("dist").value = d;
    if (src !== "dist-r") $("dist-r").value = d;
  }
  function onSim(src, val) {
    const v = parseFloat(val);
    $("smsg").textContent = "";
    if (!Number.isFinite(v)) return;
    if (src.startsWith("pct")) {
      if (v < 0 || v > 100) {
        $("smsg").textContent = tr("errPct");
        return;
      }
      P = v;
    } else {
      const g = geo(),
        p = ((g.B - v) / (g.B - g.A)) * 100;
      if (p < 0) {
        $("smsg").textContent = tr("errB").replace("{v}", f(g.B));
        return;
      }
      if (p > 100) {
        $("smsg").textContent = tr("errA").replace("{v}", f(g.A));
        return;
      }
      P = p;
    }
    setFromP(src);
    render();
  }
  ["pct", "pct-r", "dist", "dist-r"].forEach((id) =>
    $(id).addEventListener("input", (e) => onSim(id, e.target.value)),
  );
  document.querySelectorAll("input[name=mode]").forEach((e) =>
    e.addEventListener("change", () => {
      const d = $("m-dist").checked;
      $("w-pct").hidden = d;
      $("w-dist").hidden = !d;
    }),
  );
  for (const id of ["rho", "rho-r"])
    $(id).addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (!Number.isFinite(v)) return;
      if (v < 0.6 || v > 1.2) {
        $("pmsg").textContent = tr("errRho");
        return;
      }
      $("pmsg").textContent = "";
      rho = v;
      $(id === "rho" ? "rho-r" : "rho").value = v;
      save();
      render();
    });
  $("reset").addEventListener("click", () => {
    rho = RHO_DEF;
    $("rho").value = rho;
    $("rho-r").value = rho;
    $("pmsg").textContent = "";
    save();
    render();
  });
  document.querySelectorAll("[data-lang]").forEach((b) =>
    b.addEventListener("click", () => {
      lang = b.dataset.lang;
      save();
      applyLang();
    }),
  );

  $("rho").value = rho;
  $("rho-r").value = rho;
  syncDist();
  setFromP();
  applyLang();
})();
