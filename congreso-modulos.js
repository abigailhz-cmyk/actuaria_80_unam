/* =====================================================================
   CONGRESO DE ACTUARÍA · 80 ANIVERSARIO · MÓDULOS UNIDOS
   ARCHIVO: congreso-modulos.js  (SE CARGA CON UNA LÍNEA EN index.html)

   ÍNDICE (BUSCA LA PALABRA "MÓDULO" PARA SALTAR ENTRE SECCIONES):
     MÓDULO 0 · CONFIGURACIÓN (NOMBRES DE ARCHIVOS)
     MÓDULO 1 · ESTILOS (CSS DE TODO LO NUEVO)
     MÓDULO 2 · HORARIO DESDE LA HOJA DE CÁLCULO   <<< AQUÍ VA EL ENLACE
     MÓDULO 3 · BOTONES DEL HORARIO (DESCARGAR / COMPARTIR)
     MÓDULO 4 · IMAGEN DEL HORARIO (DESCARGAR COMO PNG)
     MÓDULO 5 · CREDENCIAL (TARJETA CON BOTÓN)
     MÓDULO 6 · MASCOTA BASALTO (GUÍA, CHAT Y RECORRIDO)
   ===================================================================== */
(function () {
"use strict";
if (window.__act80) return;              /* EVITA CARGARSE DOS VECES */
window.__act80 = 1;
function mod(n, f) { try { f(); } catch (e) { console.warn("[MÓDULO " + n + "]", e); } }  /* SI UN MÓDULO FALLA, LOS DEMÁS SIGUEN */
function $(i) { return document.getElementById(i); }

/* =====================================================================
   MÓDULO 0 · CONFIGURACIÓN
   ===================================================================== */
var CFG = {
  CREDENCIAL: "credencial.html",          /* PÁGINA DE LA CREDENCIAL (MISMA CARPETA) */
  BASALTO_JS: "basalto.js",               /* MUÑECO INTERACTIVO CON SUS 13 POSES */
  IMG_BASALTO: "basalto.png",             /* SOLO PARA EL RESPALDO (OPCIONAL) */
  IMG_BASALTO_GAFAS: "basalto-lentes.png" /* SOLO PARA EL RESPALDO (OPCIONAL) */
};
   
/* =====================================================================
   MÓDULO 1 · ESTILOS
   ===================================================================== */
mod(1, function () {
  var css = `
/* --- HORARIO: BOTONES EN COLUMNA, SIN AMONTONAR --- */
.acc{display:grid!important;gap:10px;margin-top:16px}
.acc button{width:100%}
#shsch{background:#fff;color:var(--navy);border:2px solid var(--navy)}
.bd em.cat{display:inline-block;font-style:normal;font-size:.74rem;font-weight:700;color:var(--navy);background:rgba(0,181,184,.16);border-radius:999px;padding:2px 9px;margin-top:6px}
/* --- CREDENCIAL: TARJETA --- */
.cred{margin:34px 0 0;background:var(--navy);border-bottom:4px solid var(--gold);border-radius:16px;padding:22px 18px;text-align:center}
.cred h2{color:#fff;margin:0 0 6px}
.cred p{color:#cfd6e4;font-size:.95rem;line-height:1.45;margin:0 0 16px}
.cred a{display:inline-block;background:var(--gold);color:var(--navy);font-weight:700;border-radius:999px;padding:14px 28px;text-decoration:none}
/* --- AVISO: SUBIDO PARA QUE BASALTO NO LO TAPE --- */
#toast{bottom:calc(150px + env(safe-area-inset-bottom,0px))}`;
  var st = document.createElement("style");
  st.id = "act80-css";
  st.textContent = css;
  document.head.appendChild(st);
});

/* =====================================================================
   MÓDULO 2 · HORARIO DESDE LA HOJA DE CÁLCULO (GOOGLE SHEETS)
   LEE LA HOJA PUBLICADA COMO CSV Y REEMPLAZA EL HORARIO DE LA PÁGINA.
   BASALTO Y LA IMAGEN DEL HORARIO USAN ESTE MISMO HORARIO.
   REGLAS: SOLO SE MUESTRAN LAS FILAS CON "PUBLICAR" = VERDADERO.
           SI NO HAY ENLACE O NINGUNA FILA PUBLICADA, SE QUEDA EL HORARIO GENERAL.
   ===================================================================== */
mod(2, function () {

/* ###################################################################
   ###       E N L A C E    H O R A R I O                          ###
   ################################################################### */
  var HOJA_CSV = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRcEdXE5rkhh3GdfYw0CDi2BpSIbRUY1mVdfNnew27u1e8qTnwizuqKpCRsvpGZ3bb6p2Bi8X0sQt1m/pub?gid=0&single=true&output=csv";

  if (typeof SCHEDULE === "undefined") return;
  var ORIG = SCHEDULE.slice(), KC = "act80-hoja-cache", ultimo = 0;

  /* --- UTILIDADES DE TEXTO --- */
  function nrm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim(); }
  function limpia(v) { return String(v || "").replace(/[<>]/g, "").replace(/"/g, "”").replace(/\s+/g, " ").trim(); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function hash(s) { var h = 5381, i; for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  /* --- LECTOR DE CSV (COMILLAS, COMAS Y SALTOS DE LÍNEA DENTRO DE CELDAS) --- */
  function csv(t) {
    var r = [], row = [], f = "", q = false, i, c;
    t = t.replace(/^\uFEFF/, "");
    for (i = 0; i < t.length; i++) {
      c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(f); f = ""; r.push(row); row = []; }
      else f += c;
    }
    if (f !== "" || row.length) { row.push(f); r.push(row); }
    return r;
  }

  /* --- COLUMNAS: RECONOCE LOS ENCABEZADOS AUNQUE TENGAN ACENTOS O ESPACIOS --- */
  var CAMPOS = [["title", /nombre|evento|titulo/], ["day", /^dia|^fecha/], ["from", /^inicio|^hora i|^desde/], ["to", /^fin|^termino|^hasta|^hora f/],
    ["speaker", /ponente|expositor|speaker/], ["type", /^tipo/], ["cat", /categoria|ramo/], ["place", /lugar|salon|sede|ubicacion/],
    ["pub", /publicar|publicado/], ["desc", /descripcion|detalle/]];
  function cols(h) {
    var m = {};
    h.forEach(function (x, i) { x = nrm(x); for (var k = 0; k < CAMPOS.length; k++) { if (m[CAMPOS[k][0]] === undefined && CAMPOS[k][1].test(x)) { m[CAMPOS[k][0]] = i; break; } } });
    return m;
  }

  /* --- DÍA: ACEPTA "LUNES 8", "8 DE FEBRERO", "08/02/2027", "2027-02-08", "DÍA 1" --- */
  function dia(v) {
    var s = nrm(v), m, k, N = { lunes: 8, martes: 9, miercoles: 10, jueves: 11, viernes: 12 }, A = { lun: 8, mar: 9, mie: 10, jue: 11, vie: 12 };
    function ok(d, mo) { return (mo === 2 && d >= 8 && d <= 12) ? "2027-02-" + pad(d) : ""; }
    if (!s) return "";
    m = s.match(/(20\d\d)-(\d{1,2})-(\d{1,2})/); if (m) return ok(+m[3], +m[2]);
    m = s.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/); if (m) return ok(+m[1], +m[2]) || ok(+m[2], +m[1]);
    m = s.match(/dia\s*([1-5])\b/); if (m) return ok(7 + (+m[1]), 2);
    m = s.match(/\b(\d{1,2})\b/); if (m) return ok(+m[1], 2);
    for (k in N) if (s.indexOf(k) >= 0) return ok(N[k], 2);
    return A[s.slice(0, 3)] ? ok(A[s.slice(0, 3)], 2) : "";
  }

  /* --- HORA: ACEPTA "9:00", "09:00:00", "9:00 AM", "9:00 a. m.", "14:30", "9" --- */
  function hr(v) {
    var s = nrm(v), m, h, mi, t;
    if (!s) return "";
    if (/^0[.,]\d+$/.test(s)) { t = Math.round(parseFloat(s.replace(",", ".")) * 1440); return pad(Math.floor(t / 60) % 24) + ":" + pad(t % 60); }
    s = s.replace(/\./g, "");
    m = s.match(/(\d{1,2})(?::(\d{2}))?/); if (!m) return "";
    h = +m[1]; mi = +(m[2] || 0);
    if (/\bp\s?m\b/.test(s) && h < 12) h += 12;
    if (/\ba\s?m\b/.test(s) && h === 12) h = 0;
    return (h > 23 || mi > 59) ? "" : pad(h) + ":" + pad(mi);
  }

  /* --- TIPO: LO LLEVA A LOS NOMBRES QUE YA USA LA PÁGINA (COLORES Y FILTROS) --- */
  function tipo(v) {
    var n = nrm(v);
    if (/taller/.test(n)) return "Taller";
    if (/feria|empleo/.test(n)) return "Feria";
    if (/ceremon|inaugur|clausura/.test(n)) return "Ceremonia";
    if (/conferenc|ponencia|charla|plenaria|magistral/.test(n)) return "Conferencia";
    return limpia(v).replace(/[^\wáéíóúüñÁÉÍÓÚÜÑ ]/g, "") || "Actividad";
  }

  /* --- CSV → LISTA DE SESIONES (NULL SI NO PARECE LA HOJA CORRECTA) --- */
  function leer(t) {
    var r = csv(t), m, out = [], ids = {};
    if (!r.length) return null;
    m = cols(r[0]);
    if (m.title === undefined || m.day === undefined) return null;
    r.slice(1).forEach(function (f) {
      function g(k) { return m[k] === undefined ? "" : (f[m[k]] || ""); }
      if (m.pub !== undefined && !/^(true|verdadero|si|sí|x|1|yes)$/i.test(g("pub").trim())) return;   /* SOLO PUBLICADAS */
      var title = limpia(g("title")), day = dia(g("day"));
      if (!title || !day) return;
      var from = hr(g("from")), to = hr(g("to")), p;
      if (from && (!to || to <= from)) { p = from.split(":"); to = pad(Math.min(23, +p[0] + 1)) + ":" + p[1]; }   /* SIN HORA FINAL: DURA 1 H */
      var sp = limpia(g("speaker")), pl = limpia(g("place")), ct = limpia(g("cat")), ds = limpia(g("desc")), n = [];
      if (sp) n.push("Ponente: " + sp);
      if (pl) n.push("Lugar: " + pl);
      var note = n.join(" · ");
      if (ds) note += (note ? "<br>" : "") + ds;
      if (ct) note += (note ? "<br>" : "") + '<em class="cat">' + ct + "</em>";
      var id = "h" + hash(day + from + title);
      while (ids[id]) id += "x";
      ids[id] = 1;
      out.push({ id: id, day: day, from: from, to: to, type: tipo(g("type")), title: title, speaker: sp, place: pl, cat: ct, note: note, ok: !!from });
    });
    return out;
  }

  function aplicar(a) {
    SCHEDULE.length = 0;
    Array.prototype.push.apply(SCHEDULE, a);
    if (typeof renderSch === "function") renderSch();
  }

  /* --- DESCARGA LA HOJA; GUARDA UNA COPIA PARA ABRIR RÁPIDO Y SIN INTERNET --- */
  function cargar(usaCopia) {
    if (!HOJA_CSV || /REEMPLAZA/i.test(HOJA_CSV)) return;
    ultimo = Date.now();
    if (usaCopia) { try { var c = localStorage.getItem(KC), a0 = c && leer(c); if (a0 && a0.length) aplicar(a0); } catch (e) {} }
    fetch(HOJA_CSV, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (t) {
        var a = leer(t); if (!a) return;
        aplicar(a.length ? a : ORIG);
        try { if (a.length) localStorage.setItem(KC, t); else localStorage.removeItem(KC); } catch (e) {}
      })
      .catch(function () { /* SIN INTERNET: SE QUEDA LO QUE YA SE VE */ });
  }
  cargar(true);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && Date.now() - ultimo > 120000) cargar(false); });
  window.__act80Leer = leer;   /* SOLO PARA PRUEBAS */
});

/* =====================================================================
   MÓDULO 3 · BOTONES DEL HORARIO
   DEJA DOS BOTONES ORDENADOS: DESCARGAR IMAGEN (DORADO) Y COMPARTIR (CONTORNO)
   ===================================================================== */
mod(3, function () {
  var b = $("shsch"); if (!b) return;
  var row = b.parentNode, d = document.createElement("button");
  row.classList.add("acc");
  d.type = "button"; d.id = "imgsch"; d.textContent = "Descargar mi horario como imagen";
  row.insertBefore(d, b);
});

/* =====================================================================
   MÓDULO 4 · IMAGEN DEL HORARIO (CANVAS 1080×1920, LISTA PARA HISTORIAS)
   ===================================================================== */
mod(4, function () {
var FN = { "Lun": "LUNES", "Mar": "MARTES", "Mié": "MIÉRCOLES", "Jue": "JUEVES", "Vie": "VIERNES" };
async function build() {
  var sel = selected();
  try { await Promise.all([document.fonts.load('700 40px "Playfair Display"'), document.fonts.load('700 30px Inter'), document.fonts.load('500 26px Inter')]); } catch (e) {}
  var W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d");
  var N = "#0B1F44", G = "#C9A24B", T = "#00B5B8", I = "#F5F2E9", SERIF = '"Playfair Display",Georgia,serif', SANS = 'Inter,system-ui,sans-serif';
  function rr(a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); }
  function ls(v) { if ("letterSpacing" in x) x.letterSpacing = v + "px"; }
  function tx(t, a, b, f, col, al, sp) { x.font = f; x.fillStyle = col; x.textAlign = al || "left"; x.textBaseline = "alphabetic"; ls(sp || 0); x.fillText(t, a, b); ls(0); }
  function fit(t, f, mw) { x.font = f; if (x.measureText(t).width <= mw) return t; while (t.length > 1 && x.measureText(t + "…").width > mw) t = t.slice(0, -1); return t + "…"; }
  /* FONDO Y ENCABEZADO */
  x.fillStyle = I; x.fillRect(0, 0, W, H);
  var g0 = x.createLinearGradient(0, 0, 0, 420); g0.addColorStop(0, "#0E2650"); g0.addColorStop(1, "#0A1C3D"); x.fillStyle = g0; x.fillRect(0, 0, W, 420);
  x.save(); x.beginPath(); x.rect(0, 0, W, 420); x.clip();
  var rg = x.createRadialGradient(780, 420, 10, 780, 420, 420); rg.addColorStop(0, "rgba(0,181,184,.30)"); rg.addColorStop(1, "rgba(0,181,184,0)"); x.fillStyle = rg; x.fillRect(0, 0, W, 420);
  x.fillStyle = G; x.globalAlpha = .25; [70, 120, 170, 130, 90, 60].forEach(function (h, i) { x.fillRect(600 + i * 70, 420 - h, 50, h); }); x.globalAlpha = 1;
  x.strokeStyle = T; x.lineWidth = 6; x.lineCap = "round"; x.shadowColor = T; x.shadowBlur = 18;
  x.beginPath(); x.moveTo(590, 420); x.bezierCurveTo(660, 414, 690, 230, 780, 230); x.bezierCurveTo(870, 230, 900, 414, 1030, 420); x.stroke(); x.shadowBlur = 0;
  x.restore();
  x.fillStyle = G; x.fillRect(0, 420, W, 8);
  tx("CONGRESO DE ACTUARÍA", 90, 150, "700 30px " + SANS, "#fff", "left", 5);
  tx("Mi horario", 90, 290, "700 120px " + SERIF, "#fff");
  tx("80 AÑOS · 8–12 FEB 2027", 90, 350, "600 24px " + SANS, G, "left", 4);
  /* SESIONES AGRUPADAS POR DÍA */
  var TC = { "Conferencia": N, "Taller": T, "Feria": G, "Ceremonia": "#475569" };
  var groups = [], last = null;
  sel.forEach(function (s) { if (!last || last.day !== s.day) { last = { day: s.day, items: [] }; groups.push(last); } last.items.push(s); });
  var dayH = 78, rowH = 108, top = 480, bot = 1690, need = groups.length * dayH + sel.length * rowH;
  var k = Math.max(.6, Math.min(1, (bot - top) / need)), y = top, drawn = 0, stop = false;
  groups.forEach(function (gr) {
    if (stop) return; if (y + (dayH + rowH) * k > bot) { stop = true; return; }
    var d = DAYS.filter(function (e) { return e[0] === gr.day; })[0];
    tx(d ? FN[d[1]] + " " + d[2] + " DE FEBRERO" : "FECHA POR CONFIRMAR", 90, y + 40 * k, "700 " + (28 * k) + "px " + SANS, N, "left", 5);
    x.fillStyle = G; x.fillRect(90, y + 56 * k, W - 180, 3); y += dayH * k;
    gr.items.forEach(function (s) {
      if (stop) return; if (y + rowH * k > bot) { stop = true; return; }
      tx(hora(s), 90, y + 34 * k, "700 " + (27 * k) + "px " + SANS, N);
      x.fillStyle = TC[s.type] || G; rr(318, y + 6 * k, 8, (rowH - 36) * k, 4); x.fill();
      var tf = "700 " + (36 * k) + "px " + SERIF; tx(fit(s.title, tf, 640), 346, y + 34 * k, tf, N);
      var p = [s.type]; if (s.speaker) p.push(s.speaker); if (s.place) p.push(s.place);
      var mf = "500 " + (25 * k) + "px " + SANS, meta = fit(p.join(" · "), mf, 640);
      tx(meta, 346, y + 68 * k, mf, "#475569");
      if (sel.some(function (o) { return over(s, o); })) { x.font = mf; tx(" · SE EMPALMA", 346 + x.measureText(meta).width, y + 68 * k, "700 " + (22 * k) + "px " + SANS, "#C2410C"); }
      y += rowH * k; drawn++;
    });
  });
  if (drawn < sel.length) tx("+ " + (sel.length - drawn) + " sesiones más", 90, y + 30, "600 26px " + SANS, "#475569");
  /* PIE */
  var FT = 1745;
  x.fillStyle = N; x.fillRect(0, FT, W, H - FT); x.fillStyle = G; x.fillRect(0, FT, W, 5);
  tx(sel.length + (sel.length === 1 ? " sesión" : " sesiones") + " en mi horario", 90, FT + 80, "700 40px " + SANS, "#fff");
  tx("FACULTAD DE CIENCIAS · UNAM", 90, FT + 128, "600 24px " + SANS, G, "left", 3);
  x.save(); x.translate(930, FT + 90); x.lineWidth = 14; x.lineCap = "butt";
  ["#8FA3C7", T, G, "#B8C2D3"].forEach(function (cl, i) { x.strokeStyle = cl; x.beginPath(); x.arc(0, 0, 48, i * Math.PI / 2 + .08, (i + 1) * Math.PI / 2 - .08); x.stroke(); });
  x.restore(); tx("80", 930, FT + 104, "700 42px " + SERIF, G, "center");
  return c;
}
/* VISTA PREVIA CON BOTONES COMPARTIR / DESCARGAR / CERRAR */
function show(c) {
  var url = c.toDataURL("image/png"), o = document.createElement("div");
  o.style.cssText = "position:fixed;inset:0;z-index:99;background:rgba(7,21,48,.95);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px";
  var bs = "font:700 15px Inter,sans-serif;border:0;border-radius:999px;padding:12px 20px;cursor:pointer;text-decoration:none;";
  o.innerHTML = '<img src="' + url + '" alt="Mi horario" style="max-width:100%;max-height:68vh;border-radius:12px"><p style="color:#cfd6e4;font:14px Inter,sans-serif;margin:0;text-align:center">Mantén presionada la imagen para guardarla.</p><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button type="button" id="hz-s" style="' + bs + 'background:#C9A24B;color:#0B1F44">Compartir</button><a id="hz-d" download="mi-horario-congreso-actuaria.png" href="' + url + '" style="' + bs + 'background:#fff;color:#0B1F44">Descargar</a><button type="button" id="hz-x" style="' + bs + 'background:transparent;color:#fff;border:1.5px solid #fff">Cerrar</button></div>';
  document.body.appendChild(o);
  o.querySelector("#hz-x").onclick = function () { o.remove(); };
  o.querySelector("#hz-s").onclick = async function () {
    try {
      var b = await new Promise(function (r) { c.toBlob(r, "image/png"); }), f = new File([b], "mi-horario-congreso-actuaria.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: "Mi horario" }); else o.querySelector("#hz-d").click();
    } catch (e) {}
  };
}
async function go() {
  if (!selected().length) { toast("Agrega al menos una sesión"); return; }
  try { show(await build()); } catch (e) { toast("No se pudo crear la imagen"); }
}
var btn = $("imgsch"); if (btn) btn.addEventListener("click", go);
});

/* =====================================================================
   MÓDULO 5 · CREDENCIAL
   TARJETA CON BOTÓN QUE ABRE credencial.html (ANTES DE "COMPARTIR EL CONGRESO")
   ===================================================================== */
mod(5, function () {
  var s = $("share"); if (!s) return;
  var row = s.parentNode, sec = document.createElement("section");
  sec.id = "credbox"; sec.className = "cred";
  sec.innerHTML = '<h2>Tu credencial</h2><p>Sube tu foto, escribe tu nombre y llévate una imagen lista para tus historias.</p><a id="credbtn" href="' + CFG.CREDENCIAL + '">Crear mi credencial</a>';
  row.parentNode.insertBefore(sec, row);
});

/* =====================================================================
   MÓDULO 6 · MASCOTA BASALTO (CARGA basalto.js CON RESPALDO AUTOMÁTICO)
   - USA EL MISMO HORARIO (SCHEDULE) QUE LA PÁGINA Y LA HOJA DE CÁLCULO
   - SI basalto.js NO CARGA O FALLA, ACTIVA EL DIBUJO DE RESPALDO
   ===================================================================== */
mod(6, function () {
  var respaldoActivo = false;

  function iniciarRespaldo() {
    if (respaldoActivo || window.__basalto || document.getElementById("bas")) return;
    respaldoActivo = true;
    window.__basalto = 1;

    /* ESTILOS DEL RESPALDO (SOLO SE INYECTAN SI SE NECESITAN) */
    if (!document.getElementById("act80-bas-fb-css")) {
      var stFb = document.createElement("style");
      stFb.id = "act80-bas-fb-css";
      stFb.textContent = `
#bas{position:fixed;left:0;bottom:calc(8px + env(safe-area-inset-bottom,0px));width:108px;height:134px;z-index:40;touch-action:none;cursor:grab;will-change:transform;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
#bas .in{position:relative;width:100%;height:100%;transform-origin:50% 100%;animation:bsbr 3s ease-in-out infinite}
@keyframes bsbr{50%{transform:scaleY(1.025) scaleX(.99)}}
#bas .m,#bas .fb{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;-webkit-user-drag:none}
#bas .fb{display:none}#bas.nofoto .fb{display:block}#bas.nofoto .m{display:none}
#bas .gl,#bas .gafas{opacity:0;transition:opacity .2s}#bas.gg .gl,#bas.gg .gafas{opacity:1}
#bas[data-s=walk] .in{--ln:5deg;animation:bswd .42s ease-in-out infinite}#bas[data-d=l][data-s=walk] .in{--ln:-5deg}
@keyframes bswd{0%,100%{transform:translateY(0) rotate(calc(var(--ln) - 5deg))}50%{transform:translateY(-7px) rotate(calc(var(--ln) + 5deg))}}
#bas[data-s=climb] .in{animation:bscb .5s ease-in-out infinite}@keyframes bscb{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg) translateY(-6px)}}
#bas[data-s=wave] .in{animation:bswv .5s ease-in-out infinite}@keyframes bswv{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg) scale(1.06)}}
#bas[data-s=jump] .in{animation:bsjp .6s}@keyframes bsjp{0%{transform:scale(1.1,.9)}40%{transform:translateY(-44px) scale(.95,1.08)}100%{transform:none}}
#bas[data-s=fall] .in{transform-origin:50% 50%;animation:bstb .7s linear infinite}@keyframes bstb{to{transform:rotate(360deg)}}
#bas[data-s=dizzy] .in{animation:bsdz .5s ease-in-out infinite}@keyframes bsdz{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}
#bas[data-s=drag] .in{transform-origin:50% 6%;animation:bssw .5s ease-in-out infinite alternate}@keyframes bssw{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}
#bas[data-s=sleep] .in{animation:none;transform:rotate(-14deg) translateY(8px);filter:brightness(.85)}
#bas .st,#bas .zz{position:absolute;display:none;font:800 16px Inter,sans-serif;pointer-events:none}
#bas .st{left:50%;top:-4px;width:70px;margin-left:-35px;text-align:center;color:#C9A24B;letter-spacing:6px;animation:bsor 1s ease-in-out infinite}@keyframes bsor{0%,100%{transform:translateX(-12px)}50%{transform:translateX(12px)}}
#bas .zz{right:-2px;top:-6px;color:#00B5B8;font-size:18px;animation:bszz 2s ease-in-out infinite}@keyframes bszz{50%{transform:translateY(-8px)}}
#bas[data-s=dizzy] .st,#bas[data-s=sleep] .zz{display:block}
@media (prefers-reduced-motion:reduce){#bas .in,#bas .st,#bas .zz{animation:none!important}}
#basb{position:fixed;z-index:41;max-width:190px;background:#fff;color:#0B1F44;border:2px solid #C9A24B;border-radius:14px;padding:9px 12px;font:600 .85rem/1.35 Inter,system-ui,sans-serif;box-shadow:0 6px 18px rgba(11,31,68,.25);display:none;cursor:pointer}
#basp{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));max-width:480px;margin:0 auto;height:min(68vh,520px);z-index:50;background:#F5F2E9;border:2px solid #C9A24B;border-radius:18px;box-shadow:0 12px 40px rgba(11,31,68,.4);display:none;flex-direction:column;overflow:hidden;font-family:Inter,system-ui,sans-serif}
#basp .h{background:#0B1F44;color:#fff;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;font-weight:700}
#basp .h button{background:none;border:0;color:#fff;font-size:1.4rem;padding:0 6px;cursor:pointer}
#basm{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px}
#basm div{max-width:88%;padding:9px 12px;border-radius:14px;font-size:.92rem;line-height:1.4;white-space:pre-line}
#basm .b{background:#fff;color:#0B1F44;align-self:flex-start}#basm .u{background:#0B1F44;color:#fff;align-self:flex-end}
#basc{display:flex;gap:6px;overflow-x:auto;padding:0 12px 8px}
#basc button{flex:0 0 auto;background:#fff;border:1.5px solid rgba(11,31,68,.25);color:#0B1F44;border-radius:999px;padding:7px 12px;font:600 .8rem Inter,sans-serif;cursor:pointer}
#basf{display:flex;gap:8px;padding:0 12px 12px}
#basf input{flex:1;font:inherit;padding:11px 12px;border:1.5px solid rgba(11,31,68,.25);border-radius:12px;min-width:0}
#basf button{background:#C9A24B;color:#0B1F44;border:0;border-radius:12px;font-weight:700;padding:0 16px;cursor:pointer}`;
      document.head.appendChild(stFb);
    }

    var BW = 108, BH = 134, W = innerWidth, H = innerHeight, x = Math.max(0, W - BW - 12), y = 0, vy = 0, mode = "idle", tx = 0, landed = null, pend = false, actT = 0;
    var lastAct = Date.now(), bt = null, tourI = -1, hlEl = null, dr = null, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var START = new Date("2027-02-08T09:00:00-06:00");

    var SVG = '<svg class="fb" viewBox="0 0 108 134" aria-hidden="true">'
      + '<path d="M72 114C106 110 110 72 88 62" fill="none" stroke="#8a8f98" stroke-width="15" stroke-linecap="round"/>'
      + '<path d="M72 114C106 110 110 72 88 62" fill="none" stroke="#2b2f3a" stroke-width="15" stroke-dasharray="5 10"/>'
      + '<ellipse cx="54" cy="106" rx="27" ry="24" fill="#8a8f98"/><ellipse cx="54" cy="111" rx="16" ry="16" fill="#e9e4d6"/>'
      + '<ellipse cx="40" cy="127" rx="11" ry="5" fill="#2b2f3a"/><ellipse cx="68" cy="127" rx="11" ry="5" fill="#2b2f3a"/>'
      + '<circle cx="27" cy="36" r="13" fill="#8a8f98"/><circle cx="81" cy="36" r="13" fill="#8a8f98"/><circle cx="27" cy="37" r="7" fill="#e8b4ad"/><circle cx="81" cy="37" r="7" fill="#e8b4ad"/>'
      + '<ellipse cx="54" cy="60" rx="34" ry="30" fill="#8a8f98"/><path d="M24 56Q54 38 84 56Q80 74 54 72Q28 74 24 56Z" fill="#2b2f3a"/>'
      + '<circle cx="41" cy="58" r="8" fill="#fff"/><circle cx="67" cy="58" r="8" fill="#fff"/><circle cx="42" cy="59" r="4" fill="#0B1F44"/><circle cx="66" cy="59" r="4" fill="#0B1F44"/>'
      + '<circle cx="43.5" cy="57.5" r="1.4" fill="#fff"/><circle cx="67.5" cy="57.5" r="1.4" fill="#fff"/>'
      + '<ellipse cx="54" cy="75" rx="14" ry="9" fill="#e9e4d6"/><ellipse cx="54" cy="70" rx="4.5" ry="3.2" fill="#2b2f3a"/><path d="M48 77Q54 83 60 77" fill="none" stroke="#2b2f3a" stroke-width="2" stroke-linecap="round"/>'
      + '<path d="M43 90L54 95L43 100ZM65 90L54 95L65 100Z" fill="#C9A24B"/><circle cx="54" cy="95" r="3" fill="#C9A24B"/>'
      + '<g class="gafas" fill="none" stroke="#0B1F44" stroke-width="3"><circle cx="41" cy="58" r="11"/><circle cx="67" cy="58" r="11"/><path d="M52 58h4"/></g></svg>';

    var c = document.createElement("div");
    c.id = "bas"; c.dataset.s = "idle"; c.dataset.d = "r"; c.tabIndex = 0; c.setAttribute("role", "button");
    c.setAttribute("aria-label", "Basalto, tu guía del congreso. Tócalo para preguntarle algo.");
    c.innerHTML = '<div class="in">' + SVG + '<img class="m" alt="" draggable="false" src="' + CFG.IMG_BASALTO + '"><img class="m gl" alt="" draggable="false" src="' + CFG.IMG_BASALTO_GAFAS + '"><div class="st">★✦★</div><div class="zz">z z</div></div>';
    document.body.appendChild(c);
    var im = c.querySelectorAll("img.m");
    im[0].onerror = function () { c.classList.add("nofoto"); };
    im[1].onerror = function () { this.style.display = "none"; };
    var bub = document.createElement("div"); bub.id = "basb"; document.body.appendChild(bub);
    var cp = document.createElement("div"); cp.id = "basp";
    cp.innerHTML = '<div class="h"><span>Basalto · tu guía</span><button type="button" id="basq" aria-label="Cerrar">×</button></div><div id="basm"></div><div id="basc"></div><form id="basf"><input id="basi" placeholder="Pregúntame algo…" autocomplete="off" maxlength="80"><button>Enviar</button></form>';
    document.body.appendChild(cp);

    function S(s) { c.dataset.s = s; }
    function put() { c.style.transform = "translate(" + x + "px," + (-y) + "px)"; if (bub.style.display === "block") { bub.style.left = Math.max(8, Math.min(W - 198, x - 40)) + "px"; bub.style.bottom = (y + BH + 16) + "px"; } }
    function say(t, ms) { bub.textContent = t; bub.style.display = "block"; clearTimeout(bt); if (ms !== 0) bt = setTimeout(function () { bub.style.display = "none"; }, ms || 3800); put(); }
    function hush() { bub.style.display = "none"; clearTimeout(bt); }
    function after(ms, f) { setTimeout(f, ms); }
    function idle() { mode = "idle"; S("idle"); }
    function act(s, ms) { var k = ++actT; mode = "act"; S(s); after(ms, function () { if (mode === "act" && k === actT) idle(); }); }
    function walkTo(t) { tx = Math.max(0, Math.min(W - BW, t)); c.dataset.d = tx > x ? "r" : "l"; mode = "walk"; S("walk"); }
    function dropFrom(h, f) { y = h; vy = 0; mode = "fall"; S("fall"); landed = f || null; }
    function dizzy(ms) { var k = ++actT; mode = "dizzy"; S("dizzy"); say("Uuuf… me mareé 😵‍💫", ms); after(ms, function () { if (mode === "dizzy" && k === actT) idle(); }); }
    var last = performance.now();
    function tick(t) {
      var dt = Math.min(.05, (t - last) / 1000); last = t;
      if (mode === "walk") { var d = tx - x, s = 70 * dt; if (Math.abs(d) <= s) { x = tx; idle(); if (pend) { pend = false; mode = "climb"; S("climb"); } } else x += (d > 0 ? 1 : -1) * s; }
      else if (mode === "climb") { y += 55 * dt; if (y >= H * .4) { y = H * .4; mode = "act"; S("wave"); after(1200, function () { if (mode === "act") dropFrom(y); }); } }
      else if (mode === "fall") { vy += 1800 * dt; y -= vy * dt; if (y <= 0) { y = 0; if (vy > 350) vy = -vy * .3; else { vy = 0; var f = landed; landed = null; if (f) f(); else idle(); } } }
      put(); requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    var tips = ["¿Ya armaste tu horario? 📅", "Psst… toca el centro del anillo ✨", "Actuaría nació en la UNAM en 1947.", "Tócame y te ayudo a encontrar cualquier sesión.", "Descarga tu horario como imagen y presúmelo 😎"];
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function think() {
      after(3500 + Math.random() * 3500, function () {
        if (cp.style.display !== "flex" && tourI < 0 && !dr && mode === "idle") {
          if (Date.now() - lastAct > 25000) { mode = "sleep"; S("sleep"); say("Zzz…", 2000); }
          else if (calm) { if (Math.random() < .3) say(pick(tips)); }
          else {
            var r = Math.random();
            if (r < .35) walkTo(Math.random() * (W - BW));
            else if (r < .5) act("wave", 1800);
            else if (r < .7) { act("jump", 600); say(pick(tips)); }
            else if (r < .8) { walkTo(W - BW); pend = true; }
            else say(pick(tips));
          }
        }
        think();
      });
    }
    think();
    function wake() { lastAct = Date.now(); if (mode === "sleep") act("jump", 600); }
    addEventListener("scroll", wake, { passive: true });
    addEventListener("pointerdown", wake, { passive: true });
    addEventListener("resize", function () { W = innerWidth; H = innerHeight; x = Math.min(x, Math.max(0, W - BW)); });

    c.addEventListener("pointerdown", function (e) { dr = { px: e.clientX, py: e.clientY, ox: x, oy: y, m: false }; c.setPointerCapture(e.pointerId); });
    c.addEventListener("pointermove", function (e) {
      if (!dr) return;
      var dx = e.clientX - dr.px, dy = e.clientY - dr.py;
      if (!dr.m && Math.hypot(dx, dy) > 8) { dr.m = true; mode = "drag"; S("drag"); hush(); pend = false; }
      if (dr.m) { x = Math.max(0, Math.min(W - BW, dr.ox + dx)); y = Math.max(0, Math.min(H - BH - 16, dr.oy - dy)); }
    });
    function up(e) {
      if (!dr) return;
      var m = dr.m; dr = null;
      if (m) { if (y > 0) dropFrom(y, function () { dizzy(1800); }); else idle(); }
      else if (e.type === "pointerup") openChat();
    }
    c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    c.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openChat(); } });

    function nrm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
    function hh(t) { return String(t).replace(/^0/, ""); }
    function mx() { var p = new Date().toLocaleString("sv-SE", { timeZone: "America/Mexico_City" }); return [p.slice(0, 10), p.slice(11, 16)]; }
    function dn(d) { var r = d; if (typeof DAYS !== "undefined") DAYS.forEach(function (e) { if (e[0] === d) r = e[1] + " " + e[2] + " feb"; }); return r; }
    function hr(s) { return typeof hora === "function" ? hora(s) : (s.from || "Por confirmar"); }
    function ln(s) { return "• " + dn(s.day) + ", " + hr(s) + ": " + s.title + (s.speaker ? " — " + s.speaker : "") + (s.place ? " (" + s.place + ")" : ""); }
    function lista(a) { var o = a.slice(0, 4).map(ln).join("\n"); if (a.length > 4) o += "\n…y " + (a.length - 4) + " más en «Arma tu horario»."; return o; }
    function ses() { return (typeof SCHEDULE !== "undefined" ? SCHEDULE : []).filter(function (s) { return s.day; }).sort(function (a, b) { return (a.day + (a.from || "99")) < (b.day + (b.from || "99")) ? -1 : 1; }); }
    function dias() { return Math.ceil((START - Date.now()) / 864e5); }
    function sig() {
      var n = mx(), d = n[0], t = n[1], cur = null, nx = null, k = dias(), o = "";
      ses().forEach(function (s) { if (!s.from) return; if (s.day === d && s.from <= t && t < s.to) cur = s; else if (!nx && s.day + s.from > d + t) nx = s; });
      if (k > 0) o = "El congreso empieza el 8 de febrero: faltan " + k + " días. ";
      if (cur) o += "Ahora: " + cur.title + " (" + hr(cur) + "). ";
      if (nx) o += "Lo que sigue: " + nx.title + " — " + dn(nx.day) + ", " + hh(nx.from) + " h" + (nx.place ? " · " + nx.place : "") + ".";
      else if (!cur && k <= 0) o += "El congreso ya terminó. ¡Gracias por venir!";
      return o || "Aún no tengo sesiones en el programa.";
    }
    var TIPOS = [["taller", "Taller"], ["conferenc", "Conferencia"], ["ponenc", "Conferencia"], ["feria", "Feria"], ["empleo", "Feria"], ["ceremon", "Ceremonia"]];
    var STOP = "que hay los las del con donde cuando hora sobre para una como quien hoy dia dias sesion sesiones congreso actuaria favor quiero saber alguna algun habra esta este tiene tienen".split(" ");
    function buscar(n) {
      var w = n.split(/[^a-z0-9]+/).filter(function (x) { return x.length > 2 && STOP.indexOf(x) < 0; });
      if (!w.length) return [];
      return ses().map(function (s) {
        var h = nrm([s.title, s.speaker, s.cat, s.place, s.type, s.note].join(" ").replace(/<[^>]+>/g, " ")), p = 0;
        w.forEach(function (k) { if (h.indexOf(k) >= 0) p++; });
        return { s: s, p: p };
      }).filter(function (r) { return r.p > 0; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 6).map(function (r) { return r.s; });
    }
    function reply(q) {
      var n = nrm(q), i, a, r, k;
      if (/\b(hola|buenas|hey|que tal)\b/.test(n)) return "¡Hola! 💙 Pregúntame por sesiones, ponentes, talleres o lugares. También puedo darte un recorrido.";
      if (/gracias/.test(n)) return "¡Con gusto! Aquí sigo por si ocupas algo.";
      if (/recorrido|tour|guia|ayuda|como funciona/.test(n)) { setTimeout(startTour, 300); return "¡Vamos! Sígueme 🐾"; }
      if (/que sigue|ahora|siguiente|ahorita/.test(n)) return sig();
      if (/\bhoy\b/.test(n)) { a = ses().filter(function (s) { return s.day === mx()[0]; }); return a.length ? "Hoy:\n" + lista(a) : "Hoy no tengo sesiones en el programa."; }
      if (/cuando|fecha|faltan|falta/.test(n)) { k = dias(); return "El congreso es del 8 al 12 de febrero de 2027." + (k > 0 ? " Faltan " + k + " días." : ""); }
      for (i = 0; i < TIPOS.length; i++) {
        if (n.indexOf(TIPOS[i][0]) >= 0) {
          a = ses().filter(function (s) { return s.type === TIPOS[i][1]; });
          if (a.length) return lista(a) + (TIPOS[i][1] === "Feria" ? "\n¿Representas a una empresa? Hay un formulario en la sección de la feria (antes del 1 de febrero)." : "");
        }
      }
      r = buscar(n); if (r.length) return lista(r);
      if (/donde|lugar|sede|ubicacion|llegar|salon|direccion/.test(n)) return "Es en la Facultad de Ciencias, Ciudad Universitaria, CDMX. El salón de cada sesión aparece en el horario cuando está confirmado.";
      if (/inscri|costo|precio|registro|boleto/.test(n)) return "La información de inscripciones aparecerá pronto, al final de la página.";
      if (/historia|1947|80 anos|aniversario|linea/.test(n)) return "El 13 de febrero de 1947 se aprobó en la UNAM el primer plan de estudios de Actuaría. Toca el centro del anillo para ver la línea del tiempo.";
      if (/horario|agenda|empalm/.test(n)) return "Baja a «Arma tu horario», toca Agregar en lo que quieras ver y te aviso si dos sesiones se empalman. También puedes descargarlo como imagen.";
      if (/credencial|gafete/.test(n)) return "Cerca del final de la página está «Crear mi credencial»: subes tu foto, pones tu nombre y listo.";
      if (/comer|comida|estacion|wifi|bano/.test(n)) return "Eso todavía no lo tengo. En cuanto el comité lo confirme, lo agrego.";
      return "Mmm, esa no me la sé todavía 🤔 Prueba con: ¿Qué sigue?, ¿Qué hay hoy?, talleres, el nombre de un ponente o «Recorrido».";
    }
    var M = $("basm");
    function add(w, t) { var d = document.createElement("div"); d.className = w; d.textContent = t; M.appendChild(d); M.scrollTop = M.scrollHeight; }
    function ask(q) { add("u", q); after(350, function () { var a; try { a = reply(q); } catch (e) { a = "Uy, me enredé 🙈 Intenta de nuevo."; } add("b", a); }); }
    ["¿Qué sigue?", "¿Qué hay hoy?", "Talleres", "Conferencias", "Recorrido"].forEach(function (t) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = function () { ask(t); }; $("basc").appendChild(b);
    });
    $("basf").onsubmit = function (e) { e.preventDefault(); var i = $("basi"), v = i.value.trim(); if (!v) return; i.value = ""; ask(v); };
    var greeted = false;
    function openChat() {
      hush(); pend = false; cp.style.display = "flex"; c.style.display = "none";
      if (!greeted) { greeted = true; add("b", "¡Hola! Soy Basalto, tu guía en el Congreso de Actuaría ✨ Pregúntame por horarios, ponentes o talleres, o toca «Recorrido» y te llevo de la mano."); }
    }
    function closeChat() { cp.style.display = "none"; c.style.display = "block"; act("wave", 1200); }
    $("basq").onclick = closeChat;
    addEventListener("keydown", function (e) { if (e.key === "Escape" && cp.style.display === "flex") closeChat(); });

    var TOUR = window.CACO_TOUR || [
      { sel: "#cdbox", t: "Aquí corre la cuenta regresiva hasta el 8 de febrero." },
      { sel: "#ring", t: "Toca cada parte del anillo para ver horarios. Y si tocas el centro, viajas por 80 años de historia de Actuaría." },
      { sel: "#sch", t: "Aquí armas tu horario. Te aviso si dos sesiones se empalman." },
      { sel: "#imgsch", t: "Con este botón descargas tu horario como imagen para tus historias." },
      { sel: "#credbox", t: "Aquí creas tu credencial con tu foto y tu nombre." },
      { sel: "#share", t: "Y aquí compartes el congreso con tus compañeros." }];
    function clearHl() { if (hlEl) { hlEl.style.outline = ""; hlEl.style.outlineOffset = ""; hlEl = null; } }
    function visible(e) { return !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length)); }
    function startTour() { closeChat(); c.classList.add("gg"); tourI = -1; stepTour(); }
    function stepTour() {
      clearHl(); tourI++;
      var el = null;
      while (tourI < TOUR.length) { el = document.querySelector(TOUR[tourI].sel); if (visible(el)) break; tourI++; }
      if (tourI >= TOUR.length) { tourI = -1; c.classList.remove("gg"); act("jump", 600); say("¡Eso es todo! Tócame si necesitas algo más 💙", 3500); return; }
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.style.outline = "3px solid #00B5B8"; el.style.outlineOffset = "6px"; hlEl = el;
      act("wave", 1500); say(TOUR[tourI].t + " (toca aquí para seguir)", 0);
    }
    bub.onclick = function () { if (tourI >= 0) stepTour(); else hush(); };

    put();
    after(1200, function () { say("¡Hola! Soy Basalto, tu guía del congreso 💙 Tócame y te ayudo.", 4500); act("wave", 1800); });
  }

  /* INTENTA CARGAR basalto.js PRIMERO */
  if (window.__basalto || document.querySelector("script[data-basalto]")) return;
  var src = CFG.BASALTO_JS || "basalto.js";
  var s = document.createElement("script");
  s.src = src;
  s.defer = true;
  s.setAttribute("data-basalto", "1");
  s.onerror = iniciarRespaldo;
  document.body.appendChild(s);

  /* SEGURO EXTRA: SI EN 2.5 s NO ARRANCÓ basalto.js, ENTRA EL RESPALDO */
  setTimeout(function () {
    if (!window.__basalto) iniciarRespaldo();
  }, 2500);
});

   /* =====================================================================
   MÓDULO 7 · MAPA DE RAMOS DE INTERÉS
   CARGA mapa-ramos.js (PUNTOS DE COLOR POR PERSONA, AGRUPADOS POR RAMO).
   ===================================================================== */
mod(7, function () {
  var s = document.createElement("script");
  s.src = "mapa-ramos.js"; s.async = true;
  document.body.appendChild(s);
});
   
})();
