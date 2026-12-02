const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let cfg;
const msg = (t, cls) => { const e = $('#msg'); e.textContent = t || ''; e.className = 'm ' + (cls || ''); };

// Spustí se na aktivní stránce: najde název, cenu a obrázek produktu.
function extractFromPage() {
  const num = (v) => {
    let s = String(v).replace(/[\s ]/g, '').replace(/[^\d.,-]/g, '');
    if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (s.includes(',')) s = s.replace(',', '.');
    const n = parseFloat(s); return Number.isFinite(n) ? n : null;
  };
  const meta = (n) => (document.querySelector(`meta[property="${n}"],meta[name="${n}"],meta[itemprop="${n}"]`) || {}).content;
  let out = null;
  const walk = (n) => {
    if (!n || typeof n !== 'object' || out) return;
    if (Array.isArray(n)) return n.forEach(walk);
    if (/Product/.test([].concat(n['@type'] || []).join(','))) {
      for (const o of [].concat(n.offers || [])) {
        const p = num(o.price != null ? o.price : o.lowPrice != null ? o.lowPrice : '');
        if (p) { out = { title: n.name, price: p, currency: o.priceCurrency || 'CZK', img: [].concat(n.image || [])[0] }; break; }
      }
    }
    Object.values(n).forEach(walk);
  };
  document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => { try { walk(JSON.parse(s.textContent)); } catch (e) { /* ignorovat */ } });
  if (!out) {
    const p = num(meta('product:price:amount') || meta('og:price:amount') || meta('price') || '');
    if (p) out = { title: meta('og:title') || document.title, price: p, currency: meta('product:price:currency') || meta('og:price:currency') || 'CZK', img: meta('og:image') };
  }
  return out;
}
const cleanName = (t) => String(t || '').replace(/\s+[|–—-]\s+[^|–—-]{2,30}$/, '').replace(/\s+/g, ' ').trim().slice(0, 90);

async function add(w, btn) {
  if (btn) btn.disabled = true;
  msg('Přidávám do MyShopu…');
  try {
    const r = await addWatch(cfg, w);
    msg(r.dup ? 'Tento produkt už hlídáš.' : 'Přidáno. Ceny se doplní při příštím otevření aplikace, nejpozději při denní kontrole.', r.dup ? '' : 'ok');
    chrome.runtime.sendMessage('poll');
    await showList();
  } catch (e) { msg(e.message, 'err'); }
  if (btn) btn.disabled = false;
}

async function showPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https?:/.test(tab.url || '')) return;
  let f = null;
  try { [{ result: f }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: extractFromPage }); } catch (e) { /* stránka skript nepovolila */ }
  if (!f) return;
  const name = cleanName(f.title || tab.title), box = $('#page'); box.hidden = false;
  box.innerHTML = `<div class="m">Na této stránce jsem našel produkt</div><div class="t">${esc(name)}</div><div>${f.price.toLocaleString('cs-CZ')} ${esc(f.currency)}</div>
    <button class="pri" id="wAll" type="button">Hlídat ve všech obchodech</button>
    <button id="wPage" type="button">Hlídat jen tuto stránku</button><div class="m" id="prev"></div>`;
  const heureka = /(^|\.)heureka\.cz$/.test(new URL(tab.url).hostname);
  $('#wAll').onclick = (e) => add({ name, ...(f.img ? { img: f.img } : {}), ...(heureka ? { hurl: tab.url.split('?')[0].split('#')[0] } : {}) }, e.target);
  $('#wPage').onclick = (e) => add({ name, url: tab.url, link: tab.url, ...(f.img ? { img: f.img } : {}) }, e.target);
  if (cfg.app) { // náhled: kde je produkt nejlevnější (přes API MyShopu)
    try {
      const r = await (await fetch(cfg.app + '/api/price?q=' + encodeURIComponent(name))).json();
      if (r.found) $('#prev').textContent = 'Nejlevněji: ' + r.offers.slice(0, 3).map((o) => o.shop + ' ' + money(o.price)).join(' · ');
    } catch (e) { /* náhled je jen bonus */ }
  }
}

async function showList() {
  try {
    const ws = await loadWatches(cfg);
    $('#list').innerHTML = ws.length ? ws.slice(0, 8).map((w) => {
      const b = bestOf(w), d = dropInfo(w);
      return `<div class="item" data-open="1"><div style="min-width:0"><div class="t">${esc(w.name.slice(0, 50))}</div><div class="m">${b ? esc(b.shop) : 'ceny se načítají…'} ${d.alert ? `<span class="down">−${Math.round(d.pct)} %</span>` : ''}</div></div><div class="p">${b ? money(b.price) : ''}</div></div>`;
    }).join('') : '<div class="m">Zatím nic nehlídáš.</div>';
    document.querySelectorAll('[data-open]').forEach((el) => (el.onclick = () => cfg.app && chrome.tabs.create({ url: cfg.app + '/#ceny' })));
  } catch (e) { msg(e.message, 'err'); }
}

(async () => {
  cfg = await getCfg();
  $('#openOpts').onclick = () => chrome.runtime.openOptionsPage();
  $('#openApp').onclick = (e) => { e.preventDefault(); cfg.app ? chrome.tabs.create({ url: cfg.app }) : chrome.runtime.openOptionsPage(); };
  if (!cfg.path) { $('#setup').hidden = false; return; }
  $('#addForm').hidden = false;
  $('#addForm').onsubmit = (e) => { e.preventDefault(); const q = $('#q').value.trim(); if (!q) return; $('#q').value = ''; add(/^https?:\/\//i.test(q) ? { name: q, url: q, link: q } : { name: q }); };
  showPage(); showList();
})();
