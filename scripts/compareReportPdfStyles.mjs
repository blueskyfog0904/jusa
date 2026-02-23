#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const args = process.argv.slice(2);
if (args.length < 2) {
    console.error('Usage: node scripts/compareReportPdfStyles.mjs <basePdf> <targetPdf> [pages=8]');
    process.exit(1);
}

const [basePdf, targetPdf, pageLimitArg] = args;
const pageLimit = Number.parseInt(pageLimitArg ?? '8', 10) || 8;

function normalizeFont(fontName = 'unknown') {
    return fontName.toLowerCase().trim();
}

function round2(value) {
    return Math.round((value ?? 0) * 10) / 10;
}

async function inspectPdf(filePath) {
    const absolutePath = path.resolve(filePath);
    const data = new Uint8Array(fs.readFileSync(absolutePath));
    const doc = await pdfjsLib.getDocument({ data }).promise;

    const fontCounts = new Map();
    let textCount = 0;
    const firstTexts = [];
    const firstHeaders = [];
    const pageFontSamples = [];

    for (let pageIndex = 1; pageIndex <= doc.numPages; pageIndex += 1) {
        const page = await doc.getPage(pageIndex);
        const textContent = await page.getTextContent();
        const items = textContent.items.map((item) => {
            const style = textContent.styles[item.fontName];
            const font = normalizeFont(style?.fontFamily);
            const size = round2(item.transform?.[0] ?? 0);
            return {
                str: item.str,
                text: item.str,
                font,
                size,
                x: round2(item.transform?.[4] ?? 0),
                y: round2(item.transform?.[5] ?? 0),
            };
        }).filter((item) => item.str && item.str.trim().length > 0);

        const sortedByY = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
        textCount += sortedByY.length;

        if (pageIndex <= pageLimit) {
            firstTexts.push(sortedByY.slice(0, 16));
        }

        if (pageIndex <= 3) {
            firstHeaders.push({
                page: pageIndex,
                first: sortedByY[0]?.text || '',
                font: sortedByY[0]?.font || 'unknown',
                size: sortedByY[0]?.size || 0,
            });
        }

        items.forEach((item) => {
            const key = `${item.font}@${item.size}`;
            fontCounts.set(key, (fontCounts.get(key) || 0) + 1);
        });

        pageFontSamples.push({
            page: pageIndex,
            totalItems: sortedByY.length,
            topFonts: [...new Set(sortedByY.slice(0, 10).map((item) => `${item.font}@${item.size}`))],
            yRange: sortedByY.length > 0
                ? {
                    top: sortedByY[0]?.y,
                    bottom: sortedByY[sortedByY.length - 1]?.y,
                }
                : null,
        });
    }

    const topFonts = [...fontCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);

    return {
        file: path.basename(absolutePath),
        path: absolutePath,
        pages: doc.numPages,
        totalTextItems: textCount,
        topFonts,
        firstHeaders,
        firstTexts,
        pageFontSamples,
    };
}

const [base, current] = await Promise.all([inspectPdf(basePdf), inspectPdf(targetPdf)]);

console.log(`\n${base.file}`);
console.log('pages:', base.pages);
console.log('text items:', base.totalTextItems);
console.log('first page header:', base.firstHeaders);
console.log('top font/size:', base.topFonts);

console.log(`\n${current.file}`);
console.log('pages:', current.pages);
console.log('text items:', current.totalTextItems);
console.log('first page header:', current.firstHeaders);
console.log('top font/size:', current.topFonts);

console.log('\n==== Top font diff (base -> current) ====');
const baseFontMap = new Map(base.topFonts);
current.topFonts.forEach(([key, count]) => {
    const b = baseFontMap.get(key) || 0;
    const delta = b - count;
    if (delta !== 0) {
        console.log(`${key}: ${delta > 0 ? '+' : ''}${delta}`);
    }
    baseFontMap.delete(key);
});
baseFontMap.forEach((count, key) => {
    console.log(`${key}: +${count}`);
});

console.log('\n==== First-page leading text compare ====');
for (let i = 0; i < base.firstHeaders.length && i <= 2; i += 1) {
    const b = base.firstHeaders[i];
    const c = current.firstHeaders[i];
    if (!b || !c) {
        continue;
    }
    console.log(`page ${i + 1}:`);
    console.log(`  base -> "${b.first}" (${b.font}@${b.size})`);
    console.log(`  current -> "${c.first}" (${c.font}@${c.size})`);
}
