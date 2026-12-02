const $ = (s) => document.querySelector(s);
getCfg().then((c) => { $('#path').value = c.path; $('#app').value = c.app; $('#db').value = c.db; });
$('#f').addEventListener('submit', async (e) => {
  e.preventDefault();
  const m = $('#path').value.match(/^(https?:\/\/[^#]+)#sync-/);
  const c = { path: parsePath($('#path').value), app: $('#app').value.trim().replace(/\/+$/, '') || (m ? m[1].replace(/\/+$/, '') : ''), db: $('#db').value.trim() || DEFAULT_DB };
  await chrome.storage.local.set(c);
  $('#app').value = c.app;
  try { const w = await loadWatches(await getCfg()); $('#s').textContent = 'Uloženo. Připojeno, v databázi je ' + w.length + ' hlídaných produktů.'; chrome.runtime.sendMessage('poll'); }
  catch (err) { $('#s').textContent = 'Uloženo, ale spojení nefunguje: ' + err.message; }
});
