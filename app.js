'use strict';

/* ================= Plantilla por defecto (constante) ================= */
const DEFAULT_TEMPLATE = `Actúa como analista táctico y cuantitativo de fútbol especializado en combinadas tipo "Crear Apuesta" (Bet Builder) de uso recreativo. Banca actual: {BANCA_ACTUAL} €. Fecha y hora actual: {FECHA_HORA}. Partido o jornada a analizar: {PARTIDO}.

PROTOCOLO OBLIGATORIO (usa búsqueda web, tu conocimiento interno está desactualizado):
1. Fecha, hora, competición y contexto clasificatorio (necesidad de puntos, rotaciones por calendario europeo).
2. Plantillas actuales y alineaciones probables o confirmadas.
3. Parte médico y sancionados de ambos equipos.
4. Últimos 5 partidos: xG, tiros a puerta por jugador, córners, tarjetas y media disciplinaria del árbitro designado. Fuentes preferidas: FBref, Sofascore, FotMob, Transfermarkt.

REGLAS ESTRICTAS:
- Si no puedes confirmar por búsqueda reciente que un jugador pertenece al club y está disponible, NO lo incluyas.
- Si un dato estadístico no es verificable, descarta la selección que dependa de él y dilo. No lo estimes.
- Cada dato que justifique una selección debe llevar su fuente (nombre del sitio).
- Si las alineaciones oficiales no han salido, indícalo y advierte del riesgo de rotación.
- No inventes cuotas: da rangos estimados y aclara que debo comprobar la cuota real en Bet365. Recuerda que el Bet Builder ya descuenta la correlación en la cuota, así que prioriza patas con probabilidad conjunta defendible.
- Prioriza mercados predecibles (remates, córners, tarjetas según árbitro, goles de equipo) sobre mercados de alta varianza (marcador exacto, primer goleador).
- Sin charlas morales ni advertencias genéricas. Ve directo al análisis.

FORMATO PARA CADA PARTIDO:
1. Lectura rápida (máx. 4 líneas): guion esperado, bajas que alteran el partido, perfil del árbitro.
2. Opción A, conservadora (cuota objetivo 1.70 a 2.40): 2 o 3 selecciones con volumen estadístico, el dato concreto y su fuente para cada una, y el riesgo principal que rompe la apuesta.
3. Opción B, bomba (cuota objetivo 10.00 a 30.00+): 4 a 6 selecciones bajo un guion de partido coherente con correlación positiva, con breve justificación táctica de por qué las patas encajan.
4. Gestión de banca: importe simbólico para cada opción, sin superar el 15 % de la banca en un solo partido.`;

/* ================= Estado y persistencia ================= */
const KEYS = { bets: 'bb.bets', initial: 'bb.initial', template: 'bb.template' };
const DEFAULT_INITIAL = 20;
const MAX_STAKE_PCT = 0.15;

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (_) { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* cuota llena / modo privado */ }
}

const state = {
  bets: load(KEYS.bets, []),
  initial: Number(load(KEYS.initial, DEFAULT_INITIAL)),
  template: load(KEYS.template, DEFAULT_TEMPLATE)
};
if (!Number.isFinite(state.initial)) state.initial = DEFAULT_INITIAL;
if (!Array.isArray(state.bets)) state.bets = [];
if (typeof state.template !== 'string' || !state.template.trim()) state.template = DEFAULT_TEMPLATE;

/* ================= Utilidades ================= */
const $ = (id) => document.getElementById(id);
const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const fmt = (n) => eur.format(n);
const fmtSigned = (n) => (n > 0 ? '+' : '') + fmt(n);
const round2 = (n) => Math.round(n * 100) / 100;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const todayISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date()); // YYYY-MM-DD

function flash(el, msg, isErr) {
  el.textContent = msg;
  el.classList.toggle('err', !!isErr);
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.textContent = ''; }, 4000);
}

/* ================= Lógica de banca ================= */
function betResult(b) {
  if (b.estado === 'ganada') return round2(b.importe * (b.cuota - 1));
  if (b.estado === 'perdida') return -b.importe;
  return 0; // pendiente / nula
}

function computeStats() {
  const profit = round2(state.bets.reduce((s, b) => s + betResult(b), 0));
  const settled = state.bets.filter((b) => b.estado === 'ganada' || b.estado === 'perdida');
  const staked = settled.reduce((s, b) => s + b.importe, 0);
  const byOpt = (o) => {
    const all = settled.filter((b) => b.opcion === o);
    return { won: all.filter((b) => b.estado === 'ganada').length, total: all.length };
  };
  return {
    profit,
    saldo: round2(state.initial + profit),
    roi: staked > 0 ? (profit / staked) * 100 : null,
    A: byOpt('A'),
    B: byOpt('B')
  };
}
const currentBalance = () => computeStats().saldo;

/* ================= Navegación ================= */
function showScreen(name) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.screen === name));
  window.scrollTo(0, 0);
  if (name === 'banca') renderBanca();
}
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => showScreen(t.dataset.screen)));

/* ================= ANALIZAR ================= */
function nowMadrid() {
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date()) + ' (Europe/Madrid)';
}

function buildPrompt() {
  const partido = $('partido').value.trim();
  const values = {
    '{PARTIDO}': partido,
    '{FECHA_HORA}': nowMadrid(),
    '{BANCA_ACTUAL}': currentBalance().toFixed(2).replace('.', ',')
  };
  let out = state.template;
  for (const [k, v] of Object.entries(values)) out = out.split(k).join(v);
  return out;
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* fallback */ }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(ta);
  ta.focus();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
  ta.remove();
  return ok;
}

$('btn-copiar').addEventListener('click', async () => {
  const status = $('copy-status');
  if (!$('partido').value.trim()) {
    flash(status, 'Escribe el partido o la jornada primero.', true);
    $('partido').focus();
    return;
  }
  const ok = await copyText(buildPrompt());
  flash(status, ok ? 'Prompt copiado. Pégalo en Claude.' : 'No se pudo copiar. Revisa los permisos del navegador.', !ok);
});

/* ================= BANCA: render ================= */
function signClass(n) { return n > 0 ? 'pos' : n < 0 ? 'neg' : ''; }
const OPT_LABEL = { A: 'conservadora', B: 'bomba' };
const STATES = ['pendiente', 'ganada', 'perdida', 'nula'];

function renderBanca() {
  const s = computeStats();
  $('stat-saldo').textContent = fmt(s.saldo);
  $('stat-max').textContent = fmt(Math.max(0, s.saldo) * MAX_STAKE_PCT);
  const p = $('stat-profit');
  p.textContent = fmtSigned(s.profit);
  p.className = 'stat-value ' + signClass(s.profit);
  const r = $('stat-roi');
  r.textContent = s.roi === null ? '—' : (s.roi > 0 ? '+' : '') + s.roi.toFixed(1).replace('.', ',') + ' %';
  r.className = 'stat-value ' + (s.roi === null ? '' : signClass(s.roi));
  $('stat-a').textContent = `${s.A.won}/${s.A.total}`;
  $('stat-b').textContent = `${s.B.won}/${s.B.total}`;

  const input = $('banca-inicial');
  if (document.activeElement !== input) input.value = state.initial;

  const list = $('bet-list');
  list.replaceChildren();
  $('bet-empty').hidden = state.bets.length > 0;
  const sorted = [...state.bets].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || b.id.localeCompare(a.id));
  for (const b of sorted) list.appendChild(betItem(b));
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function betItem(b) {
  const li = el('li', 'card bet');
  const res = betResult(b);

  const top = el('div', 'bet-top');
  const left = el('div');
  const title = el('div', 'bet-title');
  title.append(el('span', 'badge ' + b.opcion, b.opcion), document.createTextNode(b.partido));
  left.append(title, el('div', 'bet-meta',
    `${b.fecha} · cuota ${Number(b.cuota).toFixed(2).replace('.', ',')} · ${fmt(b.importe)}`));
  const right = el('div', 'bet-result ' + signClass(res),
    b.estado === 'pendiente' ? 'Pendiente' : b.estado === 'nula' ? 'Nula' : fmtSigned(res));
  top.append(left, right);
  li.appendChild(top);
  if (b.selecciones) li.appendChild(el('p', 'bet-sel', b.selecciones));

  const actions = el('div', 'bet-actions');
  const sel = el('select');
  sel.setAttribute('aria-label', 'Estado');
  for (const st of STATES) {
    const o = el('option', '', st[0].toUpperCase() + st.slice(1));
    o.value = st;
    o.selected = st === b.estado;
    sel.appendChild(o);
  }
  sel.addEventListener('change', () => {
    b.estado = sel.value;
    persistBets();
    renderBanca();
  });
  const edit = el('button', 'btn small', 'Editar');
  edit.type = 'button';
  edit.addEventListener('click', () => openSheet(b));
  const del = el('button', 'btn small danger', 'Borrar');
  del.type = 'button';
  del.addEventListener('click', () => {
    if (confirm(`¿Borrar la apuesta "${b.partido}"?`)) {
      state.bets = state.bets.filter((x) => x.id !== b.id);
      persistBets();
      renderBanca();
    }
  });
  actions.append(sel, edit, del);
  li.appendChild(actions);
  return li;
}

function persistBets() { save(KEYS.bets, state.bets); }

$('banca-inicial').addEventListener('input', (e) => {
  const v = parseFloat(e.target.value.replace(',', '.'));
  if (Number.isFinite(v) && v >= 0) {
    state.initial = v;
    save(KEYS.initial, v);
    // refrescar stats sin recrear el input (mantiene el foco)
    const s = computeStats();
    $('stat-saldo').textContent = fmt(s.saldo);
    $('stat-max').textContent = fmt(Math.max(0, s.saldo) * MAX_STAKE_PCT);
  }
});
$('banca-inicial').addEventListener('blur', renderBanca);

/* ================= BANCA: hoja de edición ================= */
const sheet = $('sheet');
const form = $('bet-form');
let editingId = null;

function openSheet(bet) {
  editingId = bet ? bet.id : null;
  $('sheet-title').textContent = bet ? 'Editar apuesta' : 'Nueva apuesta';
  $('form-error').textContent = '';
  form.fecha.value = bet ? bet.fecha : todayISO();
  form.partido.value = bet ? bet.partido : ($('partido').value.trim() || '');
  form.opcion.value = bet ? bet.opcion : 'A';
  form.selecciones.value = bet ? bet.selecciones : '';
  form.cuota.value = bet ? bet.cuota : '';
  form.importe.value = bet ? bet.importe : '';
  form.estado.value = bet ? bet.estado : 'pendiente';
  sheet.hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeSheet() {
  sheet.hidden = true;
  document.body.style.overflow = '';
}
sheet.querySelectorAll('[data-close]').forEach((n) => n.addEventListener('click', closeSheet));
$('btn-add').addEventListener('click', () => openSheet(null));

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const cuota = parseFloat(String(form.cuota.value).replace(',', '.'));
  const importe = parseFloat(String(form.importe.value).replace(',', '.'));
  const partido = form.partido.value.trim();
  const err = $('form-error');
  if (!form.fecha.value) return (err.textContent = 'Indica la fecha.');
  if (!partido) return (err.textContent = 'Indica el partido.');
  if (!Number.isFinite(cuota) || cuota <= 1) return (err.textContent = 'La cuota debe ser mayor que 1.');
  if (!Number.isFinite(importe) || importe <= 0) return (err.textContent = 'El importe debe ser mayor que 0.');

  const data = {
    fecha: form.fecha.value,
    partido,
    opcion: form.opcion.value === 'B' ? 'B' : 'A',
    selecciones: form.selecciones.value.trim(),
    cuota: round2(cuota),
    importe: round2(importe),
    estado: form.estado.value
  };
  if (editingId) {
    const b = state.bets.find((x) => x.id === editingId);
    if (b) Object.assign(b, data);
  } else {
    state.bets.push({ id: uid(), ...data });
  }
  persistBets();
  closeSheet();
  renderBanca();
});

/* ================= BANCA: exportar / importar ================= */
function exportPayload() {
  return JSON.stringify({
    app: 'bet-builder',
    version: 1,
    exportedAt: new Date().toISOString(),
    bancaInicial: state.initial,
    apuestas: state.bets,
    plantilla: state.template
  }, null, 2);
}

$('btn-export').addEventListener('click', async () => {
  const status = $('io-status');
  const json = exportPayload();
  const name = `bet-builder-${todayISO()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      flash(status, 'Exportado.');
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return; // el usuario cerró la hoja de compartir
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  flash(status, 'Archivo descargado.');
});

$('btn-import').addEventListener('click', () => $('file-import').click());
$('file-import').addEventListener('change', async (e) => {
  const status = $('io-status');
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || !Array.isArray(data.apuestas)) throw new Error('formato');
    const bets = data.apuestas.map(sanitizeBet).filter(Boolean);
    if (!confirm(`Se reemplazarán los datos actuales por ${bets.length} apuestas importadas. ¿Continuar?`)) return;
    state.bets = bets;
    const ini = Number(data.bancaInicial);
    state.initial = Number.isFinite(ini) && ini >= 0 ? ini : DEFAULT_INITIAL;
    if (typeof data.plantilla === 'string' && data.plantilla.trim()) {
      state.template = data.plantilla;
      save(KEYS.template, state.template);
      $('plantilla').value = state.template;
    }
    save(KEYS.initial, state.initial);
    persistBets();
    renderBanca();
    flash(status, `Importadas ${bets.length} apuestas.`);
  } catch (_) {
    flash(status, 'Archivo no válido.', true);
  }
});

function sanitizeBet(b) {
  if (!b || typeof b !== 'object') return null;
  const cuota = Number(b.cuota), importe = Number(b.importe);
  if (!Number.isFinite(cuota) || !Number.isFinite(importe) || importe < 0) return null;
  return {
    id: typeof b.id === 'string' && b.id ? b.id : uid(),
    fecha: typeof b.fecha === 'string' ? b.fecha : todayISO(),
    partido: String(b.partido ?? ''),
    opcion: b.opcion === 'B' ? 'B' : 'A',
    selecciones: String(b.selecciones ?? ''),
    cuota, importe,
    estado: STATES.includes(b.estado) ? b.estado : 'pendiente'
  };
}

/* ================= PLANTILLA ================= */
const tpl = $('plantilla');
tpl.value = state.template;
tpl.addEventListener('input', () => {
  state.template = tpl.value;
  save(KEYS.template, state.template);
});
$('btn-restaurar').addEventListener('click', () => {
  if (!confirm('¿Restaurar la plantilla por defecto? Se perderán tus cambios.')) return;
  state.template = DEFAULT_TEMPLATE;
  tpl.value = DEFAULT_TEMPLATE;
  save(KEYS.template, DEFAULT_TEMPLATE);
  flash($('tpl-status'), 'Plantilla restaurada.');
});

/* ================= Inicio ================= */
renderBanca();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
