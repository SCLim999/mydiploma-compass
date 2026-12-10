// QR self-check: npm i --no-save jsqr@1.4.0 && node test-qr.js
// Encode strings of many lengths (versions 1–10), rasterise, decode with jsQR, compare.
const jsQR = require('jsqr');
const QR = require('./public/qr.js');
const S = 6;
let ok = 0, fail = 0; const versions = new Set(), masks = new Set();
const samples = ['MDC', 'http://192.168.1.20:3000/report.html?id=MDC-7K3Q9P', 'https://compass.vitrox.edu.my/report.html?id=MDC-ABCDEF'];
for (let n = 1; n <= 196; n += 3) samples.push(Array.from({ length: n }, (_, i) => 'abcXYZ0123-_/:?=é'[(i * 7 + n) % 17]).join(''));
for (const t of samples) {
  const { size, modules, version, mask } = QR.encode(t);
  const n = (size + 8) * S, px = new Uint8ClampedArray(n * n * 4).fill(255);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (modules[y][x])
    for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) { const o = (((y + 4) * S + dy) * n + (x + 4) * S + dx) * 4; px[o] = px[o + 1] = px[o + 2] = 0; }
  const r = jsQR(px, n, n);
  if (r && r.data === t) { ok++; versions.add(version); masks.add(mask); } else { fail++; console.log('FAIL v' + version, 'mask' + mask, JSON.stringify(t).slice(0, 60), r && r.data); }
}
console.log({ ok, fail, versions: [...versions].sort((a, b) => a - b), masks: [...masks].sort() });
try { QR.encode('x'.repeat(300)); console.log('FAIL no error for too long'); } catch { console.log('too-long rejected'); }
