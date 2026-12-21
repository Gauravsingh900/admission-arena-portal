// Images ship as base64 JSON so the repo can be pushed as text; decode on boot.
const fs = require('fs');
const path = require('path');
try {
  const imgs = require('../data/images-base64.json');
  for (const [rel, b64] of Object.entries(imgs)) {
    const dest = path.join(__dirname, '..', rel);
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, Buffer.from(b64, 'base64'));
    }
  }
} catch (e) { console.error('image materialize skipped:', e.message); }
