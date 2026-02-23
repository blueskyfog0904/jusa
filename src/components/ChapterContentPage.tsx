'use client';

import React from 'react';
import {
    createReportPageStyle,
    CHAPTER_CONTINUED_BODY_PX,
    CHAPTER_FIRST_PAGE_BODY_PX,
    REPORT_PAGE_CONTENT_WIDTH_PX,
    reportDarkRule,
    reportSectionRule,
} from '@/lib/reportShellStyles';
import {
    REPORT_CONTENT_SPACING,
    REPORT_CONTENT_TEXT_STYLE,
    REPORT_FONT_FAMILIES,
    REPORT_FONT_WEIGHTS,
    REPORT_FONT_SIZES,
    REPORT_LINE_HEIGHTS,
    getScaledReportFontPx,
} from '@/lib/reportTypography';
import { parseContentLines } from '@/lib/reportTextParser';

export interface ChapterContentSection {
    chapter_number?: string;
    sub_chapter_title?: string;
    section_title?: string;
    content?: string;
}

export interface ChapterContentData {
    section_title: string;
    subsections?: ChapterContentSection[];
    chapter_number?: string;
    sub_chapter_title?: string;
    content?: string;
}

export interface ChapterContentPageProps {
    data: ChapterContentData;
    chapterNumber?: number;
}

type ParsedBlock = {
    text: string;
};

type TocSplit = ParsedBlock[];

type SectionMeta = {
    chapterId: string;
    sectionTitle: string;
    subChapterTitle: string;
};

type SectionPage = {
    section: SectionMeta;
    blocks: TocSplit;
    pageIndex: number;
    sectionIndex: number;
    isContinuation: boolean;
};

const CHAPTER_PART_HEADER_MAX_CHARS = 120;
const CONTENT_PARAGRAPH_MARGIN_BOTTOM_PX = Math.round(parseFloat(REPORT_CONTENT_SPACING.paragraphSpacingMm) * 3.7795275591);
const CHAPTER_META_CHAPTER_SIZE = getScaledReportFontPx('9.6px');
const CHAPTER_META_TITLE_SIZE = REPORT_FONT_SIZES.sectionMedium;
const CHAPTER_META_CHAPTER_FONT = REPORT_FONT_FAMILIES.sans;
const CHAPTER_META_CHAPTER_WEIGHT = REPORT_FONT_WEIGHTS.heading;
const CHAPTER_CONTENT_FONT_SIZE = REPORT_FONT_SIZES.chapterBody;
const CHAPTER_CONTENT_PARAGRAPH_STYLE = {
    ...REPORT_CONTENT_TEXT_STYLE,
    color: 'var(--text-primary)',
    fontFamily: REPORT_FONT_FAMILIES.sans,
    fontSize: CHAPTER_CONTENT_FONT_SIZE,
    fontWeight: REPORT_FONT_WEIGHTS.body,
    lineHeight: REPORT_LINE_HEIGHTS.body,
    marginTop: 0,
    marginBottom: `${CONTENT_PARAGRAPH_MARGIN_BOTTOM_PX}px`,
    textAlign: 'justify',
    wordBreak: 'keep-all',
    textIndent: '1.2em',
} as const;
const CHAPTER_CONTENT_LAYOUT = {
    gap: '4mm',
    paddingTop: REPORT_CONTENT_SPACING.pageTopPaddingMm,
    paddingBottom: REPORT_CONTENT_SPACING.pageBottomPaddingMm,
} as const;

const MEASURE_CACHE = new Map<string, number>();

type MeasureHost = {
    wrapper: HTMLDivElement;
    paragraph: HTMLParagraphElement;
};

const measureHostCache: { host: MeasureHost | null } = { host: null };

const getMeasureHost = (): MeasureHost | null => {
    if (typeof document === 'undefined') {
        return null;
    }

    if (measureHostCache.host) {
        return measureHostCache.host;
    }

    const wrapper = document.createElement('div');
    wrapper.style.position = 'fixed';
    wrapper.style.top = '-99999px';
    wrapper.style.left = '-99999px';
    wrapper.style.width = `${REPORT_PAGE_CONTENT_WIDTH_PX}px`;
    wrapper.style.padding = '0';
    wrapper.style.margin = '0';
    wrapper.style.overflow = 'hidden';
    wrapper.style.visibility = 'hidden';
    wrapper.style.pointerEvents = 'none';
    wrapper.style.fontFamily = CHAPTER_CONTENT_PARAGRAPH_STYLE.fontFamily;
    wrapper.style.fontSize = CHAPTER_CONTENT_PARAGRAPH_STYLE.fontSize;
    wrapper.style.lineHeight = CHAPTER_CONTENT_PARAGRAPH_STYLE.lineHeight.toString();
    wrapper.style.wordBreak = CHAPTER_CONTENT_PARAGRAPH_STYLE.wordBreak as string;
    wrapper.style.boxSizing = 'border-box';

    const p = document.createElement('p');
    p.style.width = '100%';
    p.style.marginTop = `${CHAPTER_CONTENT_PARAGRAPH_STYLE.marginTop || 0}`;
    p.style.marginBottom = `${CHAPTER_CONTENT_PARAGRAPH_STYLE.marginBottom}`;
    p.style.padding = '0';
    p.style.whiteSpace = 'normal';
    p.style.fontFamily = CHAPTER_CONTENT_PARAGRAPH_STYLE.fontFamily;
    p.style.fontSize = CHAPTER_CONTENT_PARAGRAPH_STYLE.fontSize;
    p.style.lineHeight = String(CHAPTER_CONTENT_PARAGRAPH_STYLE.lineHeight);
    p.style.fontWeight = String(CHAPTER_CONTENT_PARAGRAPH_STYLE.fontWeight);
    p.style.wordBreak = CHAPTER_CONTENT_PARAGRAPH_STYLE.wordBreak as string;
    p.style.textAlign = CHAPTER_CONTENT_PARAGRAPH_STYLE.textAlign as string;
    p.style.color = CHAPTER_CONTENT_PARAGRAPH_STYLE.color as string;
    p.style.textIndent = CHAPTER_CONTENT_PARAGRAPH_STYLE.textIndent as string;

    wrapper.appendChild(p);
    document.body.appendChild(wrapper);

    measureHostCache.host = {
        wrapper,
        paragraph: p,
    };

    return measureHostCache.host;
};

const normalizeText = (raw: unknown): string => {
    if (raw === null || raw === undefined) return '';
    if (typeof raw !== 'string') return String(raw).trim();
    return raw.trim();
};

const removeJsonArtifactLines = (line: string): string => {
    const trimmed = line.replace(/\\"/g, '"').trim();
    if (!trimmed) return '';

    const metaLineMatch = trimmed.match(
        /^"?(chapter_number|sub_chapter_title|section_title|content)"?\s*:\s*(.*)$/i
    );
    if (metaLineMatch) {
        const value = metaLineMatch[2]
            .trim()
            .replace(/,$/g, '')
            .replace(/^"(.*)"$/g, '$1');
        if (!value) return '';
        return value;
    }

    if (/^[\[\]{}\s,]+$/.test(trimmed)) {
        return '';
    }

    if (/^[\{\[]\s*$/gm.test(trimmed) || /^[\}\]]\s*,?$/.test(trimmed)) {
        return '';
    }

    return trimmed;
};

const parseContent = (rawContent: unknown): string => parseContentLines(rawContent);

const decodePresentationEscapes = (value: string): string => value
    .replace(/\\"/g, '"')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t');

const getParagraphHeight = (text: string): number => {
    if (!text) return 0;

    const cacheKey = `${text.slice(0, 200)}__${text.length}`;
    const cached = MEASURE_CACHE.get(cacheKey);
    if (cached !== undefined) {
        return cached;
    }

    if (typeof document === 'undefined') {
        const charsPerLine = Math.max(14, text.length / 80);
        const lineHeightPx = Math.round(parseFloat(CHAPTER_CONTENT_FONT_SIZE) * REPORT_LINE_HEIGHTS.body);
        const lines = Math.max(1, Math.ceil(text.length / charsPerLine));
        const height = lines * lineHeightPx + CONTENT_PARAGRAPH_MARGIN_BOTTOM_PX;
        MEASURE_CACHE.set(cacheKey, height);
        return height;
    }

    const measureHost = getMeasureHost();
    if (!measureHost) {
        const charsPerLine = Math.max(14, text.length / 80);
        const lineHeightPx = Math.round(parseFloat(CHAPTER_CONTENT_FONT_SIZE) * REPORT_LINE_HEIGHTS.body);
        const lines = Math.max(1, Math.ceil(text.length / charsPerLine));
        const height = lines * lineHeightPx + CONTENT_PARAGRAPH_MARGIN_BOTTOM_PX;
        MEASURE_CACHE.set(cacheKey, height);
        return height;
    }

    measureHost.paragraph.textContent = text;
    const height = Math.ceil(measureHost.paragraph.scrollHeight);

    const finalHeight = Math.max(1, height);
    MEASURE_CACHE.set(cacheKey, finalHeight);
    return finalHeight;
};

const splitTextByFit = (text: string, limitPx: number): ParsedBlock[] => {
    const normalized = text.trim();
    if (!normalized) return [];

    const quickHeight = getParagraphHeight(normalized);
    if (quickHeight <= limitPx) {
        return [{ text: normalized }];
    }

    const rawWords = normalized.split(/\s+/).filter(Boolean);
    if (rawWords.length <= 1) {
        const splitPoint = Math.max(1, Math.floor(normalized.length / 2));
        return [
            { text: normalized.slice(0, splitPoint).trim() },
            { text: normalized.slice(splitPoint).trim() },
        ];
    }

    const chunks: ParsedBlock[] = [];
    const words = [...rawWords];
    let cursor = 0;

    while (cursor < words.length) {
        let low = 1;
        let high = words.length - cursor;
        let fitWords = 0;

        while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            const candidate = words.slice(cursor, cursor + mid).join(' ').trim();
            const candidateHeight = getParagraphHeight(candidate);

            if (candidateHeight <= limitPx) {
                fitWords = mid;
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }

        if (fitWords <= 0) {
            fitWords = 1;
        }

        if (fitWords === words.length - cursor) {
            chunks.push({ text: words.slice(cursor).join(' ') });
            break;
        }

        if (fitWords <= 1) {
            const head = words[cursor];
            if (!head) break;

            if (head.length > 1) {
                const half = Math.max(1, Math.floor(head.length / 2));
                chunks.push({ text: head.slice(0, half) });
                words[cursor] = head.slice(half);
                if (!words[cursor]) {
                    cursor += 1;
                }
            } else {
                chunks.push({ text: head });
                cursor += 1;
            }
            continue;
        }

        chunks.push({ text: words.slice(cursor, cursor + fitWords).join(' ') });
        cursor += fitWords;
    }

    return chunks.flatMap((chunk) => {
        const chunkHeight = getParagraphHeight(chunk.text);
        if (chunkHeight <= limitPx) {
            return [chunk];
        }

        const charParts = splitTextByFit(chunk.text, limitPx);
        if (charParts.length > 0) {
            return charParts;
        }

        return [chunk];
    });
};

const estimateBlockHeight = (block: ParsedBlock): number => getParagraphHeight(block.text);

const splitSafeByHeight = (block: ParsedBlock, limitPx: number): ParsedBlock[] => {
    if (!block.text) return [];
    return splitTextByFit(block.text, limitPx);
};

const chunkBlocks = (blocks: ParsedBlock[], firstPageLimitPx: number, continuedLimitPx: number): TocSplit[] => {
    if (blocks.length === 0) {
        return [];
    }

    const pages: TocSplit[] = [[]];
    let usedHeight = 0;
    let isFirstPage = true;

    blocks.forEach((block) => {
        const pageLimitPx = isFirstPage ? firstPageLimitPx : continuedLimitPx;
        const safeSplit = splitSafeByHeight(block, pageLimitPx);

        safeSplit.forEach((part) => {
            const blockHeight = estimateBlockHeight(part);

            if (pages[pages.length - 1].length > 0 && usedHeight + blockHeight > pageLimitPx) {
                pages.push([]);
                usedHeight = 0;
                isFirstPage = false;
            }

            pages[pages.length - 1].push(part);
            usedHeight += blockHeight;
        });
    });

    return pages;
};

const parseBlocks = (rawText: string): ParsedBlock[] => {
    const parsedText = parseContent(rawText);
    if (!parsedText) return [];

    const normalizeLine = (line: string) => line
        .replace(/^-\s+/, '')
        .replace(/^\*\s+/, '')
        .replace(/^•\s+/, '')
        .replace(/^\d+\.\s*/, '')
        .replace(/^【\s*/, '')
        .replace(/^「\s*/, '')
        .replace(/^#{1,4}\s*/, '')
        .trim();

    const normalizedRows = parsedText
        .replace(/\r/g, '')
        .split('\n')
        .map((line) => decodePresentationEscapes(line))
        .flatMap((line) => line.split('\n'))
        .map(removeJsonArtifactLines)
        .map((line) => line.trim())
        .map(normalizeLine)
        .map((line) => line.trim())
        .filter((line) => !/^CHAPTER\s+\d+(?:-\d+)?\b/i.test(line))
        .filter((line) => !/^Part\s+\d+\b/i.test(line));

    if (!normalizedRows.length) return [];

    const blocks: ParsedBlock[] = [];
    let currentParagraph: string[] = [];

    const flushParagraph = () => {
        if (!currentParagraph.length) return;
        const merged = currentParagraph.join(' ').trim();
        if (merged.length > 0) {
            blocks.push({ text: merged });
        }
        currentParagraph = [];
    };

    normalizedRows.forEach((row, index, rows) => {
        const nextIsBoundary = rows[index + 1] === '';
        if (!row.length) {
            flushParagraph();
            return;
        }

        currentParagraph.push(row);

        if (nextIsBoundary) {
            flushParagraph();
        }
    });

    flushParagraph();

    if (!blocks.length) return [];

    return blocks;
};

const stripMarkdownEmphasis = (value: string): string => value
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .trim();

const renderBlock = (block: ParsedBlock, pageIndex: number, blockIndex: number) => {
    const keyBase = `${pageIndex}-${blockIndex}`;

    const plainText = stripMarkdownEmphasis(block.text);

    const baseStyle = CHAPTER_CONTENT_PARAGRAPH_STYLE;
    return (
        <p
            key={keyBase}
            style={baseStyle}
        >
            {plainText}
        </p>
    );
};

const normalizeSectionTitle = (value?: string | null) =>
    (typeof value === 'string' && value.trim()) ? value.trim() : '사주 분석';

const normalizeChapterNumber = (
    section: ChapterContentSection,
    fallbackIndex: number,
    fallbackChapterNumber?: number
): string => {
    if (section.chapter_number && section.chapter_number.trim()) {
        const rawNumber = section.chapter_number.trim();
        const match = rawNumber.match(/^(\d+)(?:-(\d+))?$/);
        if (match) {
            const part = String(parseInt(match[1], 10));
            if (match[2]) {
                const sub = String(parseInt(match[2], 10));
                return `${part}-${sub}`;
            }
            return part;
        }
        return rawNumber.replace(/\s+/g, '');
    }

    if (fallbackChapterNumber && fallbackChapterNumber > 0) {
        return `${fallbackChapterNumber}-${fallbackIndex + 1}`;
    }

    const fallbackNumber = Math.max(1, fallbackIndex + 1);
    return `${fallbackNumber}-1`;
};

const normalizeSubsections = (data: ChapterContentData): ChapterContentSection[] => {
    if (data.subsections && data.subsections.length > 0) {
        return data.subsections.filter((s): s is ChapterContentSection => Boolean(s));
    }

    return [{
        chapter_number: data.chapter_number,
        sub_chapter_title: data.sub_chapter_title,
        section_title: data.section_title,
        content: data.content ?? '',
    }];
};

const ChapterMetaHeader = ({ section, isContinuation }: { section: SectionMeta; isContinuation: boolean }) => {
    const chapterCode = section.chapterId.length > CHAPTER_PART_HEADER_MAX_CHARS
        ? section.chapterId.slice(0, CHAPTER_PART_HEADER_MAX_CHARS)
        : section.chapterId;
    const chapterTitle = isContinuation
        ? `${chapterCode} (계속)`
        : chapterCode;

    return (
        <header style={{ textAlign: 'center', marginBottom: '4mm' }}>
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        fontSize: CHAPTER_META_CHAPTER_SIZE,
                        fontFamily: REPORT_FONT_FAMILIES.sans,
                        fontWeight: REPORT_FONT_WEIGHTS.body,
                        color: 'var(--text-secondary)',
                        letterSpacing: '0.04em',
                        wordBreak: 'keep-all',
                    flexWrap: 'wrap',
                }}
                >
                <span style={{ fontFamily: CHAPTER_META_CHAPTER_FONT, fontWeight: CHAPTER_META_CHAPTER_WEIGHT }}>
                    CHAPTER {chapterTitle} {section.sectionTitle}
                </span>
            </div>

            <h1
                style={{
                    fontFamily: REPORT_FONT_FAMILIES.serif,
                    marginTop: '2.8mm',
                    marginBottom: '3mm',
                    fontSize: CHAPTER_META_TITLE_SIZE,
                    fontWeight: REPORT_FONT_WEIGHTS.title,
                    letterSpacing: '-0.02em',
                    lineHeight: REPORT_LINE_HEIGHTS.tight,
                    wordBreak: 'keep-all',
                }}
            >
                {section.subChapterTitle}
            </h1>

            <div style={reportDarkRule} />
            <div style={reportSectionRule} />
        </header>
    );
};

export default function ChapterContentPage({ data, chapterNumber }: ChapterContentPageProps) {
    const rawSections = normalizeSubsections(data);

    const sectionPages: SectionPage[] = rawSections.flatMap((section, sectionIndex) => {
        const chapterMeta: SectionMeta = {
            chapterId: normalizeChapterNumber(section, sectionIndex, chapterNumber),
            sectionTitle: normalizeSectionTitle(section.section_title),
            subChapterTitle: normalizeSectionTitle(section.sub_chapter_title ?? section.section_title),
        };

        const blocks = parseBlocks(normalizeText(section.content));
        const blocksWithChunk = chunkBlocks(
            blocks.length > 0
                ? blocks
                : [{ text: '분석 내용이 없습니다.' }],
            CHAPTER_FIRST_PAGE_BODY_PX,
            CHAPTER_CONTINUED_BODY_PX
        );

        return blocksWithChunk.map((pageBlocks, pageIndex) => ({
            section: chapterMeta,
            blocks: pageBlocks,
            pageIndex,
            sectionIndex,
            isContinuation: pageIndex > 0,
        }));
    });

    if (!sectionPages.length) {
        return null;
    }

    return (
        <>
            {sectionPages.map((item, index) => {
                const isLast = index === sectionPages.length - 1;
                return (
                    <section
                        key={`${item.sectionIndex}-${item.section.chapterId}-${item.pageIndex}`}
                        className="report-page-shell"
                        style={{
                            ...createReportPageStyle(),
                            ...CHAPTER_CONTENT_LAYOUT,
                            pageBreakAfter: isLast ? 'auto' : 'always',
                            breakAfter: isLast ? 'auto' : 'page',
                        }}
                    >
                        <ChapterMetaHeader
                            section={item.section}
                            isContinuation={item.isContinuation}
                        />

                        <main style={{ flex: 1 }}>
                            {item.blocks.map((block, idx) => renderBlock(block, item.pageIndex, idx))}
                        </main>
                    </section>
                );
            })}
        </>
    );
}
