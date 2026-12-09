/* =====================================================================
   MAPA DE RAMOS · "¿CUÁL ES TU RAMO DE INTERÉS?" · CONGRESO DE ACTUARÍA
   ARCHIVO: mapa-ramos.js  (SE CARGA SOLO DESDE congreso-modulos.js)
   CADA PERSONA ES UN PUNTO DE COLOR (SEUDÓNIMO); LOS PUNTOS SE JUNTAN POR RAMO.

   ÍNDICE:
     MÓDULO 1 · ENLACES (AQUÍ VAN LOS 5 DATOS DEL FORMULARIO)
     MÓDULO 2 · RAMOS Y COLORES (EDITA LA LISTA AQUÍ)
     MÓDULO 3 · ESTILOS
     MÓDULO 4 · PANTALLA (NOMBRE, BOTONES DE RAMO Y MAPA)
     MÓDULO 5 · ENVIAR Y LEER VOTOS
   ===================================================================== */
(function () {
"use strict";
if (window.__mapa) return;
window.__mapa = 1;
function $(i) { return document.getElementById(i); }

/* =====================================================================
   MÓDULO 1 · ENLACES
   ===================================================================== */
/* ###################################################################
   ###                                                             ###
   ###      R E E M P L A Z A   P O R   E L   E N L A C E          ###
   ###      (SON 5 DATOS; ABAJO ESTÁ EXPLICADO DE DÓNDE SALEN)      ###
   ###                                                             ###
   ################################################################### */
var FORM_ACCION    = "REEMPLAZA POR EL ENLACE";   /* ...docs.google.com/forms/d/e/XXXX/formResponse */
var ENTRY_ID       = "REEMPLAZA POR EL ENLACE";   /* ej. entry.1111111111  (pregunta ID) */
var ENTRY_NOMBRE   = "REEMPLAZA POR EL ENLACE";   /* ej. entry.2222222222  (pregunta Nombre o seudónimo) */
var ENTRY_RAMO     = "REEMPLAZA POR EL ENLACE";   /* ej. entry.3333333333  (pregunta Ramo) */
var RESPUESTAS_CSV = "REEMPLAZA POR EL ENLACE";   /* HOJA DE RESPUESTAS PUBLICADA COMO CSV */
var LISTO = [FORM_ACCION, ENTRY_ID, ENTRY_NOMBRE, ENTRY_RAMO, RESPUESTAS_CSV].every(function (v) { return v && !/REEMPLAZA/i.test(v); });

/* =====================================================================
   MÓDULO 2 · RAMOS Y COLORES  [NOMBRE, COLOR]
   (SI CAMBIAS UN NOMBRE, CAMBIA IGUAL LAS RESPUESTAS VIEJAS DE LA HOJA)
   ===================================================================== */
var RAMOS = [["Vida", "#0B1F44"], ["Daños", "#C9A24B"], ["Salud", "#00B5B8"], ["Pensiones", "#6D28D9"], ["Finanzas", "#16A34A"], ["Riesgos", "#DC2626"],
  ["Datos", "#2563EB"], ["Reaseguro", "#EA580C"], ["Demografía", "#DB2777"], ["Regulación", "#475569"], ["Consultoría", "#A16207"], ["Docencia", "#65A30D"]];
var COLS = 3, CW = 120, RH = 125;   /* DISTRIBUCIÓN DEL MAPA: 3 COLUMNAS */

/* =====================================================================
   MÓDULO 3 · ESTILOS
   ===================================================================== */
var st = document.createElement("style");
st.textContent = `
.mapa{margin:34px 0 0}
.mapa input{width:100%;font:inherit;padding:12px 14px;border:1.5px solid rgba(11,31,68,.25);border-radius:12px;background:#fff;color:var(--navy,#0B1F44);margin:6px 0 12px}
.mapa .chips{display:flex;flex-wrap:wrap;gap:8px}
.mapa .chips button{display:flex;align-items:center;gap:7px;font:600 .88rem Inter,system-ui,sans-serif;padding:9px 13px;background:#fff;color:var(--navy,#0B1F44);border:1.5px solid rgba(11,31,68,.25)}
.mapa .chips button i{width:12px;height:12px;border-radius:50%;display:inline-block}
.mapa .chips button.on{background:var(--navy,#0B1F44);color:#fff;border-color:var(--navy,#0B1F44)}
.mapa svg{width:100%;display:block;margin:14px 0 0;background:#fff;border-radius:16px;box-shadow:0 1px 0 rgba(11,31,68,.08)}
.mapa svg circle{transition:r .4s,opacity .4s}
.mapa .nota{font-size:.9rem;color:var(--slate,#475569);min-height:1.4em;margin:8px 0 0}
.mapa .lab{font:700 9.5px Inter,system-ui,sans-serif;text-anchor:middle;fill:#0B1F44}
.mapa .cnt{font:600 9px Inter,system-ui,sans-serif;text-anchor:middle;fill:#475569}`;
document.head.appendChild(st);

/* =====================================================================
   MÓDULO 4 · PANTALLA
   ===================================================================== */
var KEY = "act80-mapa", yo = null, filas = [], lock = false;
try { yo = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
if (!yo || !yo.id) yo = { id: "u" + Math.random().toString(36).slice(2, 10), name: "", ramo: "" };
function guarda() { try { localStorage.setItem(KEY, JSON.stringify(yo)); } catch (e) {} }
function limpia(v) { return String(v || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 18); }
function nrm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim(); }

var ref = $("credbox") || ($("share") && $("share").parentNode);
if (!ref) return;
var sec = document.createElement("section");
sec.id = "mapabox"; sec.className = "mapa";
sec.innerHTML = '<h2>¿Cuál es tu ramo de interés?</h2><p class="sub">Escribe tu nombre o un seudónimo, elige tu ramo y aparecerá tu puntito junto al de los demás.</p>'
  + '<input id="mpn" maxlength="18" placeholder="Tu nombre o seudónimo" autocomplete="off"><div class="chips" id="mpc"></div>'
  + '<svg id="mpm" viewBox="0 0 ' + COLS * CW + " " + Math.ceil(RAMOS.length / COLS) * RH + '" role="img" aria-label="Mapa de ramos de interés"></svg><p class="nota" id="mpt" aria-live="polite"></p>'
  + (LISTO ? "" : '<p class="nota"><i>Modo demostración: por ahora solo tú ves tu punto.</i></p>');
ref.parentNode.insertBefore(sec, ref);
$("mpn").value = yo.name;
$("mpc").innerHTML = RAMOS.map(function (r) { return '<button type="button" class="vota" data-r="' + r[0] + '"><i style="background:' + r[1] + '"></i>' + r[0] + "</button>"; }).join("");

function dibuja() {
  var lista = filas.filter(function (f) { return f.id !== yo.id; });
  if (yo.ramo) lista.push({ id: yo.id, name: yo.name || "Anónimo", ramo: yo.ramo });
  var g = {}, mx = 1;
  RAMOS.forEach(function (r) { g[r[0]] = []; });
  lista.forEach(function (f) { if (g[f.ramo]) g[f.ramo].push(f); });
  RAMOS.forEach(function (r) { mx = Math.max(mx, g[r[0]].length); });
  var rad = Math.min(6, 24 / Math.sqrt(mx)), h = "";
  RAMOS.forEach(function (r, k) {
    var cx = (k % COLS) * CW + CW / 2, cy = Math.floor(k / COLS) * RH + 52, a = g[r[0]];
    a.forEach(function (f, i) {
      var ang = i * 2.399963, d = rad * 1.9 * Math.sqrt(i + .5), me = f.id === yo.id;
      h += '<circle cx="' + (cx + Math.cos(ang) * d).toFixed(1) + '" cy="' + (cy + Math.sin(ang) * d).toFixed(1) + '" r="' + (me ? rad + 1.5 : rad).toFixed(1) + '" fill="' + r[1] + '"'
        + (me ? ' stroke="#0B1F44" stroke-width="2"' : ' opacity=".9"') + ' data-t="' + (me ? "Tú · " : "") + f.name.replace(/"/g, "") + " · " + r[0] + '"><title>' + f.name + "</title></circle>";
    });
    h += '<text class="lab" x="' + cx + '" y="' + (cy + 66) + '">' + r[0] + '</text><text class="cnt" x="' + cx + '" y="' + (cy + 78) + '">' + a.length + (a.length === 1 ? " persona" : " personas") + "</text>";
  });
  $("mpm").innerHTML = h;
  Array.prototype.forEach.call($("mpc").children, function (b) { b.classList.toggle("on", b.dataset.r === yo.ramo); });
}
$("mpm").addEventListener("click", function (e) { var t = e.target.dataset && e.target.dataset.t; if (t) $("mpt").textContent = t; });

/* =====================================================================
   MÓDULO 5 · ENVIAR Y LEER VOTOS (FORMULARIO DE GOOGLE ↔ HOJA PUBLICADA)
   ===================================================================== */
function csv(t) {
  var r = [], row = [], f = "", q = false, i, c;
  t = t.replace(/^\uFEFF/, "");
  for (i = 0; i < t.length; i++) {
    c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(f); f = ""; r.push(row); row = []; }
    else f += c;
  }
  if (f !== "" || row.length) { row.push(f); r.push(row); }
  return r;
}
function lee(t) {   /* ÚLTIMO VOTO DE CADA ID; IGNORA RAMOS QUE NO EXISTEN */
  var r = csv(t), h = (r[0] || []).map(nrm), ii = 1, ni = 2, ri = 3, out = {}, ok = {};
  h.forEach(function (x, i) { if (/^id/.test(x)) ii = i; else if (/nombre|seudonimo|apodo/.test(x)) ni = i; else if (/ramo/.test(x)) ri = i; });
  RAMOS.forEach(function (x) { ok[nrm(x[0])] = x[0]; });
  r.slice(1).forEach(function (f) { var id = (f[ii] || "").trim(), ra = ok[nrm(f[ri])]; if (id && ra) out[id] = { id: id, name: limpia(f[ni]) || "Anónimo", ramo: ra }; });
  return Object.keys(out).map(function (k) { return out[k]; });
}
function carga() {
  if (!LISTO || document.hidden) return;
  fetch(RESPUESTAS_CSV, { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.text(); })
    .then(function (t) { filas = lee(t); dibuja(); }).catch(function () {});
}
function vota(ramo) {
  if (lock) return;
  var n = limpia($("mpn").value) || "Anónimo";
  lock = true; setTimeout(function () { lock = false; }, 1500);
  yo.name = n; yo.ramo = ramo; guarda(); dibuja();
  $("mpt").textContent = "¡Listo, " + n + "! Tu punto está en «" + ramo + "». Toca otro ramo si quieres cambiarlo.";
  if (!LISTO) return;
  var b = {}; b[ENTRY_ID] = yo.id; b[ENTRY_NOMBRE] = n; b[ENTRY_RAMO] = ramo;
  fetch(FORM_ACCION, { method: "POST", mode: "no-cors", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(b).toString() })
    .then(function () { setTimeout(carga, 4000); }).catch(function () { $("mpt").textContent = "No se pudo enviar. Revisa tu internet e inténtalo otra vez."; });
}
$("mpc").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) vota(b.dataset.r); });
dibuja(); carga();
setInterval(carga, 60000);
})();
