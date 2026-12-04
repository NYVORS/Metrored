// ============================================================
// Redmetro Rioverde en vivo - prototipo con DATOS SIMULADOS
// - Paradas segun el mapa publico de la SCT (Zona Media), posiciones verificadas.
// - La linea sigue las calles (OSRM) cuando hay internet.
// - L2: minutos reales entre paradas medidos en un recorrido (salida 7:40 de Llanitos).
// - L1: se estima con la velocidad promedio real de L2. Frecuencia de 20 min.
// - EN LINEA: cuando alguien confirma "ya llego" el reporte se guarda en Firebase (coleccion "reportes")
//   y todos los telefonos ajustan los camiones simulados con el ultimo reporte de cada linea.
// - HORARIO DE SERVICIO: de 6:00 a 21:00 (hora de Rioverde). La simulacion arranca a las 6:00 con el primer
//   camion saliendo de la base; fuera de ese horario la app muestra "Fuera de servicio".
// ============================================================

// ---------- Seguridad: solo HTTPS ----------
// Si alguien abre la pagina por http:// se redirige a https:// (localhost y la app Android quedan fuera).
if (location.protocol === 'http:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) location.replace('https:' + location.href.substring(location.protocol.length));
// Escapa texto antes de meterlo en innerHTML.
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const LINES = [
  {
    id: 'L1', short: 'L1', name: 'Rioverde \u2013 Ciudad Fern\u00e1ndez', color: '#2fbf5b',
    stops: [
      { n: 'Abasolo' }, { n: 'El Refugio' }, { n: 'Media Luna' }, { n: 'Cobach 05' }, { n: 'Walmart' },
      { n: 'Blvd. Ferrocarrilero', tr: true }, { n: 'Morelos', tr: true }, { n: 'Insurgentes' }, { n: 'Fiscal\u00eda' },
    ],
  },
  {
    id: 'L2', short: 'L2', name: 'Eje Norte \u2013 Sur', color: '#0a6b3d',
    stops: [
      { n: 'Llanitos' }, { n: 'Centenario' }, { n: 'Mariano Matamoros' }, { n: 'Soriana' }, { n: 'Blvd. Ferrocarrilero', tr: true },
      { n: 'Jacarandas' }, { n: 'Morelos', tr: true }, { n: 'Hospital Regional' }, { n: 'Justo Sierra' }, { n: 'Puente Corona' },
      { n: 'Secundaria T\u00e9cnica 74' }, { n: 'Universidad Aut\u00f3noma Zona Media' }, { n: 'CECADEE Sur-Norte' },
      { n: 'Servicios Municipales' }, { n: 'Instituto Tecnol\u00f3gico Superior' },
    ],
  },
];

// Posiciones verificadas (mismo orden que las paradas de cada linea).
const FIXED = {
  L1: [[21.945963,-100.052648],[21.940996,-100.041009],[21.93657,-100.029058],[21.933656,-100.021822],[21.927224,-100.006227],[21.925299,-100.002042],[21.923058,-99.994077],[21.922128,-99.979951],[21.919731,-99.956552]],
  L2: [[21.949435,-100.00534],[21.940203,-100.003805],[21.936069,-100.003217],[21.930784,-100.002457],[21.925393,-100.002022],[21.923486,-99.998776],[21.92308,-99.994591],[21.919392,-99.992395],[21.916763,-99.989755],[21.914682,-99.987805],[21.90707,-99.984188],[21.899703,-99.982242],[21.89684,-99.98085],[21.894028,-99.980102],[21.887858,-99.978007]],
};
LINES.forEach(l => l.stops.forEach((s, i) => { [s.lat, s.lng] = FIXED[l.id][i]; }));

// ---------- Parametros del servicio ----------
const NBUSES = 4;          // siempre 4 camiones por linea
const DWELL = 17;          // espera en cada base: de 15 a 20 min (se usa el promedio)
const STOP_WAIT = 1;       // min maximo que el camion se queda detenido en cada parada (el icono se queda en la parada y "se encuentra en la estacion")
// Tiempo detenido en una parada: STOP_WAIT como maximo, pero nunca mas de la mitad del tramo hasta la siguiente
// ni tanto que el camion tenga que superar VMAX_M_MIN (45 km/h, cerca de la maxima registrada en Strava) para llegar a la hora observada.
const VMAX_M_MIN = 750;
const dwellOf = (span, meters) => Math.max(0, Math.min(STOP_WAIT, 0.5 * span, span - meters / VMAX_M_MIN));
// Detencion en la parada i, sentido d (0 ida, 1 regreso), segun el tramo que sigue.
function segDwell(ln, d, i) {
  if (d === 0) return i < ln.stops.length - 1 ? dwellOf(ln.stops[i + 1].t - ln.stops[i].t, ln.stopD[i + 1] - ln.stopD[i]) : 0;
  return i > 0 ? dwellOf(ln.stops[i - 1].rt - ln.stops[i].rt, ln.stopD[i] - ln.stopD[i - 1]) : 0;
}
const ROAD_FACTOR = 1.04;  // si la linea es recta, se estima la distancia por calles
// Minutos reales desde la salida (por parada, en el orden de LINES). Medido con cronometro + Strava.
// L2: Llanitos 7:40 -> Tecnologico 8:12 = 32 min. Centenario es interpolado (no se midio). Morelos = zona de transferencia (7:57).
const REAL_T = { L2: [0, 4, 5, 10, 12, 15, 17, 19, 21, 23, 26, 28, 30, 31, 32] };
// Tiempos manuales recientes, independientes por sentido. rt: minutos desde Tecnologico hacia Llanitos.
const REAL_T_REV = { L2: [43, 38, 34, 30, 28, 24, 22, 18, 16, 14, 9, 6, 5, 3, 0] }; // Correos se aproxima a Matamoros en el listado de paradas
// ---------- Actualizaciones (aviso dentro de la app) ----------
// Sube APP_VERSION en cada release de GitHub (mismo numero que la etiqueta del release, ej. v3.2.0).
// UPDATE_REPO = 'usuario/repositorio' (publico). Si queda vacio, no se busca nada.
const APP_VERSION = '3.2.0', UPDATE_REPO = 'lalexdc14-dotcom/Metrored', VER_KEY = 'mr_appver_v1';
let SPEED = 300;           // m/min (se recalcula con la calibracion)

// ---------- Horario de servicio ----------
// El servicio va de 6:00 a 21:00, hora de Rioverde (America/Mexico_City), sin importar la zona horaria del telefono.
// svcMin(ms) = minutos transcurridos desde las 6:00 de ese dia (negativo antes de abrir, >= SERVICE_LEN despues de cerrar).
const SERVICE_START = 6 * 60, SERVICE_END = 21 * 60, SERVICE_LEN = SERVICE_END - SERVICE_START;
let SVC_FMT = null;
try { SVC_FMT = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }); } catch (e) {}
function svcMin(ms) {
  let h, m, s;
  if (SVC_FMT) {
    const p = SVC_FMT.formatToParts(new Date(ms)), g = t => +p.find(x => x.type === t).value;
    h = g('hour') % 24; m = g('minute'); s = g('second');
  } else { const d = new Date(ms); h = d.getHours(); m = d.getMinutes(); s = d.getSeconds(); }
  return h * 60 + m + s / 60 + (ms % 1000) / 60000 - SERVICE_START;
}
function svc(ms) { const sm = svcMin(ms || Date.now()); return { sm, on: sm >= 0 && sm < SERVICE_LEN }; }
function serviceNote() {
  const sv = svc();
  if (sv.on) return 'Servicio de 6:00 a 21:00.';
  if (sv.sm < 0) {
    const m = Math.ceil(-sv.sm), h = Math.floor(m / 60);
    return 'Fuera de servicio. El MetroRed inicia a las 6:00 (en ' + (h ? h + ' h ' : '') + (m % 60) + ' min).';
  }
  return 'Fuera de servicio. El servicio termin\u00f3 a las 21:00 y reinicia ma\u00f1ana a las 6:00.';
}
// Fase del ciclo de un camion a partir de los minutos de servicio que lleva (p). Antes de salir espera en la base de
// salida (hasta DWELL min antes); si falta mas, todavia no esta en la calle (null).
function phaseOf(ln, p) {
  if (p >= 0) return p % ln.cycle;
  if (-p <= ln.dwell) return ln.cycle + p;
  return null;
}

const STORE_KEY = 'mr_stops_v4', ROUTE_KEY = 'mr_route_v4_', FAV_KEY = 'mr_fav_v1', REP_KEY = 'mr_rep_v1';
// Ultimo reporte "ya llego" de cada linea: { li, i, d, left, ts(ms), uid }. Viene de este telefono o de otros usuarios.
// De el se calcula el ajuste de reloj de la linea (ver busOffsets).
let reports = {};
let arrivalObservations = []; // observaciones comunitarias de llegada (UTC ms); no alteran la simulacion hasta validar la correspondencia de paradas

// ---------- Configuracion de Firebase (la llave web no es secreta: la protegen las reglas de Firestore) ----------
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDY00NX6OrZuAPwcpkErvNKnYAUdlL55Xg',
  authDomain: 'red-metro-zona-media-3b465.firebaseapp.com',
  projectId: 'red-metro-zona-media-3b465',
  storageBucket: 'red-metro-zona-media-3b465.firebasestorage.app',
  messagingSenderId: '261718523009',
  appId: '1:261718523009:web:b581286040530afabc6180',
};
const FB_CDN = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-';
const STALE_MIN = 20;      // despues de estos minutos el reporte se muestra como "estimado"
let lineIdx = 0, dir = 0, selStop = null, editMode = false, viewIdx = 0, schedStop = 0;
let trip = { a: 0, b: 0 }, fav = null;
const state = { map: null, buses: [], markers: {}, stopMarkers: [], poly: null };

// ---------- Utilidades ----------
const fmtTime = d => d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
const inMin = m => fmtTime(new Date(Date.now() + m * 60000));
const km = m => (m / 1000).toFixed(1);
const mins = m => Math.round(m);

// ---------- Posiciones guardadas por el editor ----------
function loadOverrides() {
  try {
    const o = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    LINES.forEach(l => {
      if (o[l.id] && o[l.id].length === l.stops.length) l.stops.forEach((s, i) => { s.lat = o[l.id][i][0]; s.lng = o[l.id][i][1]; });
    });
  } catch (e) {}
}
function saveOverrides() {
  try {
    const o = {};
    LINES.forEach(l => o[l.id] = l.stops.map(s => [+s.lat.toFixed(6), +s.lng.toFixed(6)]));
    localStorage.setItem(STORE_KEY, JSON.stringify(o));
  } catch (e) {}
}

// ---------- Geometria de la ruta ----------
function dist(a, b) {
  const dx = (b[1] - a[1]) * Math.cos(a[0] * Math.PI / 180), dy = b[0] - a[0];
  return Math.sqrt(dx * dx + dy * dy) * 111320;
}
function setGeom(ln, geom, road) {
  ln.geom = geom;
  ln.k = road ? 1 : ROAD_FACTOR;
  ln.cum = [0];
  for (let i = 1; i < geom.length; i++) ln.cum.push(ln.cum[i - 1] + dist(geom[i - 1], geom[i]));
  ln.geomR = offsetGeom(geom, 12);   // carril de regreso: paralelo a la ruta de ida, 12 m a la izquierda del sentido de ida
  ln.stopD = projectStops(ln);
  recalcTimes();
}
// Linea paralela desplazada "m" metros a la izquierda del sentido de la ruta (mismo numero de vertices que la ruta original).
function offsetGeom(g, m) {
  return g.map((p, i) => {
    const a = g[Math.max(0, i - 1)], b = g[Math.min(g.length - 1, i + 1)], cl = Math.cos(p[0] * Math.PI / 180);
    const dx = (b[1] - a[1]) * cl, dy = b[0] - a[0], L = Math.sqrt(dx * dx + dy * dy);
    if (!L) return p;
    return [p[0] + (dx / L) * m / 111320, p[1] + (-dy / L) * m / (111320 * cl)];
  });
}
// Ubica cada parada sobre la ruta (distancia acumulada en m). Proyecta la parada sobre cada tramo y elige,
// por programacion dinamica, la combinacion de menor desvio que respete el orden de las paradas.
// Asi una parada nunca "salta" a un punto posterior de la ruta ni deja tramos de longitud 0 (camion congelado).
function projectStops(ln) {
  const g = ln.geom, n = g.length - 1, S = ln.stops.length;
  if (n < 1) return ln.stops.map(() => 0);
  const cand = ln.stops.map(s => {
    const arr = new Array(n);
    for (let j = 0; j < n; j++) {
      const a = g[j], b = g[j + 1], cl = Math.cos(a[0] * Math.PI / 180);
      const bx = (b[1] - a[1]) * cl, by = b[0] - a[0], px = (s.lng - a[1]) * cl, py = s.lat - a[0];
      const L2 = bx * bx + by * by;
      const t = L2 ? Math.max(0, Math.min(1, (px * bx + py * by) / L2)) : 0;
      const dx = px - t * bx, dy = py - t * by;
      arr[j] = { off: Math.sqrt(dx * dx + dy * dy) * 111320, along: ln.cum[j] + t * (ln.cum[j + 1] - ln.cum[j]) };
    }
    return arr;
  });
  const f = [], from = [];
  for (let s = 0; s < S; s++) {
    f.push(new Float64Array(n)); from.push(new Int32Array(n));
    let bv = Infinity, bj = 0;
    for (let j = 0; j < n; j++) {
      if (s === 0) { f[s][j] = cand[s][j].off; continue; }
      if (f[s - 1][j] < bv) { bv = f[s - 1][j]; bj = j; }
      f[s][j] = bv + cand[s][j].off; from[s][j] = bj;
    }
  }
  let j = 0;
  for (let k = 1; k < n; k++) if (f[S - 1][k] < f[S - 1][j]) j = k;
  const out = new Array(S);
  for (let s = S - 1; s >= 0; s--) { out[s] = cand[s][j].along; if (s > 0) j = from[s][j]; }
  for (let s = 1; s < S; s++) if (out[s] < out[s - 1]) out[s] = out[s - 1];
  return out;
}
const straightGeom = ln => ln.stops.map(s => [s.lat, s.lng]);

// Recalcula velocidad, tiempos entre paradas y numero de camiones.
function recalcTimes() {
  if (!LINES.every(l => l.stopD)) return;
  const c = LINES.find(l => REAL_T[l.id]);
  const rt = REAL_T[c.id];
  SPEED = c.stopD[c.stops.length - 1] * c.k / rt[rt.length - 1]; // m/min promedio real (con paradas)
  LINES.forEach(l => {
    l.real = REAL_T[l.id] || null;
    l.realRev = REAL_T_REV[l.id] || null;
    l.stops.forEach((s, i) => { s.d = l.stopD[i] * l.k; s.t = l.real ? l.real[i] : s.d / SPEED; });
    const lastT = l.stops[l.stops.length - 1].t;   // primero todos los t, despues los rt (antes salia NaN / desfasado en L1)
    l.stops.forEach((s, i) => { s.rt = l.realRev ? l.realRev[i] : (lastT - s.t); });
    const last = l.stops.length - 1;
    l.T0 = l.stops[last].t;                 // Llanitos -> Tecnologico
    l.T1 = l.realRev ? l.realRev[0] : l.T0; // Tecnologico -> Llanitos
    l.T = l.T0;                             // compatibilidad: tiempo de ida
    l.km = l.stops[last].d / 1000;
    l.nBuses = NBUSES; l.dwell = DWELL;
    l.cycle = l.T0 + DWELL + l.T1 + DWELL;
    l.headway = l.cycle / NBUSES;
  });
}

async function loadRoute(ln) {
  const sig = ln.stops.map(s => s.lat.toFixed(5) + ',' + s.lng.toFixed(5)).join(';');
  try {
    const c = JSON.parse(localStorage.getItem(ROUTE_KEY + ln.id) || 'null');
    if (c && c.sig === sig) { setGeom(ln, c.geom, true); return; }
  } catch (e) {}
  setGeom(ln, straightGeom(ln), false);
  try {
    const coords = ln.stops.map(s => s.lng + ',' + s.lat).join(';');
    const r = await fetch('https://router.project-osrm.org/route/v1/driving/' + coords + '?overview=full&geometries=geojson');
    const j = await r.json();
    if (j.routes && j.routes[0]) {
      const geom = j.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
      setGeom(ln, geom, true);
      try { localStorage.setItem(ROUTE_KEY + ln.id, JSON.stringify({ sig, geom })); } catch (e) {}
      if (LINES[lineIdx] === ln) drawStatic();
      refresh(); renderView();
    }
  } catch (e) { /* sin internet: queda la linea recta con el factor de calles */ }
}

function pointAt(ln, d, rev) {
  const g = rev ? ln.geomR : ln.geom, c = ln.cum;
  if (d <= 0) return g[0];
  for (let i = 1; i < g.length; i++) {
    if (d <= c[i]) {
      const f = (d - c[i - 1]) / ((c[i] - c[i - 1]) || 1);
      return [g[i - 1][0] + f * (g[i][0] - g[i - 1][0]), g[i - 1][1] + f * (g[i][1] - g[i - 1][1])];
    }
  }
  return g[g.length - 1];
}
// minutos recorridos desde el inicio -> posicion sobre la ruta
function positionAt(ln, minutes) {
  const m = Math.max(0, Math.min(minutes, ln.T));
  if (!ln.real) return pointAt(ln, m * SPEED / ln.k);
  let i = 0;
  while (i < ln.stops.length - 2 && m > ln.stops[i + 1].t) i++;
  const a = ln.stops[i], b = ln.stops[i + 1];
  // El camion llega a "a" en a.t, se queda dwell min detenido y recorre el resto del tramo para llegar a "b" justo en b.t.
  const span = b.t - a.t, dw = segDwell(ln, 0, i);
  const f = span > 0 ? Math.max(0, Math.min(1, (m - a.t - dw) / (span - dw))) : 0;
  return pointAt(ln, (ln.stopD[i] + f * (ln.stopD[i + 1] - ln.stopD[i])));
}
function positionAtReverse(ln, minutes) {
  const m = Math.max(0, Math.min(minutes, ln.T1));
  if (!ln.realRev) return pointAt(ln, (ln.T1 - m) * SPEED / ln.k, true);
  let i = ln.stops.length - 1;
  while (i > 1 && m > ln.stops[i - 1].rt) i--;
  const a = ln.stops[i], b = ln.stops[i - 1];
  // En sentido de vuelta rt crece hacia Llanitos: b (parada siguiente) tiene rt MAYOR que a.
  const span = b.rt - a.rt, dw = segDwell(ln, 1, i);
  const f = span > 0 ? Math.max(0, Math.min(1, (m - a.rt - dw) / (span - dw))) : 0;
  return pointAt(ln, ln.stopD[i] + f * (ln.stopD[i - 1] - ln.stopD[i]), true);
}

// ---------- Simulacion (sustituir por datos reales) ----------
// Solo hay camiones de 6:00 a 21:00. A las 6:00 sale el camion 1 de la base; los demas salen escalonados
// (cada "headway" min) y esperan en la base hasta su hora. Fuera de horario no hay camiones.
function fetchBuses() {
  const out = [], sv = svc();
  if (!sv.on) return out;
  LINES.forEach(ln => {
    if (!ln.cycle) return;
    const off = busOffsets(ln), adv = ln._adv || (ln._adv = []), ph = [];
    for (let k = 0; k < ln.nBuses; k++) ph[k] = phaseOf(ln, sv.sm + (off[k] || 0) + (adv[k] || 0) - k * ln.headway);
    resolveBaseConflicts(ln, ph, adv);
    for (let k = 0; k < ln.nBuses; k++) if (ph[k] !== null) out.push(busFromPhase(ln, k, ph[k]));
  });
  return out;
}
// Camion esperando en una base: base 1 = Tecnologico (final de la ida), base 0 = Llanitos (inicio). e = minutos que lleva ahi.
function baseWait(ln, p) {
  if (p === null) return null;
  if (p >= ln.T0 && p < ln.T0 + ln.dwell) return { base: 1, e: p - ln.T0, leave: ln.T0 + ln.dwell };
  const s = ln.T0 + ln.dwell + ln.T1;
  return p >= s ? { base: 0, e: p - s, leave: ln.cycle } : null;
}
// Si llega un camion a una base donde ya espera otro, el que estaba sale (a los BASE_SWAP_MIN min de llegar el nuevo).
// La salida se guarda en adv[k] (adelanto permanente de ese camion) para que no vuelva a la base en el siguiente ciclo de dibujo.
function resolveBaseConflicts(ln, ph, adv) {
  for (let base = 0; base < 2; base++) {
    const list = [];
    ph.forEach((p, k) => { const w = baseWait(ln, p); if (w && w.base === base) list.push({ k, p, w }); });
    if (list.length < 2) continue;
    list.sort((a, b) => a.w.e - b.w.e);              // el primero es el que llego al final: ese se queda
    if (list[0].w.e < BASE_SWAP_MIN) continue;
    for (let j = 1; j < list.length; j++) {
      const { k, p, w } = list[j];
      adv[k] = (adv[k] || 0) + (w.leave - p);
      ph[k] = w.leave % ln.cycle;
    }
  }
}
function busFromPhase(ln, k, p) {
  const T0 = ln.T0, T1 = ln.T1, W = ln.dwell;
  let d, along, waiting = false, pos;
  if (p < T0) { d = 0; along = p; pos = positionAt(ln, along); }
  else if (p < T0 + W) { d = 0; along = T0; waiting = true; pos = positionAt(ln, T0); }
  else if (p < T0 + W + T1) { d = 1; along = p - T0 - W; pos = positionAtReverse(ln, along); }
  else { d = 1; along = T1; waiting = true; pos = positionAtReverse(ln, T1); }
  return { id: ln.id + '-' + (k + 1), line: ln.id, dir: d, phase: p, waiting, lat: pos[0], lng: pos[1] };
}
// Llegadas de cada camion a una parada (ordenadas).
// here = el camion esta en la estacion. En las bases (Llanitos y Tecnologico) espera de 15 a 20 min antes de salir:
// ahi board = es la base donde sube el pasajero y dep = minutos que le faltan para salir.
// Las llegadas que caerian despues de las 21:00 se descartan (skipClose = true las conserva, solo para calculos internos).
function arrivals(ln, d, i, buses, skipClose) {
  const st = ln.stops[i], T0 = ln.T0, T1 = ln.T1, W = ln.dwell, c = ln.cycle, last = ln.stops.length - 1;
  const target = d === 0 ? st.t : T0 + W + st.rt;
  const boarding = (i === 0 && d === 0) || (i === last && d === 1);
  const sm0 = skipClose ? -Infinity : svcMin(Date.now());
  return buses.filter(b => b.line === ln.id).map(b => {
    const p = b.phase, el = (((p - target) % c) + c) % c;
    let w = (((target - p) % c) + c) % c;
    const inBase = b.waiting && ((i === last && b.dir === 0) || (i === 0 && b.dir === 1));
    if (boarding && !inBase && w < 0.2) w += c;
    const dep = inBase ? (b.dir === 0 ? T0 + W - p : c - p) : null;
    let text = b.waiting ? 'espera en la base de ' + (b.dir === 0 ? ln.stops[last].n : ln.stops[0].n) : 'va hacia ' + (b.dir === 0 ? ln.stops[last].n : ln.stops[0].n);
    if (d === 0 && b.dir === 0 && p < T0 && p <= target) {
      let j = 0; ln.stops.forEach((s, k) => { if (s.t <= p) j = k; });
      text = (i - j <= 1 ? 'es la proxima parada' : 'a ' + (i - j) + ' paradas') + ' (viene de ' + ln.stops[j].n + ')';
    } else if (d === 1 && b.dir === 1 && p >= T0 + W && p <= target) {
      const m = p - T0 - W; let j = last; ln.stops.forEach((s, k) => { if (s.rt >= m) j = k; });
      text = (j - i <= 0 ? 'es la proxima parada' : 'a ' + (j - i) + ' paradas') + ' (viene de ' + ln.stops[Math.min(j + 1, last)].n + ')';
    }
    return { w, bus: b, here: inBase || (i !== 0 && i !== last && el < segDwell(ln, d, i)), inBase, board: inBase && boarding, dep, text };
  }).filter(a => skipClose || a.here || sm0 + a.w <= SERVICE_LEN).sort((x, y) => x.w - y.w);
}
// Minutos para los proximos camiones. En la base cuenta tambien el que esta esperando (w = minutos para que salga).
const waits = (ln, d, i, buses) => arrivals(ln, d, i, buses).filter(a => !a.here || a.board).map(a => a.w);

// ---------- Mi parada ----------
function loadFav() {
  try { fav = JSON.parse(localStorage.getItem(FAV_KEY) || 'null'); } catch (e) { fav = null; }
  if (fav && !(LINES[fav.l] && Number.isInteger(fav.i) && fav.i >= 0 && fav.i < LINES[fav.l].stops.length && (fav.d === 0 || fav.d === 1))) fav = null;
}
function saveFav() { try { localStorage.setItem(FAV_KEY, JSON.stringify(fav)); } catch (e) {} }
function toggleFav(li, i, d) {
  if (fav && fav.l === li && fav.i === i && fav.d === d) fav = null; else fav = { l: li, i, d };
  saveFav(); renderFav(); renderView();
}
function renderFav() {
  const el = document.getElementById('fav');
  if (!fav) { el.innerHTML = ''; return; }
  const ln = LINES[fav.l], st = ln.stops[fav.i];
  const w = waits(ln, fav.d, fav.i, state.buses)[0];
  const dest = fav.d === 0 ? ln.stops[ln.stops.length - 1].n : ln.stops[0].n;
  const txt = !svc().on ? 'Cerrado' : w === undefined ? '\u2014' : (w <= 1 ? 'Llegando' : mins(w) + ' min');
  el.innerHTML = '<button class="favcard"><span>\u2b50 Mi parada</span><b>' + st.n + '</b><small>' + ln.short + ' \u2192 ' + dest + '</small><em>' + txt + '</em></button>';
  el.firstChild.onclick = () => { lineIdx = fav.l; dir = fav.d; selStop = fav.i; viewIdx = 0; clearBuses(); drawAll(); state.map.setView([st.lat, st.lng], 16); };
}

// ---------- UI ----------
const THEME_KEY='mr_theme_v1', FONT_KEY='mr_font_v1';
function applyPrefs(){document.body.classList.toggle('dark',localStorage.getItem(THEME_KEY)==='dark');document.body.classList.toggle('large-text',localStorage.getItem(FONT_KEY)==='large');}
function toggleTheme(){localStorage.setItem(THEME_KEY,localStorage.getItem(THEME_KEY)==='dark'?'light':'dark');applyPrefs();}
function toggleFont(){localStorage.setItem(FONT_KEY,localStorage.getItem(FONT_KEY)==='large'?'normal':'large');applyPrefs();}
function renderTabs() {
  const el = document.getElementById('lines');
  el.innerHTML = '';
  LINES.forEach((ln, i) => {
    const b = document.createElement('button');
    b.className = 'tab' + (i === lineIdx ? ' active' : '');
    b.innerHTML = '<span class="badge" style="background:' + ln.color + '">' + ln.short + '</span>' + ln.name;
    if (i === lineIdx) b.style.borderColor = ln.color;
    b.onclick = () => { lineIdx = i; selStop = null; schedStop = 0; trip = { a: 0, b: LINES[i].stops.length - 1, plan: { fromLine:i, fromStop:0, toLine:i, toStop:LINES[i].stops.length-1 } }; clearBuses(); drawAll(); fitLine(); };
    el.appendChild(b);
  });
  const vEl = document.getElementById('views');
  vEl.innerHTML = '';
  ['Paradas', 'Recorrido', 'Viaje', 'Horarios', 'Ajustes', 'Reportes'].forEach((v, i) => {
    const b = document.createElement('button');
    b.className = 'vbtn' + (i === viewIdx ? ' active' : '');
    b.textContent = v;
    b.onclick = () => { viewIdx = i; renderTabs(); renderView(); };
    vEl.appendChild(b);
  });
}

function dirButtons() {
  const s = LINES[lineIdx].stops;
  return '<div class="dirs">' + [[0, s[0].n + ' \u2192 ' + s[s.length - 1].n], [1, s[s.length - 1].n + ' \u2192 ' + s[0].n]]
    .map(([d, label]) => '<button class="dir' + (d === dir ? ' active' : '') + '" data-d="' + d + '">' + label + '</button>').join('') + '</div>';
}
function bindDirs(el) {
  el.querySelectorAll('.dir').forEach(b => b.onclick = () => { dir = +b.dataset.d; refresh(); renderView(); });
}
function etaText(arr) {
  if (!svc().on) return '<div class="eta late"><b>\u2014</b><small>fuera de servicio</small></div>';
  const h = arr.find(x => x.here), n = arr.find(x => !x.here);
  if (h && h.board) return '<div class="eta here"><b>En la estaci\u00f3n</b><small>Sale ~' + inMin(h.dep) + '</small></div>';
  if (h) return '<div class="eta here"><b>En la estaci\u00f3n</b><small>' + h.bus.id + (n ? ' \u00b7 sig. ' + inMin(n.w) : '') + '</small></div>';
  if (!n) return '<div class="eta late"><b>\u2014</b><small>sin datos</small></div>';
  return n.w <= 1 ? '<div class="eta soon"><b>Llegando</b><small>llega ' + inMin(n.w) + '</small></div>'
    : '<div class="eta"><b>' + mins(n.w) + ' min</b><small>Llega a las ' + inMin(n.w) + '</small></div>';
}
const subTxt = arr => { const bb = arr.find(x => x.board); if (bb) return bb.bus.id + ': espera en la base (15 a 20 min)'; const n = arr.find(x => !x.here); return n ? n.bus.id + ': ' + n.text : ''; };

function renderView() {
  const el = document.getElementById('view');
  const ln = LINES[lineIdx];
  if (!ln.T) { el.innerHTML = ''; return; }
  const buses = state.buses;

  if (viewIdx === 0) {
    const order = ln.stops.map((_, i) => i);
    if (dir === 1) order.reverse();
    el.innerHTML = dirButtons() + '<div class="stops">' + order.map(i => {
      const st = ln.stops[i], arr = arrivals(ln, dir, i, buses);
      const isFav = fav && fav.l === lineIdx && fav.i === i && fav.d === dir;
      return '<div class="stop' + (i === selStop ? ' selected' : '') + '" data-i="' + i + '" style="--c:' + ln.color + '">' +
        '<span class="dot"></span><span class="name">' + st.n + (st.tr ? '<span class="tr">\u2194 Transferencia</span>' : '') +
        '<span class="sub">' + km(st.d) + ' km \u00b7 ' + subTxt(arr) + '</span></span>' + etaText(arr) +
        '<span class="star' + (isFav ? ' on' : '') + '" data-i="' + i + '">' + (isFav ? '\u2605' : '\u2606') + '</span></div>';
    }).join('') + '</div>';
    bindDirs(el);
    el.querySelectorAll('.stop').forEach(r => {
      r.onclick = () => { const i = +r.dataset.i; selStop = i; schedStop = i; state.map.setView([ln.stops[i].lat, ln.stops[i].lng], 16); drawStatic(); renderView(); };
    });
    el.querySelectorAll('.star').forEach(s => s.onclick = ev => { ev.stopPropagation(); toggleFav(lineIdx, +s.dataset.i, dir); });
  }

  else if (viewIdx === 1) {
    const lb = buses.filter(b => b.line === ln.id);
    el.innerHTML = lb.length ? '<div class="stops">' + lb.map(b => busCard(ln, b)).join('') + '</div>' : '<p class="note">' + serviceNote() + '</p>';
  }

  else if (viewIdx === 2) {
    if (!trip.plan) trip.plan = { fromLine: lineIdx, fromStop: 0, toLine: lineIdx, toStop: LINES[lineIdx].stops.length - 1 };
    const pl = trip.plan;
    const lineOptions = LINES.map((x,k) => '<option value=\"'+k+'\">'+x.short+' · '+x.name+'</option>').join('');
    const stopOptions = (li, sel) => LINES[li].stops.map((x,k) => '<option value=\"'+k+'\"'+(k===sel?' selected':'')+'>'+x.n+'</option>').join('');
    el.innerHTML = '<div class=\"trip\"><label>Linea de salida<select id=\"planFL\">'+lineOptions+'</select></label><label>Parada de salida<select id=\"planFS\">'+stopOptions(pl.fromLine,pl.fromStop)+'</select></label></div>'+
      '<div class=\"trip\"><label>Linea de destino<select id=\"planTL\">'+lineOptions+'</select></label><label>Parada de destino<select id=\"planTS\">'+stopOptions(pl.toLine,pl.toStop)+'</select></label></div><div id=\"tripRes\"></div>';
    document.getElementById('planFL').value = pl.fromLine; document.getElementById('planTL').value = pl.toLine;
    const rebuild = (side) => { const li=side==='f'?pl.fromLine:pl.toLine, id=side==='f'?'planFS':'planTS'; document.getElementById(id).innerHTML=stopOptions(li,0); if(side==='f') pl.fromStop=0; else pl.toStop=0; updateTrip(); };
    document.getElementById('planFL').onchange=e=>{pl.fromLine=+e.target.value;rebuild('f');};
    document.getElementById('planTL').onchange=e=>{pl.toLine=+e.target.value;rebuild('t');};
    document.getElementById('planFS').onchange=e=>{pl.fromStop=+e.target.value;updateTrip();};
    document.getElementById('planTS').onchange=e=>{pl.toStop=+e.target.value;updateTrip();};
    updateTrip();
  }

  else if (viewIdx === 3) {
    const i = Math.min(schedStop, ln.stops.length - 1);
    const opts = ln.stops.map((s, k) => '<option value="' + k + '"' + (k === i ? ' selected' : '') + '>' + s.n + '</option>').join('');
    el.innerHTML = dirButtons() + '<label class="lab">Parada<select id="selS">' + opts + '</select></label><div id="schedBody"></div>';
    bindDirs(el);
    document.getElementById('selS').onchange = e => { schedStop = +e.target.value; selStop = schedStop; updateSched(); drawStatic(); };
    updateSched();
  }

  else if (viewIdx === 5) {
    const stopOpts = ln.stops.map((s, i) => '<option value="' + i + '">' + s.n + '</option>').join('');
    const statusOptions = [['now', 'Ya llegó'], ['1', 'Llegó hace 1 min'], ['2', 'Llegó hace 2 min'], ['5', 'Llegó hace 5 min'], ['notyet', 'Todavía no']];
    el.innerHTML = '<div class="card report-card"><label>Parada<select id="repStop">' + stopOpts + '</select></label><label>Sentido<select id="repDir"><option value="0">Ida</option><option value="1">Vuelta</option></select></label>' +
      '<div class="report-buttons observation-buttons">' + statusOptions.map(x => '<button data-status="' + x[0] + '">' + x[1] + '</button>').join('') + '</div><p id="repMsg" class="note">Comparte una actualización rápida del MetroRed.</p></div>' +
      '<h4>Actualizaciones recientes</h4><div id="communityReportList"></div>' +
      '<div class="card learning-card"><b>Aprendizaje comunitario</b><p class="note" id="learnTxt"></p><small>Las observaciones se guardan con hora UTC y se muestran en hora local de San Luis Potosí. Los intervalos se analizan, pero aún no ajustan automáticamente la simulación porque la secuencia de paradas necesita validación.</small></div>';
    if (selStop !== null) document.getElementById('repStop').value = selStop;
    el.querySelectorAll('[data-status]').forEach(b => b.onclick = async () => {
      const status = b.dataset.status, li = lineIdx, i = +document.getElementById('repStop').value, d = +document.getElementById('repDir').value;
      const ageMin = status === 'now' ? 0 : status === 'notyet' ? null : +status;
      const msg = document.getElementById('repMsg'); msg.textContent = 'Enviando actualización…';
      // "Ya llegó" / "Llegó hace X min": mueve de inmediato el camion simulado correspondiente.
      if (status !== 'notyet') applyArrivalToSim(li, i, d, ageMin);
      const res = await submitArrivalObservation({ li, i, d, status, ageMin, ts: Date.now(), observedAtMs: status === 'notyet' ? Date.now() : Date.now() - ageMin * 60000 });
      const m = document.getElementById('repMsg');
      if (m) m.textContent = (status !== 'notyet' ? 'Camión ajustado en el mapa. ' : '') +
        (res === 'sent' ? 'Actualización enviada. ¡Gracias!' : res === 'queued' ? 'Sin conexión: se guardó y se enviará al reconectar.' : res === 'limit' ? 'Vas muy rápido: espera unos segundos.' : 'No se pudo enviar. Intenta de nuevo.');
      updateReports();
    });
    updateReports();
  }

  else {
    const rows = ln.stops.map(s => '<tr><td>' + s.n + '</td><td>' + km(s.d) + '</td><td>' + mins(s.t) + '</td></tr>').join('');
    el.innerHTML = '<div class="settings"><button id="themeToggle">Cambiar tema</button><button id="fontToggle">Texto grande</button></div><div class="stats">' +
      '<div><b>' + ln.km.toFixed(1) + ' km</b><small>distancia de ida</small></div>' +
      '<div><b>' + mins(ln.T) + ' min</b><small>tiempo de ida</small></div>' +
      '<div><b>' + mins(ln.cycle) + ' min</b><small>vuelta completa</small></div></div>' +
      '<table class="tbl"><tr><th>Parada</th><th>km</th><th>min</th></tr>' + rows + '</table>';
    document.getElementById('themeToggle').onclick = toggleTheme;
    document.getElementById('fontToggle').onclick = toggleFont;
  }
}

// Horarios: solo se repinta el recuadro de proximos camiones; el selector de parada no se reconstruye (se cerraba cada 5 s).
function updateSched() {
  const el = document.getElementById('schedBody');
  if (!el) return;
  const ln = LINES[lineIdx], i = Math.min(schedStop, ln.stops.length - 1), sv = svc();
  const sel = document.getElementById('selS'); if (sel && +sel.value !== i) sel.value = i;
  const w = waits(ln, dir, i, state.buses);
  // Proximos camiones: los de este ciclo y los del siguiente, solo los que llegan antes de las 21:00
  const list = [];
  for (let r = 0; r < 2; r++) w.forEach(x => list.push(x + r * ln.cycle));
  const next = sv.on ? list.filter(x => sv.sm + x <= SERVICE_LEN).sort((a, b) => a - b).slice(0, 6) : [];
  const body = next.length
    ? '<ul class="times">' + next.map(x => '<li><span>' + inMin(x) + '</span><small>en ' + mins(x) + ' min</small></li>').join('') + '</ul><p class="note">Cada ~' + mins(ln.headway) + ' min · Servicio de 6:00 a 21:00</p>'
    : '<p class="note">' + (sv.on ? 'Ya no hay más camiones hoy. El servicio termina a las 21:00.' : serviceNote()) + '</p>';
  el.innerHTML = '<div class="card"><b>Próximos camiones en ' + ln.stops[i].n + '</b>' + body + '</div>';
}

function updateTrip() {
  const el = document.getElementById('tripRes'); if (!el) return;
  const pl = trip.plan || { fromLine: lineIdx, fromStop: 0, toLine: lineIdx, toStop: LINES[lineIdx].stops.length - 1 };
  const LA = LINES[pl.fromLine], LB = LINES[pl.toLine], A = LA.stops[pl.fromStop], B = LB.stops[pl.toStop];
  if (!A || !B || (LA.id === LB.id && pl.fromStop === pl.toStop)) { el.innerHTML = '<p class="note">Selecciona dos paradas diferentes.</p>'; return; }
  const traffic = (() => { const h = Math.floor((svcMin(Date.now()) + SERVICE_START) / 60); return h >= 13 && h < 16 ? 1.15 : 1; })();   // hora de Rioverde, no la del telefono
  // Tiempo por sentido: ida (hacia la ultima parada) usa t; vuelta usa rt (tiempos manuales independientes).
  const leg = (ln, i, j) => (j >= i ? ln.stops[j].t - ln.stops[i].t : ln.stops[j].rt - ln.stops[i].rt) * traffic;
  let best = null;
  if (LA.id === LB.id) best = { minutes: leg(LA, pl.fromStop, pl.toStop), distance: Math.abs(B.d - A.d), path: 'Viaje directo' };
  else {
    const shared = LA.stops.filter(x => x.tr && LB.stops.some(y => y.tr && y.n === x.n));
    shared.forEach(st => {
      const ai = LA.stops.findIndex(x => x.n === st.n), bi = LB.stops.findIndex(x => x.n === st.n);
      const candidate = { minutes: leg(LA, pl.fromStop, ai) + 9 + leg(LB, bi, pl.toStop), distance: Math.abs(st.d - A.d) + Math.abs(B.d - LB.stops[bi].d), path: 'Transbordo en ' + st.n + ' (5 min de espera + 4 min caminando)' };
      if (!best || candidate.minutes < best.minutes) best = candidate;
    });
  }
  if (!best) { el.innerHTML = '<p class="note">No se encontró transbordo entre estas líneas.</p>'; return; }
  const originDistance = loc.pos ? dist(loc.pos, [A.lat, A.lng]) : Infinity;
  const walk = originDistance < 400 ? Math.ceil(originDistance / 75) : 0;
  const firstWait = LA.id === LB.id ? Math.max(0, waits(LA, pl.toStop > pl.fromStop ? 0 : 1, pl.fromStop, state.buses)[0] || 0) : 5;
  const total = best.minutes + walk + firstWait;
  el.innerHTML = (svc().on ? '' : '<p class="note">' + serviceNote() + '</p>') + '<div class="card"><div class="stats"><div><b>' + km(best.distance) + ' km</b><small>distancia</small></div><div><b>' + mins(best.minutes) + ' min</b><small>en ruta</small></div><div><b>' + mins(total) + ' min</b><small>total</small></div></div><p><b>' + A.n + '</b> → <b>' + B.n + '</b></p><p class="note">' + best.path + '. Espera: ' + mins(firstWait) + ' min.' + (traffic > 1 ? ' Incluye margen por tr\u00e1fico.' : '') + (walk ? ' Caminata: ' + walk + ' min.' : '') + '</p></div>';
}

// Capa fija: linea y paradas
function drawStatic() {
  const ln = LINES[lineIdx];
  if (state.poly) state.map.removeLayer(state.poly);
  if (state.polyR) state.map.removeLayer(state.polyR);
  state.stopMarkers.forEach(m => state.map.removeLayer(m));
  state.stopMarkers = [];
  state.polyR = L.polyline(ln.geomR, { color: ln.color, weight: 4, opacity: .6 }).addTo(state.map);   // regreso
  state.poly = L.polyline(ln.geom, { color: ln.color, weight: 6, opacity: .9 }).addTo(state.map);       // ida
  ln.stops.forEach((s, i) => {
    const cls = 'stop-pin' + (s.tr ? ' tr' : '') + (i === selStop ? ' sel' : '');
    const icon = L.divIcon({ className: '', html: '<div class="' + cls + '" style="--c:' + ln.color + '"></div>', iconSize: [22, 22], iconAnchor: [11, 11] });
    const m = L.marker([s.lat, s.lng], { icon, draggable: editMode }).addTo(state.map).bindTooltip(s.n, { permanent: editMode, direction: 'top' });
    if (editMode) {
      m.on('dragend', () => {
        const p = m.getLatLng();
        s.lat = p.lat; s.lng = p.lng;
        saveOverrides();
        setGeom(ln, straightGeom(ln), false);
        state.poly.setLatLngs(ln.geom); state.polyR.setLatLngs(ln.geomR);
        clearTimeout(state.rt);
        state.rt = setTimeout(() => loadRoute(ln), 800);
      });
    }
    state.stopMarkers.push(m);
  });
}
function clearBuses() { Object.values(state.markers).forEach(m => state.map.removeLayer(m)); state.markers = {}; }
function drawBuses(buses) {
  const ln = LINES[lineIdx];
  const ids = new Set();
  buses.filter(b => b.line === ln.id).forEach(b => {
    ids.add(b.id);
    if (state.markers[b.id]) state.markers[b.id].setLatLng([b.lat, b.lng]);
    else {
      const icon = L.divIcon({ className: '', html: '<div class="bus-icon" style="--c:' + ln.color + '">\ud83d\ude8c</div>', iconSize: [34, 34], iconAnchor: [17, 17] });
      state.markers[b.id] = L.marker([b.lat, b.lng], { icon, zIndexOffset: 1000 }).addTo(state.map).bindTooltip(b.id);
    }
  });
  Object.keys(state.markers).forEach(id => { if (!ids.has(id)) { state.map.removeLayer(state.markers[id]); delete state.markers[id]; } });
}

function refresh() {
  if (document.hidden) return;
  state.buses = fetchBuses();
  drawBuses(state.buses);
  renderFav(); renderNear(); renderNet();
  if (viewIdx === 2) updateTrip(); else if (viewIdx === 3) updateSched(); else if (viewIdx !== 4 && viewIdx !== 5) renderView();
}
function drawAll() { renderTabs(); drawStatic(); state.buses = fetchBuses(); drawBuses(state.buses); renderFav(); renderView(); renderNet(); }
function fitLine() {
  const ln = LINES[lineIdx];
  state.map.fitBounds(ln.geom, { paddingTopLeft: [20, 90], paddingBottomRight: [20, 340] });
}

// ---------- Editor de posiciones ----------
function setEditMode(on) {
  editMode = on;
  document.getElementById('editor').hidden = !on;
  document.getElementById('status').textContent = on ? 'EDITOR' : 'BETA';
  drawStatic();
}
function exportJson() {
  const o = {};
  LINES.forEach(l => o[l.id] = l.stops.map(s => ({ n: s.n, lat: +s.lat.toFixed(6), lng: +s.lng.toFixed(6) })));
  const txt = JSON.stringify(o, null, 1);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => alert('Posiciones copiadas'), () => prompt('Copia esto:', txt));
  else prompt('Copia esto:', txt);
}
function resetStops() {
  if (!confirm('\u00bfBorrar posiciones editadas?')) return;
  try { localStorage.removeItem(STORE_KEY); LINES.forEach(l => localStorage.removeItem(ROUTE_KEY + l.id)); } catch (e) {}
  location.reload();
}

// ---------- Tarjeta de cada camion (recorrido) ----------
function busCard(ln, b) {
  const S = ln.stops, last = S.length - 1, p = b.phase, T0 = ln.T0, T1 = ln.T1;
  const T = b.dir === 0 ? T0 : T1, times = b.dir === 0 ? S.map(s => s.t) : S.map(s => s.rt);
  let m, body, head;
  if (b.waiting) {
    const left = b.dir === 0 ? T0 + ln.dwell - p : ln.cycle - p;
    m = b.dir === 0 ? T0 : T1; head = b.dir === 0 ? S[0].n : S[last].n;
    body = '<p><b>En la base de ' + (b.dir === 0 ? S[last].n : S[0].n) + '</b></p><p>Sale a las <b>' + inMin(left) + '</b> (en ' + mins(left) + ' min) hacia ' + head + '</p>';
  } else {
    const along = b.dir === 0 ? p : p - T0 - ln.dwell;
    m = along; head = b.dir === 0 ? S[last].n : S[0].n;
    let j = b.dir === 0 ? 0 : last; S.forEach((s, k) => { if (b.dir === 0 && s.t <= m) j = k; if (b.dir === 1 && s.rt >= m) j = k; });
    const nx = b.dir === 0 ? Math.min(j + 1, last) : Math.max(j - 1, 0), prev = b.dir === 0 ? S[j] : S[Math.min(j + 1, last)], next = b.dir === 0 ? S[nx] : S[j];
    const toNext = b.dir === 0 ? Math.abs(times[nx] - m) : Math.max(0, times[j] - m), toEnd = T - m;
    body = '<p>Pasó por <b>' + prev.n + '</b></p><p>Próxima: <b>' + next.n + '</b> · llega a las <b>' + inMin(toNext) + '</b> (' + (toNext < 1 ? 'llegando' : mins(toNext) + ' min') + ')</p>' +
      '<p>Termina en ' + head + ' a las <b>' + inMin(toEnd) + '</b></p>';
  }
  const pct = Math.max(0, Math.min(100, m / T * 100));
  const markerTimes = b.dir === 0 ? S.map(s => s.t) : S.map(s => s.rt);
  return '<div class="bcard" style="--c:' + ln.color + '"><div class="bh"><b>🚌 ' + b.id + '</b><span>' + ((b.waiting ? b.dir === 0 : b.dir === 1) ? '← ' : '→ ') + head + '</span></div>' +
    '<div class="bar"><i style="width:' + pct + '%"></i>' + markerTimes.map(t => '<u style="left:' + (t / T * 100) + '%"></u>').join('') +
    '<span class="bm" style="left:' + pct + '%">🚌</span></div>' + body + '</div>';
}

// ---------- Ubicacion del usuario ----------
// El permiso se pregunta UNA sola vez (la primera vez que abres la app). Despues se activa solo.
const GEO_KEY = 'mr_geo_v1';   // sin valor = nunca preguntado - 'asked' = ya se pregunto - 'granted' = permitido - 'denied' = negado
const geoGet = () => { try { return localStorage.getItem(GEO_KEY); } catch (e) { return null; } };
const geoSet = v => { try { localStorage.setItem(GEO_KEY, v); } catch (e) {} };
const loc = { pos: null, acc: 0, marker: null, circle: null, trail: null, pts: [], watch: null, near: null, answer: null, err: null };
function loadReports() {
  try { reports = JSON.parse(localStorage.getItem(REP_KEY) || '{}') || {}; } catch (e) { reports = {}; }
  LINES.forEach((l, li) => {
    const r = reports[l.id];
    // Se descartan reportes invalidos o de hace mas de 3 h (misma ventana que Firebase): ya no describen donde van los camiones.
    if (r && !(r.li === li && r.i >= 0 && r.i < l.stops.length && (r.d === 0 || r.d === 1) && r.ts > 0 && r.left >= 0 && r.left <= 30 && Date.now() - r.ts < 3 * 3600000)) delete reports[l.id];
  });
}
function askPerm() { document.getElementById('perm').hidden = false; }
function startGeo() {
  document.getElementById('perm').hidden = true;
  if (!navigator.geolocation) { loc.err = 'fail'; renderNear(); return; }
  if (loc.watch !== null) { renderNear(); return; }
  loc.err = null;
  loc.watch = navigator.geolocation.watchPosition(onPos, e => {
    if (e.code === 1) {                          // permiso negado
      if (loc.watch !== null) navigator.geolocation.clearWatch(loc.watch);
      loc.watch = null; geoSet('denied'); loc.err = 'denied';
    } else if (!loc.pos) loc.err = 'fail';       // sin senal por ahora: sigue intentando solo
    renderNear();
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
  renderNear();
}
function onPos(p) {
  if (geoGet() !== 'granted') geoSet('granted');
  if (loc.pos && p.coords.accuracy > 150) return;   // ignora lecturas muy imprecisas que hacen "saltar" tu punto
  loc.err = null; loc.acc = p.coords.accuracy;
  const ll = [p.coords.latitude, p.coords.longitude], first = !loc.pos;
  loc.pos = ll;
  if (!loc.marker) {
    loc.circle = L.circle(ll, { radius: loc.acc, color: '#1a73e8', weight: 1, fillOpacity: .12 }).addTo(state.map);
    loc.trail = L.polyline([], { color: '#1a73e8', weight: 4, dashArray: '2 8', opacity: .8 }).addTo(state.map);
    loc.marker = L.marker(ll, { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }), zIndexOffset: 2000 }).addTo(state.map).bindTooltip('T\u00fa est\u00e1s aqu\u00ed');
  }
  loc.marker.setLatLng(ll); loc.circle.setLatLng(ll).setRadius(loc.acc);
  const last = loc.pts[loc.pts.length - 1];
  if (!last || dist(last, ll) > 8) { loc.pts.push(ll); if (loc.pts.length > 300) loc.pts.shift(); loc.trail.setLatLngs(loc.pts); }
  if (first) state.map.setView(ll, 16);
  updateNear();
}
function updateNear() {
  let best = null, bs = Infinity;
  // En paradas compartidas (Blvd. Ferrocarrilero, Morelos) se prefiere la linea que ya estas viendo (ventaja de 30 m).
  LINES.forEach((l, li) => l.stops.forEach((s, i) => { const d = dist(loc.pos, [s.lat, s.lng]), sc = d - (li === lineIdx ? 30 : 0); if (sc < bs) { bs = sc; best = { li, i, d }; } }));
  const pv = loc.near;
  if (pv && (pv.li !== best.li || pv.i !== best.i)) {
    const pd = dist(loc.pos, [LINES[pv.li].stops[pv.i].lat, LINES[pv.li].stops[pv.i].lng]);
    if (pd < best.d + 40) best = { li: pv.li, i: pv.i, d: pd };   // evita saltos entre paradas pegadas
  }
  const changed = !pv || pv.li !== best.li || pv.i !== best.i;
  loc.near = best;
  if (changed) {
    loc.answer = null;
    if (!editMode && best.d < 400) { lineIdx = best.li; selStop = best.i; schedStop = best.i; clearBuses(); drawAll(); }
  }
  renderNear();
}
// ---------- Reportes "ya llego" (locales + en linea) ----------
// Un reporte dice: en el momento ts el camion estaba en la parada i, sentido d (en una base: le faltaban "left" min para salir).
// Con el se calcula cuanto hay que adelantar el reloj de la linea para que un camion simulado coincida con ese hecho.
// Se calcula sobre el reloj "crudo" (sin ajustes) y por eso todos los telefonos llegan al mismo resultado.
// Un reporte hecho fuera del horario de servicio (6:00 a 21:00) no corresponde a ningun camion: devuelve null.
function offsetFromReport(ln, r) {
  const last = ln.stops.length - 1, c = ln.cycle, sm = svcMin(r.ts);
  if (sm < 0 || sm >= SERVICE_LEN) return null;
  const phases = [];
  for (let k = 0; k < ln.nBuses; k++) { const ph = phaseOf(ln, sm - k * ln.headway); if (ph !== null) phases.push({ k, p: ph }); }
  if (!phases.length) return null;
  const base = (r.i === 0 && r.d === 0) || (r.i === last && r.d === 1);
  if (base) {
    const target = r.d === 0 ? c - r.left : ln.T0 + ln.dwell - r.left;   // fase en que el camion espera en la base con "left" min por salir
    return phases.map(({ k, p }) => { let x = (target - p) % c; if (x > c / 2) x -= c; if (x < -c / 2) x += c; return { k, x }; })
      .reduce((m, o) => Math.abs(o.x) < Math.abs(m.x) ? o : m);
  }
  const buses = phases.map(({ k, p }) => busFromPhase(ln, k, p));
  const cands = arrivals(ln, r.d, r.i, buses, true).map(a => ({ k: parseInt(a.bus.id.split('-').pop(), 10) - 1, x: a.w > c / 2 ? a.w - c : a.w }));
  return cands.length ? cands.reduce((m, o) => Math.abs(o.x) < Math.abs(m.x) ? o : m) : null;
}
// ---------- Reportes "ya llego": ajuste por camion + registro ----------
// Un reporte SOLO corrige al camion al que corresponde (el que segun el horario esta mas cerca de ese evento), nunca a toda la linea.
// - Los reportes de ESTE telefono (lo que tu confirmas) siempre mueven al camion mas cercano: tu observacion manda sobre el horario.
// - Los reportes de OTROS usuarios solo se aplican si la diferencia con el horario es de MAX_ADJ_MIN o menos (pueden ser falsos o de otro camion);
//   si no, se guardan en el registro pero NO mueven nada.
// - La correccion se va diluyendo sola y el camion vuelve a su horario en FADE_MIN minutos.
const MAX_ADJ_MIN = 8, FADE_MIN = 30, LOG_KEY = 'mr_reglog_v1', BASE_SWAP_MIN = 0.5;
let regLog = [];
try { regLog = JSON.parse(localStorage.getItem(LOG_KEY) || '[]') || []; } catch (e) { regLog = []; }
const saveLog = () => { try { localStorage.setItem(LOG_KEY, JSON.stringify(regLog.slice(-200))); } catch (e) {} };
const logKey = r => [r.ts, r.uid, r.li, r.i, r.d].join('|');
// Registro de eventos: hora, linea, parada, sentido, llegada/salida. Se guarda en el telefono (ultimos 200).
function logReport(r) {
  if (regLog.some(e => e.key === logKey(r))) return;
  const ln = LINES[r.li], last = ln.stops.length - 1;
  const base = (r.i === 0 && r.d === 0) || (r.i === last && r.d === 1);
  regLog.push({ key: logKey(r), ts: r.ts, linea: ln.short || ln.id, parada: ln.stops[r.i].n, sentido: r.d === 0 ? 'ida' : 'regreso',
    tipo: base ? (r.left > 0 ? 'llegada a base (sale en ' + r.left + ' min)' : 'salida') : 'llegada', aplicado: null, ajusteMin: null, motivo: '' });
  regLog = regLog.slice(-200); saveLog();
}
function markLog(r, applied, x, why) {
  const e = regLog.find(v => v.key === logKey(r));
  if (!e) return;
  e.aplicado = applied; e.ajusteMin = Math.round(x * 10) / 10; e.motivo = why || ''; saveLog();
}
// ¿El reporte lo hizo este telefono?
const isOwnReport = r => r.uid === 'local' || (!!online.uid && r.uid === online.uid);
// Correccion (min) de cada camion de la linea. El resto de la simulacion sigue el horario observado.
function busOffsets(ln) {
  const n = ln.nBuses, now = Date.now();
  if (!ln._bo) ln._bo = [];
  const r = reports[ln.id];
  if (r && ln.cycle) {
    const key = [r.ts, r.uid, r.i, r.d, r.left, ln.cycle, ln.T0, ln.T1, n].join('|');
    if (ln._sk !== key) {
      ln._sk = key;
      const m = offsetFromReport(ln, r);
      const own = isOwnReport(r);
      if (m && isFinite(m.x) && m.k >= 0 && m.k < n && (own || Math.abs(m.x) <= MAX_ADJ_MIN)) { ln._bo[m.k] = { off: m.x, ts: r.ts }; (ln._adv || (ln._adv = []))[m.k] = 0; markLog(r, true, m.x, 'camion ' + (m.k + 1) + (own ? ' (reporte propio)' : '')); }
      else if (m) markLog(r, false, m.x, 'difiere ' + Math.round(Math.abs(m.x)) + ' min del horario (max ' + MAX_ADJ_MIN + ')');
      else markLog(r, false, 0, 'fuera del horario de servicio');
    }
  }
  // Las correcciones se aplican de forma gradual (hasta 15 s de horario por segundo) para que el camion se deslice y no "salte".
  // El toque propio ("Ya llego") se aplica de inmediato (_snap).
  if (!ln._sb) ln._sb = [];
  const dt = ln._st ? Math.max(0, (now - ln._st) / 1000) : 0, step = 0.25 * dt, out = [];
  for (let k = 0; k < n; k++) {
    const bo = ln._bo[k], tgt = bo ? bo.off * Math.max(0, 1 - (now - bo.ts) / (Math.max(FADE_MIN, 2 * Math.abs(bo.off)) * 60000)) : 0;   // pendiente maxima 0.5: nunca retrocede
    let cur = ln._sb[k];
    if (cur === undefined || ln._snap || dt > 30) cur = tgt;
    else { const diff = tgt - cur; cur += Math.abs(diff) <= step ? diff : Math.sign(diff) * step; }
    ln._sb[k] = cur; out.push(cur);
  }
  ln._st = now; ln._snap = false;
  return out;
}
function saveReports() { try { localStorage.setItem(REP_KEY, JSON.stringify(reports)); } catch (e) {} }
// Se queda con el reporte mas nuevo de cada linea.
function consider(r) {
  const ln = LINES[r.li];
  if (!ln || !(r.i >= 0 && r.i < ln.stops.length) || (r.d !== 0 && r.d !== 1) || !(r.left >= 0 && r.left <= 30)) return false;
  logReport(r);
  const cur = reports[ln.id];
  if (cur && r.ts <= cur.ts) return false;
  reports[ln.id] = r; saveReports();
  return true;
}
// El usuario confirma que el camion ya esta (o que ya salio de la base): se ajusta el reloj y se avisa a los demas.
// - En una parada normal: el camion llega ahora.
// - En una base (Llanitos / Tecnologico): el camion esta DETENIDO esperando y le faltan "left" min para salir (no sale de inmediato).
function syncTo(li, i, d, left) {
  const r = { li, i, d, left: Math.round(left), ts: Date.now(), uid: online.uid || 'local' };
  consider(r);
  LINES[li]._snap = true;
  publishReport(r);
  loc.answer = { yes: d };
  refresh();
}
// Desde la pestana "Reportes": "Ya llego" / "Llego hace X min" tambien mueven el camion simulado.
// ageMin = minutos desde que llego el camion. En una base se asume que acaba de llegar (le faltan ~DWELL min para salir en ese momento).
function applyArrivalToSim(li, i, d, ageMin) {
  const ln = LINES[li], last = ln.stops.length - 1;
  const base = (i === 0 && d === 0) || (i === last && d === 1);
  const r = { li, i, d, left: base ? Math.round(ln.dwell) : 0, ts: Date.now() - (ageMin || 0) * 60000, uid: online.uid || 'local' };
  if (!consider(r)) return false;
  ln._snap = true;
  if (!ageMin) publishReport(r);
  refresh();
  return true;
}

// ---------- En linea (Firebase) ----------
// state: 'connecting' | 'ok' (datos en vivo del servidor) | 'offline' (sin red) | 'error'.
// Sin conexion la app sigue con el horario simulado; lo que reportes se guarda en el telefono y se envia al reconectar.
const online = { state: navigator.onLine === false ? 'offline' : 'connecting', err: null, busy: false, db: null, uid: null, unsub: null, last: {}, first: true };
const Q_KEY = 'mr_queue_v1', OBS_KEY = 'mr_arrival_observations_v1', ARRIVAL_MAX_AGE = 5 * 60000, SEND_TIMEOUT = 8000;
let localObs = [], serverObs = [];
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: 'timeout' }), ms))]);
function loadScript(src) {
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    const t = setTimeout(() => { s.remove(); no({ code: 'timeout' }); }, 15000);
    s.src = src;
    s.onload = () => { clearTimeout(t); ok(); };
    s.onerror = () => { clearTimeout(t); s.remove(); no({ code: 'sin-red' }); };
    document.head.appendChild(s);
  });
}
async function initOnline() {
  if (online.busy || online.state === 'ok') return;
  if (navigator.onLine === false) { online.state = 'offline'; renderNet(); return; }
  online.busy = true; online.state = 'connecting'; online.err = null; renderNet();
  try {
    if (typeof firebase === 'undefined') await loadScript(FB_CDN + 'app-compat.js');
    if (!firebase.auth) await loadScript(FB_CDN + 'auth-compat.js');
    if (!firebase.firestore) await loadScript(FB_CDN + 'firestore-compat.js');
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    if (!online.db) {
      online.db = firebase.firestore();
      try { online.db.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) {}
    }
    const cred = await withTimeout(firebase.auth().signInAnonymously(), 15000);
    online.uid = cred.user.uid;
    listenReports();
  } catch (e) {
    online.state = 'error'; online.err = (e && e.code) || 'error';
  }
  online.busy = false;
  renderNet();
}
// Cada 20 s (y al volver la red): si no hay datos en vivo, reintenta; si los hay, envia lo pendiente.
function watchOnline() {
  if (navigator.onLine === false) { if (online.state !== 'offline') { online.state = 'offline'; renderNet(); } return; }
  if (online.state === 'ok') { qFlush(); return; }
  if (online.busy) return;
  if (online.db && online.uid) { online.state = 'connecting'; listenReports(); } else initOnline();
  renderNet();
}
function listenReports() {
  if (online.unsub) { online.unsub(); online.unsub = null; }
  online.first = true;
  const cutoff = firebase.firestore.Timestamp.fromMillis(Date.now() - 3 * 3600000);
  online.unsub = online.db.collection('reportes').where('ts', '>', cutoff).orderBy('ts', 'desc').limit(150).onSnapshot({ includeMetadataChanges: true }, snap => {
    const live = !snap.metadata.fromCache, was = online.state;
    if (live) { online.state = 'ok'; online.err = null; }
    else if (online.state === 'ok') online.state = navigator.onLine === false ? 'offline' : 'connecting';
    // Cambios solo de metadatos (conexion / sin conexion): no se reprocesan los documentos.
    if (!snap.docChanges().length && !online.first) {
      if (was !== online.state) renderNet();
      if (live && was !== 'ok') qFlush();
      return;
    }
    online.first = false;
    const obs = []; let changed = false;
    snap.forEach(doc => {
      const x = doc.data({ serverTimestamps: 'estimate' });
      if (!x || !x.ts || !x.ts.toMillis) return;
      const li = LINES.findIndex(l => l.id === x.linea), ts = x.ts.toMillis();
      if (li < 0 || ts > Date.now() + 300000 || !(x.parada >= 0 && x.parada < LINES[li].stops.length)) return;
      if (x.tipo === 'observacion_llegada') {
        const oMs = Number(x.observedAtMs);
        obs.push({ li, line: LINES[li].short, i: x.parada, d: x.sentido === 1 ? 1 : 0, status: ['now', '1', '2', '5', 'notyet'].includes(x.estado) ? x.estado : 'now',
          ageMin: Number.isFinite(x.ageMin) ? Math.max(0, Math.min(10, x.ageMin)) : 0, ts, observedAtMs: Math.abs(oMs - ts) < 4 * 3600000 ? oMs : ts, uid: String(x.uid || '?').slice(0, 40) });
      } else if (x.tipo === 'arrival' && (x.sentido === 0 || x.sentido === 1) && consider({ li, i: x.parada, d: x.sentido, left: x.left || 0, ts, uid: String(x.uid || '?').slice(0, 40) })) changed = true;
    });
    serverObs = obs; mergeObs();
    if (live && was !== 'ok') qFlush();
    if (changed) refresh(); else renderNet();
    if (viewIdx === 5) updateReports();
  }, err => {
    online.state = 'error'; online.err = err.code || 'error';
    if (online.unsub) { online.unsub(); online.unsub = null; }
    renderNet();
  });
}

// ---------- Envio con cola (funciona sin conexion) ----------
// Un reporte se manda solo si hay datos en vivo; si no, queda guardado en el telefono y sale al reconectar.
// Los "ya llego" no se reenvian si pasaron mas de 5 min: el servidor pondria la hora de envio y parecerian recientes.
const ready = () => !!(online.db && online.uid && window.firebase && online.state === 'ok' && navigator.onLine !== false);
const qGet = () => { try { return JSON.parse(localStorage.getItem(Q_KEY) || '[]') || []; } catch (e) { return []; } };
const qSet = a => { try { localStorage.setItem(Q_KEY, JSON.stringify(a.slice(-40))); } catch (e) {} };
function docOf(it) {
  const base = { linea: LINES[it.li].id, sentido: it.d, parada: it.i, ts: firebase.firestore.FieldValue.serverTimestamp(), expiresAt: firebase.firestore.Timestamp.fromMillis(Date.now() + 3 * 3600000), uid: online.uid };
  return it.k === 'arrival' ? { ...base, tipo: 'arrival', left: it.left }
    : { ...base, tipo: 'observacion_llegada', estado: it.status, ageMin: it.ageMin, observedAtMs: it.observedAtMs };
}
const sendItem = it => withTimeout(online.db.collection('reportes').add(docOf(it)), SEND_TIMEOUT);
// Devuelve 'sent' | 'queued' | 'fail'. Si el envio se agota, Firestore lo conserva en memoria y lo manda solo al reconectar.
// Maximo 12 envios cada 10 min y 3 s entre uno y otro. (El limite de verdad lo ponen las reglas de Firestore y App Check.)
const sentLog = [];
function allowSend() {
  const now = Date.now();
  while (sentLog.length && now - sentLog[0] > 600000) sentLog.shift();
  if (sentLog.length >= 12 || (sentLog.length && now - sentLog[sentLog.length - 1] < 3000)) return false;
  sentLog.push(now); return true;
}
async function submitItem(it) {
  if (!allowSend()) return 'limit';
  if (!ready()) { qSet(qGet().concat(it)); renderNet(); return 'queued'; }
  try { await sendItem(it); return 'sent'; }
  catch (e) { if (e && e.code === 'timeout') return 'queued'; online.err = (e && e.code) || 'error'; return 'fail'; }
}
async function qFlush() {
  if (!ready() || qFlush.busy) return;
  const a = qGet(); if (!a.length) return;
  qFlush.busy = true; qSet([]);
  const keep = [];
  for (const it of a) {
    if (it.k === 'arrival' && Date.now() - it.at > ARRIVAL_MAX_AGE) continue;
    try { await sendItem(it); } catch (e) { if (e && e.code === 'unavailable') keep.push(it); }
  }
  qFlush.busy = false;
  if (keep.length) qSet(keep.concat(qGet()));
  renderNet();
}
function publishReport(r) {
  const key = r.li + '|' + r.i + '|' + r.d;
  if (online.last[key] && r.ts - online.last[key] < 20000) return;   // evita doble toque
  online.last[key] = r.ts;
  submitItem({ k: 'arrival', li: r.li, i: r.i, d: r.d, left: r.left, at: r.ts });
}

// ---------- Actualizaciones de la comunidad (pestana Reportes) ----------
const saveLocalObs = () => { try { localStorage.setItem(OBS_KEY, JSON.stringify(localObs.slice(0, 100))); } catch (e) {} };
// Une lo del servidor con lo guardado en este telefono (sin duplicar) para que tus reportes se vean aun sin conexion.
function mergeObs() {
  const seen = new Set(), out = [];
  serverObs.concat(localObs).forEach(o => {
    const k = [o.li, o.i, o.d, o.observedAtMs].join('|');
    if (!seen.has(k)) { seen.add(k); out.push(o); }
  });
  arrivalObservations = out.sort((a, b) => b.ts - a.ts).slice(0, 150);
}
function submitArrivalObservation(r) {
  localObs.unshift({ ...r, line: LINES[r.li].short, uid: online.uid || 'local' });
  localObs = localObs.slice(0, 100); saveLocalObs(); mergeObs();
  return submitItem({ k: 'obs', li: r.li, i: r.i, d: r.d, status: r.status, ageMin: r.ageMin, observedAtMs: r.observedAtMs, at: Date.now() });
}
function loadLocalArrivalObservations() {
  try {
    const arr = JSON.parse(localStorage.getItem(OBS_KEY) || '[]');
    localObs = arr.filter(r => r && r.li >= 0 && r.li < LINES.length && r.i >= 0 && r.i < LINES[r.li].stops.length && r.ts > Date.now() - 3 * 3600000).sort((a, b) => b.ts - a.ts).slice(0, 100);
  } catch (e) { localObs = []; }
  mergeObs();
}
function summarizeObservations() {
  const valid = arrivalObservations.filter(r => r.status !== 'notyet' && Number.isFinite(r.observedAtMs)).slice(0, 150);
  const byUserLineDir = new Map();
  valid.forEach(r => { const key = r.li + '|' + r.d + '|' + r.uid; if (!byUserLineDir.has(key)) byUserLineDir.set(key, []); byUserLineDir.get(key).push(r); });
  const intervals = [];
  byUserLineDir.forEach(list => {
    list.sort((a, b) => a.observedAtMs - b.observedAtMs);
    for (let j = 1; j < list.length; j++) {
      const a = list[j - 1], b = list[j], dt = (b.observedAtMs - a.observedAtMs) / 60000;
      const adjacent = a.d === 0 ? b.i === a.i + 1 : b.i === a.i - 1;
      if (a.i !== b.i && adjacent && dt >= 0.5 && dt <= 25) intervals.push({ li: a.li, from: a.i, to: b.i, minutes: dt });
    }
  });
  if (!valid.length) return 'Sin observaciones de llegada suficientes para estimar intervalos.';
  const pairs = new Map(); intervals.forEach(x => { const k = x.li + '|' + Math.min(x.from, x.to) + '|' + Math.max(x.from, x.to); if (!pairs.has(k)) pairs.set(k, []); pairs.get(k).push(x.minutes); });
  const median = values => { const a = values.slice().sort((x, y) => x - y), m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  const trained = [...pairs.entries()].filter(([, a]) => a.length >= 3).map(([key, a]) => { const [li, lo, hi] = key.split('|').map(Number); return { li, lo, hi, n: a.length, med: median(a) }; });
  const summary = trained.slice(0, 4).map(x => LINES[x.li].stops[x.lo].n + ' ↔ ' + LINES[x.li].stops[x.hi].n + ': mediana ' + x.med.toFixed(1) + ' min (' + x.n + ' muestras)').join(' · ');
  return valid.length + ' observaciones recientes; ' + intervals.length + ' intervalos válidos detectados. ' + trained.length + ' segmentos tienen al menos 3 muestras y cuentan con mediana robusta.' + (summary ? ' Muestras: ' + summary + '.' : '') + ' Estos resultados son experimentales y todavía no cambian la ETA automáticamente.';
}
// Solo repinta la lista y el texto de aprendizaje: el formulario (parada, sentido) no se toca.
function updateReports() {
  const box = document.getElementById('communityReportList');
  if (!box) return;
  box.innerHTML = arrivalObservations.slice(0, 10).map(r => {
    const when = new Date(r.observedAtMs || r.ts).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City' });
    const label = r.status === 'notyet' ? 'Todavía no' : (r.ageMin ? 'Llegó hace ' + r.ageMin + ' min' : 'Ya llegó');
    return '<div class="history-row"><b>' + label + '</b><small>' + r.line + ' · ' + LINES[r.li].stops[r.i].n + ' · ' + when + '</small></div>';
  }).join('') || '<p class="note">Aún no hay actualizaciones recientes.</p>';
  const t = document.getElementById('learnTxt'); if (t) t.textContent = summarizeObservations();
}

// Linea de estado bajo el mapa: conexion y que tan reciente es el ultimo reporte de la linea que se ve.
function renderNet() {
  const el = document.getElementById('net');
  if (!el) return;
  const ln = LINES[lineIdx], r = reports[ln.id], sv = svc(), s = online.state, up = s === 'ok';
  const dot = !sv.on ? '🔴' : up ? '🟢' : s === 'connecting' ? '🟡' : '⚪';
  const st = !sv.on ? 'Fuera de servicio' : up ? 'En línea' : s === 'connecting' ? 'Conectando…' : 'Sin conexión';
  let info = 'Sin reportes recientes';
  if (r) {
    const age = Math.max(0, (Date.now() - r.ts) / 60000);
    info = (age <= STALE_MIN ? 'Confirmado ' : 'Último reporte ') + (age < 1 ? 'hace un momento' : 'hace ' + mins(age) + ' min') + ' · ' + ln.stops[r.i].n;
  }
  if (sv.on && !up) info = 'Horario simulado · ' + info;
  const pend = qGet().length;
  if (pend) info += ' · ' + pend + ' por enviar';
  if (!sv.on) {
    const m = Math.ceil(-sv.sm), h = Math.floor(m / 60);
    info = sv.sm < 0 ? 'Inicia a las 6:00 (en ' + (h ? h + ' h ' : '') + (m % 60) + ' min)' : 'Terminó a las 21:00 · Reinicia mañana 6:00';
  }
  const closedStyle = sv.on ? '' : ' style="background:#fdecea;color:#8a1f11"';
  const closedSmall = sv.on ? '' : ' style="color:#8a1f11"';
  el.innerHTML = '<div class="netbar ' + (s === 'offline' ? 'error' : s) + '"' + closedStyle + '><span>' + dot + ' ' + st + '</span><small' + closedSmall + '>' + info + '</small></div>';
}
function renderNear() {
  const el = document.getElementById('near');
  if (!el) return;
  const bind = (sel, fn) => { const b = el.querySelector(sel); if (b) b.onclick = fn; };
  if (!loc.pos) {
    el.innerHTML = loc.err === 'denied' ? '<div class="near warn">\ud83d\udccd Sin permiso de ubicaci\u00f3n. Act\u00edvalo en los ajustes del tel\u00e9fono. <button class="nbtn" id="nAsk">Reintentar</button></div>'
      : loc.err === 'fail' ? '<div class="near warn">\ud83d\udccd No se pudo obtener tu ubicaci\u00f3n. <button class="nbtn" id="nAsk">Reintentar</button></div>'
      : loc.watch !== null ? '<div class="near">\ud83d\udccd Buscando tu ubicaci\u00f3n\u2026</div>'
      : '<button class="near ask" id="nAsk">\ud83d\udccd Activar mi ubicaci\u00f3n para saber tu parada</button>';
    bind('#nAsk', () => { loc.err = null; if (geoGet() === null) askPerm(); else startGeo(); });
    return;
  }
  const n = loc.near, ln = LINES[n.li], S = ln.stops, st = S[n.i], last = S.length - 1;
  const base = n.i === 0 || n.i === last;
  const dirs = n.i === 0 ? [0] : n.i === last ? [1] : [0, 1];
  const lab = d => 'hacia ' + (d === 0 ? S[last].n : S[0].n);
  const head = '<div class="nh"><b>\ud83d\udccd ' + st.n + '</b><small>' + ln.short + ' \u00b7 a ' + Math.round(n.d) + ' m de ti</small></div>';
  const rows = () => dirs.map(d => {
    const a = arrivals(ln, d, n.i, state.buses).find(x => !x.here);
    return a ? '<div class="nrow"><span>' + lab(d) + '<small>' + a.bus.id + ' \u00b7 ' + (base ? 'sale' : 'llega') + ' a las ' + inMin(a.w) + '</small></span><b class="cd" data-ts="' + (Date.now() + a.w * 60000) + '"></b></div>' : '';
  }).join('');
  let html;
  if (!svc().on) html = head + '<div class="nhere" style="background:#fdecea;color:#8a1f11">\u26d4 Fuera de servicio</div><p class="nq">' + serviceNote() + '</p>';
  else if (n.d > 250) html = head + '<p class="nq">A\u00fan no est\u00e1s en la parada. Si sales ahora, el siguiente MetroRed pasa en:</p>' + rows();
  else if (loc.answer && loc.answer.ask !== undefined) {
    // Ya esta en la base: se pregunta hace cuanto llego para no hacerlo salir de inmediato.
    const W = Math.round(ln.dwell);
    const chips = [['Reci\u00e9n lleg\u00f3', W], ['Hace ~5 min', W - 5], ['Hace ~10 min', W - 10], ['Ya va a salir', 2]];
    html = head + '<p class="nq">\u00bfHace cu\u00e1nto lleg\u00f3 a la base? Aqu\u00ed espera de 15 a 20 min antes de salir.</p><div class="nb">' +
      chips.map(c => '<button class="nbtn y" data-left="' + c[1] + '">' + c[0] + '</button>').join('') + '<button class="nbtn" id="nCancel">Cancelar</button></div>';
  }
  else if (loc.answer && loc.answer.yes !== undefined) {
    const d = loc.answer.yes, h = arrivals(ln, d, n.i, state.buses).find(x => x.here);
    if (h && h.board) html = head + '<div class="nhere">\ud83d\ude8c Se encuentra en la base</div><p class="nq">' + h.bus.id + ' ' + lab(d) + '. Sale hacia las <b>' + inMin(h.dep) + '</b> (en ' + mins(h.dep) + ' min). En la base espera de 15 a 20 min.</p><button class="nbtn" id="nLeft">Ya sali\u00f3</button>';
    else if (h) html = head + '<div class="nhere">\ud83d\ude8c Se encuentra en la estaci\u00f3n</div><p class="nq">' + h.bus.id + ' ' + lab(d) + '. Sale en un momento.</p>';
    else { loc.answer = 'no'; html = head + '<p class="nq">El MetroRed ya sali\u00f3. El siguiente ' + (base ? 'sale' : 'llega') + ' en:</p>' + rows() + '<button class="nbtn" id="nYes">Ya lleg\u00f3 otro</button>'; }
  } else if (loc.answer === 'no') html = head + '<p class="nq">El MetroRed ' + (base ? 'saldr\u00e1' : 'llegar\u00e1') + ' en:</p>' + rows() + '<button class="nbtn" id="nYes">Ya lleg\u00f3</button>';
  else html = head + '<p class="nq">' + (base ? '\u00bfYa est\u00e1 el MetroRed en la base?' : '\u00bfYa est\u00e1 el MetroRed en esta parada?') + '</p><div class="nb">' +
    dirs.map(d => '<button class="nbtn y" data-y="' + d + '">' + (base ? 'S\u00ed, ya est\u00e1 aqu\u00ed' : 'S\u00ed, va ' + lab(d)) + '</button>').join('') + '<button class="nbtn" id="nNo">Todav\u00eda no</button></div>';
  el.innerHTML = '<div class="near">' + html + '</div>';
  el.querySelectorAll('[data-y]').forEach(b => b.onclick = () => {
    const d = +b.dataset.y;
    if (base) { loc.answer = { ask: d }; renderNear(); } else syncTo(n.li, n.i, d, 0);
  });
  el.querySelectorAll('[data-left]').forEach(b => b.onclick = () => syncTo(n.li, n.i, loc.answer.ask, +b.dataset.left));
  bind('#nCancel', () => { loc.answer = null; renderNear(); });
  bind('#nLeft', () => { syncTo(n.li, n.i, loc.answer.yes, 0); loc.answer = 'no'; renderNear(); });
  bind('#nNo', () => { loc.answer = 'no'; renderNear(); });
  bind('#nYes', () => { loc.answer = null; renderNear(); });
  tickCd();
}
function tickCd() {
  document.querySelectorAll('.cd').forEach(e => {
    const ms = +e.dataset.ts - Date.now();
    e.textContent = ms <= 30000 ? 'Llegando' : Math.floor(ms / 60000) + ' min ' + String(Math.floor(ms % 60000 / 1000)).padStart(2, '0') + ' s';
  });
}

function showToast(txt, ms) {
  const t = document.createElement('div');
  t.textContent = txt;
  t.style.cssText = 'position:fixed;left:12px;right:12px;top:12px;z-index:99999;background:#0a6b3d;color:#fff;padding:12px 14px;border-radius:12px;font:600 14px system-ui;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.3)';
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms || 6000);
}
const verNum = v => String(v).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
function isNewer(a, b) { const x = verNum(a), y = verNum(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; }
// Si la version cambio desde la ultima vez que se abrio la app, avisa que se actualizo.
function announceUpdate() {
  try {
    const prev = localStorage.getItem(VER_KEY);
    localStorage.setItem(VER_KEY, APP_VERSION);
    if (prev && prev !== APP_VERSION) showToast('\u2705 Se actualiz\u00f3 correctamente a la versi\u00f3n ' + APP_VERSION);
  } catch (e) {}
}
// Busca el ultimo release en GitHub; si es mas nuevo, muestra un aviso con boton para descargar el APK.
// Pide al service worker que busque una version nueva de la app (como maximo cada 10 min).
function swUpdate() {
  const now = Date.now();
  if (!('serviceWorker' in navigator) || now - (swUpdate.t || 0) < 600000) return;
  swUpdate.t = now;
  navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
}
async function checkUpdate() {
  if (!UPDATE_REPO || !navigator.onLine || Date.now() - (checkUpdate.t || 0) < 1800000) return;
  checkUpdate.t = Date.now();
  try {
    const r = await fetch('https://api.github.com/repos/' + UPDATE_REPO + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return;
    const j = await r.json(), tag = String(j.tag_name || '');
    if (!tag || !isNewer(tag, APP_VERSION) || document.getElementById('updBar')) return;
    const apk = (j.assets || []).find(a => /\.apk$/i.test(a.name || ''));
    const url = apk ? apk.browser_download_url : j.html_url;
    if (!/^https:\/\/github\.com\//.test(String(url))) return;   // solo enlaces de GitHub
    const bar = document.createElement('div');
    bar.id = 'updBar';
    bar.style.cssText = 'position:fixed;left:12px;right:12px;top:12px;z-index:99999;background:#1a73e8;color:#fff;padding:12px 14px;border-radius:12px;font:600 14px system-ui;box-shadow:0 4px 14px rgba(0,0,0,.3);display:flex;gap:8px;align-items:center';
    bar.innerHTML = '<span style="flex:1">Hay una nueva actualizaci\u00f3n (' + esc(tag.slice(0, 20)) + ')</span><button id="updGo" style="border:0;border-radius:8px;padding:8px 12px;font-weight:700">Descargar</button><button id="updNo" style="border:0;background:none;color:#fff;font-size:18px">\u2715</button>';
    document.body.appendChild(bar);
    document.getElementById('updGo').onclick = () => { window.open(url, '_blank', 'noopener,noreferrer') || (location.href = url); };
    document.getElementById('updNo').onclick = () => bar.remove();
  } catch (e) {}
}

function init() {
  loadOverrides();
  applyPrefs();
  loadFav(); loadReports(); loadLocalArrivalObservations();
  LINES.forEach(l => setGeom(l, straightGeom(l), false));
  trip = { a: 0, b: LINES[0].stops.length - 1 };
  state.map = L.map('map', { zoomControl: false }).setView([21.93, -99.99], 13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '\u00a9 OpenStreetMap' }).addTo(state.map);
  drawAll();
  fitLine();
  LINES.forEach(loadRoute);
  const sheet = document.getElementById('sheet'), grab = document.getElementById('grab');
  const LEVELS = ['small', 'normal', 'large'];
  const levelOf = () => sheet.classList.contains('collapsed') ? 0 : sheet.classList.contains('expanded') ? 2 : 1;
  const setLevel = n => {
    n = Math.max(0, Math.min(2, n));
    sheet.classList.toggle('collapsed', n === 0);
    sheet.classList.toggle('expanded', n === 2);
    const v = document.getElementById('view'); if (v) v.scrollTop = 0;
  };
  let startY = null;
  grab.addEventListener('pointerdown', e => { startY = e.clientY; try { grab.setPointerCapture(e.pointerId); } catch (x) {} });
  grab.addEventListener('pointerup', e => {
    if (startY === null) return;
    const dy = e.clientY - startY; startY = null;
    if (Math.abs(dy) > 12) setLevel(levelOf() + (dy < 0 ? 1 : -1));
    else setLevel(levelOf() === 0 ? 1 : 0);
  });
  grab.addEventListener('pointercancel', () => { startY = null; });
  grab.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setLevel(levelOf() === 0 ? 1 : 0); } });
  let taps = 0, tt;
  document.getElementById('status').onclick = () => {
    if (editMode) return setEditMode(false);
    if (++taps >= 5) { taps = 0; setEditMode(true); }
    clearTimeout(tt); tt = setTimeout(() => taps = 0, 2000);
  };
  document.getElementById('btnCopy').onclick = exportJson;
  document.getElementById('btnReset').onclick = resetStops;
  document.getElementById('btnDone').onclick = () => setEditMode(false);
  document.getElementById('permOk').onclick = () => { geoSet('asked'); startGeo(); };
  document.getElementById('permNo').onclick = () => { geoSet('asked'); document.getElementById('perm').hidden = true; renderNear(); };
  document.getElementById('locBtn').onclick = () => loc.pos ? state.map.setView(loc.pos, 16) : (geoGet() === null ? askPerm() : startGeo());
  renderNear();
  // El permiso se pregunta solo la primera vez. Si ya lo diste, se activa solo; si dijiste "Ahora no", solo con el boton .
  const g = geoGet();
  if (g === 'granted') startGeo(); else if (g === null) askPerm();
  setInterval(tickCd, 1000);
  setInterval(refresh, 5000);
  // Los iconos avanzan cada segundo (la lista y las ETA se siguen redibujando cada 5 s).
  setInterval(() => { if (!document.hidden && state.map) { state.buses = fetchBuses(); drawBuses(state.buses); } }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { refresh(); swUpdate(); } });
  initOnline();
  announceUpdate(); checkUpdate();
  if ('serviceWorker' in navigator) { const regSW = () => navigator.serviceWorker.register('./sw.js').catch(() => {}); document.readyState === 'complete' ? regSW() : window.addEventListener('load', regSW); }
  window.addEventListener('online', () => { watchOnline(); swUpdate(); checkUpdate(); });
  window.addEventListener('offline', () => { if (online.state !== 'offline') { online.state = 'offline'; renderNet(); } });
  setInterval(watchOnline, 20000);
}

init();
