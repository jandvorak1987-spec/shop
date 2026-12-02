// Sdílené funkce rozšíření: práce s Firebase databázi MyShopu a vyhodnocení poklesu ceny (stejná pravidla jako v aplikaci).
const DEFAULT_DB = 'https://myshop-jan-default-rtdb.europe-west1.firebasedatabase.app';
const DAY = 864e5;

async function getCfg() {
  const c = await chrome.storage.local.get(['db', 'path', 'app']);
  return { db: (c.db || DEFAULT_DB).replace(/\/+$/, ''), path: c.path || '', app: (c.app || '').replace(/\/+$/, '') };
}
// Přijme tajnou cestu, nebo celý odkaz pro spárování (…#sync-<cesta>).
function parsePath(s) {
  s = String(s || '').trim();
  const m = s.match(/#sync-([A-Za-z0-9-]{8,60})/);
  return (m ? m[1] : s).replace(/[.$#\[\]\/]/g, '');
}
const root = (c) => c.db + '/' + c.path;
const asList = (x) => (Array.isArray(x) ? x.filter(Boolean) : x && typeof x === 'object' ? Object.values(x) : []);

async function fb(c, sub, opt) {
  const r = await fetch(root(c) + sub + '.json', opt);
  if (r.status === 401 || r.status === 403) throw new Error('Databáze odmítla přístup. Zkontroluj tajnou cestu (a pravidla databáze).');
  if (!r.ok) throw new Error('Chyba databáze (' + r.status + ')');
  return r.json();
}
async function loadWatches(c) {
  return asList(await fb(c, '/watches')).map((w) => ({ ...w, shops: asList(w.shops), hist: asList(w.hist).map((h) => ({ ...h, p: asList(h.p) })) }));
}

// Poslední známá cena každého obchodu (nuly = bez nového měření, platí předchozí hodnota).
function carried(w) {
  const last = [];
  return w.hist.map((h) => {
    const p = w.shops.map((_, i) => { const v = h.p[i]; if (v > 0) last[i] = v; return last[i] || 0; });
    return { t: h.t, p };
  });
}
const minPos = (a) => { const x = a.filter((v) => v > 0); return x.length ? Math.min(...x) : 0; };
function bestOf(w) {
  const c = carried(w); if (!c.length) return null;
  const l = c[c.length - 1].p; let bi = -1;
  l.forEach((p, i) => { if (p > 0 && (bi < 0 || p < l[bi])) bi = i; });
  return bi < 0 ? null : { price: l[bi], shop: w.shops[bi].name };
}
function dropInfo(w) {
  const no = { abs: 0, pct: 0, alert: false };
  const c = carried(w).map((x) => ({ t: x.t, v: minPos(x.p) })).filter((x) => x.v > 0);
  if (c.length < 2) return no;
  const cur = c[c.length - 1].v, prev = c.slice(0, -1).filter((x) => x.t >= Date.now() - 31 * DAY).map((x) => x.v);
  if (!prev.length) return no;
  const rule = w.rule || 'auto', avg = prev.reduce((a, x) => a + x, 0) / prev.length;
  const ref = rule === 'avg' ? avg : Math.max(...prev), abs = Math.max(0, ref - cur), pct = ref ? abs / ref * 100 : 0;
  const al = rule === 'any' ? abs >= 1 : rule === 'avg' ? pct >= 5 : /^p\d+$/.test(rule) ? pct >= +rule.slice(1) : (pct >= 10 || (abs >= 1200 && pct >= 6));
  return { abs, pct, alert: al };
}
const money = (n) => Math.round(n).toLocaleString('cs-CZ') + ' Kč';
const newId = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

// Přidá hlídaný produkt do databáze (na konec pole, ostatní data se nemění). Aplikace i denní cron pak doplní ceny.
async function addWatch(c, w) {
  const raw = await fb(c, '/watches');
  const list = asList(raw);
  const dup = list.find((x) => (w.link && x.link === w.link) || (x.name || '').toLowerCase() === w.name.toLowerCase() && !!x.link === !!w.link);
  if (dup) return { dup: true, w: dup };
  let n = 0;
  if (Array.isArray(raw)) n = raw.length;
  else if (raw && typeof raw === 'object') n = Math.max(-1, ...Object.keys(raw).map((k) => +k).filter(Number.isFinite)) + 1;
  const item = { id: newId(), category: 'Ostatní', shops: [], hist: [], added: Date.now(), ...w };
  await fb(c, '/watches/' + n, { method: 'PUT', body: JSON.stringify(item) });
  await fb(c, '/updated', { method: 'PUT', body: JSON.stringify(Date.now()) });
  return { dup: false, w: item };
}
