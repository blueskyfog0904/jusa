import type { CSSProperties } from 'react';
import { REPORT_FONT_FAMILIES, REPORT_FONT_SIZES, REPORT_FONT_WEIGHTS, REPORT_LINE_HEIGHTS } from '@/lib/reportTypography';

export const REPORT_PAGE = {
    width: '210mm',
    height: '297mm',
    contentHorizontalPadding: '10.5mm',
    contentVerticalPadding: '11mm',
};

export const REPORT_MM_TO_PX = 96 / 25.4;
export const REPORT_PAGE_WIDTH_PX = Math.round(210 * REPORT_MM_TO_PX);
export const REPORT_PAGE_HEIGHT_PX = Math.round(297 * REPORT_MM_TO_PX);
export const REPORT_PAGE_HORIZONTAL_PADDING_PX = Math.round(
    Number.parseFloat(REPORT_PAGE.contentHorizontalPadding) * REPORT_MM_TO_PX
);
export const REPORT_PAGE_CONTENT_WIDTH_PX = Math.max(
    1,
    REPORT_PAGE_WIDTH_PX - REPORT_PAGE_HORIZONTAL_PADDING_PX * 2
);
export const REPORT_PAGE_VERTICAL_PADDING_PX = Math.round(
    Number.parseFloat(REPORT_PAGE.contentVerticalPadding) * 2 * REPORT_MM_TO_PX
);
export const REPORT_PAGE_CONTENT_HEIGHT_PX = Math.max(
    1,
    REPORT_PAGE_HEIGHT_PX - REPORT_PAGE_VERTICAL_PADDING_PX
);

export const CHAPTER_PAGE_HEADER_RESERVE_PX = 285;
export const CHAPTER_FIRST_PAGE_BODY_PX = Math.max(
    1,
    Math.round(REPORT_PAGE_CONTENT_HEIGHT_PX - CHAPTER_PAGE_HEADER_RESERVE_PX)
);
export const CHAPTER_CONTINUED_BODY_PX = Math.max(
    1,
    Math.round(REPORT_PAGE_CONTENT_HEIGHT_PX - 265)
);

const shellBase: CSSProperties = {
    width: REPORT_PAGE.width,
    maxWidth: REPORT_PAGE.width,
    minWidth: REPORT_PAGE.width,
    height: REPORT_PAGE.height,
    maxHeight: REPORT_PAGE.height,
    minHeight: REPORT_PAGE.height,
    margin: '0 auto',
    padding: `${REPORT_PAGE.contentVerticalPadding} ${REPORT_PAGE.contentHorizontalPadding}`,
    boxSizing: 'border-box',
    backgroundColor: '#ffffff',
    border: 'none',
    borderRadius: '0',
    boxShadow: 'none',
    position: 'relative',
    overflow: 'visible',
    pageBreakInside: 'avoid',
    breakInside: 'avoid',
    pageBreakAfter: 'always',
    breakAfter: 'page',
    color: 'var(--text-primary)',
    fontFamily: REPORT_FONT_FAMILIES.sans,
    fontSize: REPORT_FONT_SIZES.body,
    lineHeight: REPORT_LINE_HEIGHTS.body,
    fontWeight: REPORT_FONT_WEIGHTS.body,
    display: 'flex',
    flexDirection: 'column',
};

export const createReportPageStyle = (opts: {
    pageBreakAfter?: 'auto' | 'always';
    shadow?: boolean;
    withPadding?: boolean;
    withBottomMargin?: boolean;
} = {}): CSSProperties => {
    const style: CSSProperties = {
        ...shellBase,
    };

    if (opts.pageBreakAfter === 'auto') {
        style.pageBreakAfter = 'auto';
        style.breakAfter = 'auto';
    }

    if (opts.shadow === false) {
        style.boxShadow = 'none';
    }

    if (opts.withPadding === false) {
        style.padding = '0';
    }

    if (opts.withBottomMargin === false) {
        style.marginBottom = '0';
    }

    return style;
};

export const reportSectionRule: CSSProperties = {
    height: '1px',
    backgroundColor: '#e5e7eb',
    margin: '0.95rem 0',
};

export const reportDarkRule: CSSProperties = {
    height: '2px',
    backgroundColor: 'var(--text-heading, #1f2937)',
    margin: '1.05rem 0',
};

export const reportSubtleBg: CSSProperties = {
    backgroundColor: '#f5f7f9',
};
