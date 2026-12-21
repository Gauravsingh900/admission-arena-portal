// Images ship as base64 JSON chunks so the repo can be pushed as text; decode on boot.
const fs = require('fs');
const path = require('path');
try {
  const dataDir = path.join(__dirname, '..', 'data');
  for (const file of fs.readdirSync(dataDir).filter(f => /^images-base64(-\d+)?\.json$/.test(f))) {
    const imgs = JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
    for (const [rel, b64] of Object.entries(imgs)) {
      const dest = path.join(__dirname, '..', rel);
      // Always refresh college/hero images so updated photos deploy.
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, Buffer.from(b64, 'base64'));
    }
  }
} catch (e) { console.error('image materialize skipped:', e.message); }
