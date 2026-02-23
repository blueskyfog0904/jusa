import fs from 'node:fs';
import * as pdfjsLib from './node_modules/pdfjs-dist/legacy/build/pdf.mjs';

const encoded = process.argv[2];
const pages = Number(process.argv[3] || 4);
if (!encoded) {
  console.error('missing file arg');
  process.exit(1);
}
const file = Buffer.from(encoded, 'base64').toString('utf8');
const data = new Uint8Array(fs.readFileSync(file));
const doc = await pdfjsLib.getDocument({ data }).promise;
for (let i = 1; i <= Math.min(doc.numPages, pages); i++) {
  const page = await doc.getPage(i);
  const text = await page.getTextContent();
  const lines = text.items
    .map((it) => ({
      str: String(it.str || ''),
      y: Math.round((it.transform?.[5] || 0) * 10) / 10,
      x: Math.round((it.transform?.[4] || 0) * 10) / 10,
      fs: Math.round((it.transform?.[0] || 0) * 10) / 10,
      font: String(it.fontName || ''),
    }))
    .filter((it) => it.str.trim())
    .sort((a, b) => b.y - a.y || a.x - b.x);

  console.log(`\n--- page ${i} total=${lines.length} ---`);
  lines.slice(0, 80).forEach((it, idx) => {
    console.log(`${String(idx + 1).padStart(2, '0')} y:${it.y} x:${it.x} fs:${it.fs} f:${it.font} :: ${it.str}`);
  });
}
