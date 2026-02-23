const fs = require('fs');
const path = require('path');
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.mjs');

async function run() {
  const filePath = '/Users/mac/Documents/project/saju/김광현_남_19850904_65a20c85_0108.pdf';
  const maxPages = 8;
  const data = new Uint8Array(fs.readFileSync(path.resolve(filePath)));
  const doc = await pdfjsLib.getDocument({ data }).promise;
  const total = doc.numPages;
  console.log('pages', total);

  for (let p = 1; p <= Math.min(total, maxPages); p += 1) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const items = tc.items.map((it) => ({
      text: it.str,
      size: Math.round((it.transform?.[0] ?? 0) * 10) / 10,
      font: tc.styles[it.fontName]?.fontFamily || 'unknown',
      y: it.transform?.[5] ?? 0,
      x: it.transform?.[4] ?? 0,
    }));

    items.sort((a, b) => b.y - a.y || a.x - b.x);
    console.log(`\n-- page ${p} --`);
    items.slice(0, 80).forEach((item) => {
      if (item.text && item.text.trim()) {
        console.log(`${item.text}\t${item.font}@${item.size}\t(${item.x.toFixed(1)},${item.y.toFixed(1)})`);
      }
    });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
