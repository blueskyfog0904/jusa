export const REPORT_FONT_SCALE = 1.5;

const buildScaledCalc = (fontSize: string, scale: number): string => {
    const value = Number.parseFloat(fontSize);
    if (!Number.isFinite(value) || value <= 0) {
        return fontSize;
    }

    return `calc(${value}px * var(--report-font-scale, ${scale}))`;
};

const normalizeScale = (rawScale: number): number => {
    if (!Number.isFinite(rawScale) || rawScale <= 0) {
        return 1;
    }

    return rawScale;
};

const toScaledPx = (fontSize: string, scale?: number): string => {
    const value = Number.parseFloat(fontSize);
    if (!Number.isFinite(value) || value <= 0) {
        return fontSize;
    }

    if (scale === undefined) {
        return buildScaledCalc(fontSize, REPORT_FONT_SCALE);
    }

    const normalizedScale = normalizeScale(scale);
    const scaled = value * normalizedScale;
    const fixed = Number.isInteger(scaled) ? scaled.toFixed(0) : scaled.toFixed(2);
    return `${fixed}px`;
};

export const getScaledReportFontPx = (fontSize: string, scale = REPORT_FONT_SCALE): string => {
    return toScaledPx(fontSize, scale);
};

export const REPORT_FONT_FAMILIES = {
    sans: "'Noto Sans KR', 'Pretendard', system-ui, sans-serif",
    serif: "'Noto Serif KR', Georgia, serif",
    monospace: "ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
} as const;

export const REPORT_FONT_WEIGHTS = {
    body: 400,
    strong: 700,
    heading: 600,
    title: 700,
} as const;

export const REPORT_FONT_SIZES = {
    body: getScaledReportFontPx('13.8px'),
    bodyLarge: getScaledReportFontPx('13.8px'),
    body12: getScaledReportFontPx('12.6px'),
    bodySmall: getScaledReportFontPx('10.2px'),
    bodyXSmall: getScaledReportFontPx('9.6px'),
    bodyLargeSmall: getScaledReportFontPx('10.8px'),
    bodyXXSmall: getScaledReportFontPx('9.0px'),
    bodyTiny: getScaledReportFontPx('7.2px'),
    titleSmall: getScaledReportFontPx('18px'),
    section: getScaledReportFontPx('20.4px'),
    sectionMedium: getScaledReportFontPx('18px'),
    sectionLarge: getScaledReportFontPx('24px'),
    sectionXLarge: getScaledReportFontPx('26.4px'),
    sectionSmall: getScaledReportFontPx('16.8px'),
    sectionXSmall: getScaledReportFontPx('13.8px'),
    tableBody: getScaledReportFontPx('12.6px'),
    micro: getScaledReportFontPx('7.2px'),
    chapterBody: getScaledReportFontPx('13.8px'),
    caption: getScaledReportFontPx('11.4px'),
    bodyMicro: getScaledReportFontPx('9px'),
    sectionHeadingLarge: getScaledReportFontPx('16.8px'),
} as const;

export const REPORT_LINE_HEIGHTS = {
    body: 2,
    title: 1.28,
    titleDense: 1.3,
    compact: 1.5,
    bodyDense: 1.9,
    display: 1.2,
    tight: 1.28,
    loose: 1.6,
} as const;

export const REPORT_CONTENT_SPACING = {
    paragraphSpacingMm: '4.4mm',
    pageTopPaddingMm: '10mm',
    pageBottomPaddingMm: '9mm',
} as const;

export const REPORT_CONTENT_TEXT_STYLE = Object.freeze({
    marginBottom: REPORT_CONTENT_SPACING.paragraphSpacingMm,
    marginTop: 0,
    fontFamily: REPORT_FONT_FAMILIES.sans,
    color: 'var(--text-primary)',
    fontSize: REPORT_FONT_SIZES.body,
    lineHeight: REPORT_LINE_HEIGHTS.body,
    fontWeight: REPORT_FONT_WEIGHTS.body,
    wordBreak: 'keep-all',
    textAlign: 'justify',
} as const);

export const REPORT_HEADING_TEXT_STYLE = Object.freeze({
    marginTop: 0,
    marginBottom: '1rem',
    color: 'var(--text-heading, #111827)',
    fontFamily: REPORT_FONT_FAMILIES.serif,
    lineHeight: REPORT_LINE_HEIGHTS.tight,
    fontWeight: REPORT_FONT_WEIGHTS.heading,
    wordBreak: 'keep-all',
} as const);

export const REPORT_SECTION_GAP = {
    layout: '4mm',
} as const;
