importScripts('common.js');
// Každou hodinu zkontroluje hlídané produkty a upozorní na výrazný pokles ceny (jednou za 3 dny na produkt).
async function poll() {
  const c = await getCfg(); if (!c.path) return;
  try {
    const ws = await loadWatches(c);
    const alerts = ws.map((w) => ({ w, d: dropInfo(w) })).filter((x) => x.d.alert);
    chrome.action.setBadgeText({ text: alerts.length ? String(alerts.length) : '' });
    chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
    const { notified = {} } = await chrome.storage.local.get('notified');
    for (const { w, d } of alerts) {
      if (Date.now() - (notified[w.id] || 0) < 3 * DAY) continue;
      notified[w.id] = Date.now();
      const b = bestOf(w);
      chrome.notifications.create('drop-' + w.id, { type: 'basic', iconUrl: 'icon.png', title: 'Pokles ceny: ' + w.name.slice(0, 60),
        message: '−' + money(d.abs) + ' (' + Math.round(d.pct) + ' %)' + (b ? ' • nejlevněji ' + b.shop + ' za ' + money(b.price) : '') });
    }
    await chrome.storage.local.set({ notified });
  } catch (e) { /* offline nebo databáze nedostupná, zkusí se příště */ }
}
const arm = () => chrome.alarms.create('poll', { periodInMinutes: 60 });
chrome.runtime.onInstalled.addListener(() => { arm(); poll(); });
chrome.runtime.onStartup.addListener(() => { arm(); poll(); });
chrome.alarms.onAlarm.addListener((a) => a.name === 'poll' && poll());
chrome.runtime.onMessage.addListener((m) => { if (m === 'poll') poll(); });
chrome.notifications.onClicked.addListener(async () => { const c = await getCfg(); if (c.app) chrome.tabs.create({ url: c.app + '/#ceny' }); });
