// Notify IndexNow (Bing, Yandex, Seznam, Naver) about all sitemap URLs.
// Run after a deploy/content update: node scripts/indexnow-ping.js
const KEY = require('../data/indexnow');
const HOST = 'admission-arena-portal-production.up.railway.app';
const BASE = `https://${HOST}`;
(async () => {
  const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${BASE}/${KEY}.txt`, urlList }),
  });
  console.log(`IndexNow: submitted ${urlList.length} URLs, HTTP ${res.status}`);
  if (![200, 202].includes(res.status)) { console.log(await res.text()); process.exit(1); }
})();
