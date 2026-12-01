// Vercel serverless funkce: najde fotky produktu podle názvu (výsledky vyhledávání obrázků).
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
module.exports = async (req, res) => {
  const q = String((req.query && req.query.q) || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (!q) return res.status(400).json({ urls: [] });
  try {
    const r = await fetch('https://www.bing.com/images/search?q=' + encodeURIComponent(q) + '&form=HDRSC3&setlang=cs', {
      headers: { 'User-Agent': UA, 'Accept-Language': 'cs-CZ,cs;q=0.9,en;q=0.7', Accept: 'text/html' }
    });
    const html = await r.text();
    const urls = [];
    for (const m of html.matchAll(/class="iusc"[^>]*\sm="([^"]+)"/g)) {
      try {
        const j = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
        if (j.murl && /^https:\/\//.test(j.murl) && /\.(jpe?g|png|webp)(\?|$)/i.test(j.murl)) urls.push(j.murl);
        if (j.turl && /^https:\/\//.test(j.turl)) urls.push(j.turl);
      } catch (e) {}
      if (urls.length >= 8) break;
    }
    res.setHeader('Cache-Control', 'public, s-maxage=604800, stale-while-revalidate=86400');
    return res.status(200).json({ q, urls });
  } catch (e) {
    return res.status(200).json({ q, urls: [], error: String(e).slice(0, 100) });
  }
};
