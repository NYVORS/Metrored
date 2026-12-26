// MetroRed - Pantalla principal (diseño nuevo).
// Se carga DESPUÉS de app.js. No cambia rutas, tiempos ni simulación: solo cómo se muestran.
(() => {
  const $ = id => document.getElementById(id);
  const inHome = () => !document.body.classList.contains('more');
  const base = { drawStatic, drawBuses, fitLine, renderNear };
  const chosen = {};          // estación elegida a mano, por línea
  let picking = false, focusKey = '', shownKey = '', optsLine = -1, nextBusId = null;

  // Colores esmeralda y turquesa (se ven bien sobre el mapa oscuro)
  LINES[0].color = '#10d98a';
  LINES[1].color = '#22d3c5';

  // ---------- Datos de la tarjeta ----------
  function station() {
    const ln = LINES[lineIdx];
    const away = i => loc.pos ? dist(loc.pos, [ln.stops[i].lat, ln.stops[i].lng]) : null;
    if (chosen[lineIdx] !== undefined) return { i: chosen[lineIdx], d: away(chosen[lineIdx]), manual: true };
    if (loc.pos) {
      let best = 0;
      ln.stops.forEach((s, i) => { if (away(i) < away(best)) best = i; });
      return { i: best, d: away(best) };
    }
    if (fav && fav.l === lineIdx) return { i: fav.i, d: null, manual: true };
    return null;
  }
  const dirFor = i => i === 0 ? 0 : i === LINES[lineIdx].stops.length - 1 ? 1 : dir;
  const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const setHtml = (el, html) => { if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } };
  const plural = n => n === 1 ? 'minuto' : 'minutos';
  const big = (before, n) => '<span>' + before + '</span><b>' + n + '</b><span>' + plural(n) + '</span>';
  const msg = (title, sub) => '<strong>' + title + '</strong>' + (sub ? '<span>' + sub + '</span>' : '');

  function fillOptions() {
    if (optsLine === lineIdx) return;
    optsLine = lineIdx;
    $('stSelect').innerHTML = '<option value="">Toca para elegir…</option>' +
      LINES[lineIdx].stops.map((s, i) => '<option value="' + i + '">' + s.n + '</option>').join('');
  }

  function renderHome(buses) {
    const ln = LINES[lineIdx], st = station(), sv = svc();
    nextBusId = null;
    fillOptions();

    setText($('stLabel'), !st ? 'Tu estación:' : st.manual ? 'Estación elegida:' : st.d <= 250 ? 'Estás en la estación:' : 'Tu estación más cercana:');
    setText($('stName'), st ? ln.stops[st.i].n : loc.watch !== null ? 'Buscando…' : 'Sin elegir');
    setText($('stDist'), st && st.d !== null && st.d > 250 ? 'A ' + (st.d < 1000 ? Math.round(st.d) + ' metros' : km(st.d) + ' km') + ' de ti' : '');
    $('stPick').hidden = !(picking || !st);
    $('stChange').hidden = !st;
    $('stGps').hidden = !!loc.pos && !chosen.hasOwnProperty(lineIdx);
    setText($('stGps'), loc.err === 'denied' ? '📍 Sin permiso. Actívalo en tu teléfono y toca aquí' : '📍 Usar mi ubicación');

    const d = st ? dirFor(st.i) : dir;
    const end = st && (st.i === 0 || st.i === ln.stops.length - 1);
    const dest = ln.stops[d === 0 ? ln.stops.length - 1 : 0].n;
    setHtml($('dirBtn'), '<span>Voy hacia <b>' + dest + '</b></span>' + (end ? '' : '<em>⇄ Cambiar</em>'));
    $('dirBtn').disabled = !!end;

    let html;
    if (!sv.on) html = msg('El servicio está cerrado', sv.sm < 0 ? 'Abre hoy a las 6:00 de la mañana.' : 'Abre mañana a las 6:00 de la mañana.');
    else if (!st) html = msg('Elige tu estación', 'Así te decimos cuánto falta.');
    else {
      const list = arrivals(ln, d, st.i, buses);
      const here = list.find(a => a.here), next = list.find(a => !a.here);
      const a = here || next;
      if (a) nextBusId = a.bus.id;
      if (here && here.board) html = big('La unidad ya está aquí. Sale aproximadamente en', Math.max(1, mins(here.dep)));
      else if (here) html = msg('¡La unidad está en tu estación!', 'Ya puedes subir.');
      else if (!next) html = msg('Ya no hay más unidades hoy', 'El servicio termina a las 9 de la noche.');
      else if (next.w <= 1) html = msg('¡La próxima unidad está llegando!', 'Acércate a la parada.');
      else html = big('La próxima unidad llega aproximadamente en', mins(next.w));
    }
    setHtml($('eta'), html);
    $('eta').hidden = sv.on && !st;
    $('etaNote').hidden = !sv.on || !st;

    // Si cambió la estación, se vuelve a dibujar el mapa simplificado
    const key = lineIdx + '|' + (st ? st.i : '-');
    if (inHome() && !editMode && key !== shownKey) { shownKey = key; drawStatic(); }
  }

  // ---------- Mapa simplificado ----------
  drawStatic = function () {
    if (!inHome() || editMode) { base.drawStatic(); return; }
    const ln = LINES[lineIdx], st = station(), map = state.map;
    if (state.poly) map.removeLayer(state.poly);
    if (state.polyR) map.removeLayer(state.polyR);
    state.stopMarkers.forEach(m => map.removeLayer(m));
    state.stopMarkers = [];
    state.polyR = L.polyline(ln.geom, { color: ln.color, weight: 16, opacity: .22 }).addTo(map);
    state.poly = L.polyline(ln.geom, { color: ln.color, weight: 6, opacity: 1 }).addTo(map);
    ln.stops.forEach((s, i) => {
      const mine = st && st.i === i;
      const icon = L.divIcon({ className: '', html: '<div class="' + (mine ? 'my-stop' : 'mini-stop') + '"></div>', iconSize: [32, 32], iconAnchor: [16, 16] });
      const m = L.marker([s.lat, s.lng], { icon }).addTo(map);
      m.bindTooltip(mine ? 'Tu estación' : s.n, { permanent: !!mine, direction: mine ? 'bottom' : 'top', offset: [0, mine ? 14 : -10] });
      m.on('click', () => { chosen[lineIdx] = i; picking = false; drawBuses(state.buses); });
      state.stopMarkers.push(m);
    });
  };

  // En el inicio solo se muestra la próxima unidad
  drawBuses = function (buses) {
    renderHome(buses);
    const home = inHome() && !editMode;
    base.drawBuses(home ? buses.filter(b => b.id === nextBusId) : buses);
    if (home) {
      const m = state.markers[nextBusId];
      if (m && !m._mine) { m._mine = true; m.unbindTooltip().bindTooltip('Tu autobús', { permanent: true, direction: 'top', offset: [0, -28] }); }
      focusMap(false);
    }
  };

  function focusMap(force) {
    const ln = LINES[lineIdx], st = station(), bus = state.markers[nextBusId];
    const key = [lineIdx, st ? st.i : '-', nextBusId, ln.geom.length, !!loc.pos].join('|');
    if (!force && key === focusKey) return;
    focusKey = key;
    let points = ln.geom;
    if (st) points = [[ln.stops[st.i].lat, ln.stops[st.i].lng]].concat(bus ? [bus.getLatLng()] : []);
    const bottom = Math.min($('sheet').offsetHeight + 30, window.innerHeight - 240);
    state.map.fitBounds(L.latLngBounds(points), { paddingTopLeft: [50, 150], paddingBottomRight: [50, bottom], maxZoom: 16 });
  }
  fitLine = function () { if (inHome()) focusMap(true); else base.fitLine(); };

  // app.js dibuja el círculo y el rastro de tu ubicación: se quitan para no distraer
  renderNear = function () {
    base.renderNear();
    [loc.circle, loc.trail].forEach(layer => { if (layer) state.map.removeLayer(layer); });
    drawBuses(state.buses);
  };

  // ---------- Botones ----------
  $('stChange').onclick = () => { picking = !picking; drawBuses(state.buses); };
  $('stSelect').onchange = e => {
    if (e.target.value === '') return;
    chosen[lineIdx] = +e.target.value; picking = false; e.target.value = '';
    drawBuses(state.buses);
  };
  $('stGps').onclick = () => {
    delete chosen[0]; delete chosen[1]; picking = false; loc.err = null;
    if (loc.pos) drawBuses(state.buses); else if (geoGet() === null) askPerm(); else startGeo();
  };
  $('dirBtn').onclick = () => { const st = station(); dir = (st ? dirFor(st.i) : dir) === 0 ? 1 : 0; drawBuses(state.buses); renderView(); };
  $('locBtn').onclick = () => loc.pos ? state.map.setView(loc.pos, 16) : (geoGet() === null ? askPerm() : startGeo());

  function setMore(on) {
    document.body.classList.toggle('more', on);
    $('more').hidden = !on;
    $('backBtn').hidden = !on;
    shownKey = ''; focusKey = '';
    clearBuses(); drawAll(); fitLine();
  }
  $('moreBtn').onclick = () => setMore(true);
  $('backBtn').onclick = () => setMore(false);

  // ---------- Arranque ----------
  if (localStorage.getItem(THEME_KEY) === null) localStorage.setItem(THEME_KEY, 'dark');
  applyPrefs();
  state.map.attributionControl.setPosition('topleft');
  clearBuses(); drawAll(); renderNear(); focusMap(true);

  // ---------- Pantalla de carga ----------
  const start = Date.now();
  let done = false;
  function hideSplash() {
    if (done) return;
    done = true;
    setTimeout(() => {
      const s = $('splash');
      if (!s) return;
      s.classList.add('out');
      setTimeout(() => s.remove(), 450);
    }, Math.max(0, 1600 - (Date.now() - start)));
  }
  state.map.eachLayer(layer => { if (layer instanceof L.TileLayer) layer.once('load', hideSplash); });
  setTimeout(hideSplash, 4500);
})();
