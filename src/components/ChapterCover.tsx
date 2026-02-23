'use client';

import React from 'react';
import { createReportPageStyle, reportSectionRule } from '@/lib/reportShellStyles';
import {
    REPORT_FONT_FAMILIES,
    REPORT_FONT_SIZES,
    getScaledReportFontPx,
    REPORT_FONT_WEIGHTS,
    REPORT_LINE_HEIGHTS,
} from '@/lib/reportTypography';

interface ChapterCoverProps {
    chapterNumber: number;
    title: string;
    subtitle?: string;
}

const CHAPTER_COVER_LAYOUT = {
    paddingTop: '10mm',
    paddingBottom: '9mm',
} as const;
const CHAPTER_COVER_NUMBER_SIZE = getScaledReportFontPx('10.8px');
const CHAPTER_COVER_NUMBER_LETTER_SPACING = '0.12em';
const CHAPTER_COVER_TITLE_SIZE = REPORT_FONT_SIZES.sectionXLarge;
const CHAPTER_COVER_SUBTITLE_SIZE = REPORT_FONT_SIZES.bodySmall;
const CHAPTER_COVER_FU_SIZE = getScaledReportFontPx('18px');

export default function ChapterCover({ chapterNumber, title, subtitle }: ChapterCoverProps) {
    const formattedNumber = String(chapterNumber).padStart(2, '0');

    return (
        <div
            style={{
                ...createReportPageStyle(),
                ...CHAPTER_COVER_LAYOUT,
                justifyContent: 'center',
                alignItems: 'center',
                textAlign: 'center',
                backgroundColor: '#f7f7f7',
            }}
        >
            <div
                style={{
                    borderLeft: '1px solid var(--border-light)',
                    borderRight: '1px solid var(--border-light)',
                    borderBottom: '1px solid var(--border-light)',
                    padding: '0 4mm 14mm',
                    width: '100%',
                    maxWidth: '120mm',
                    margin: '0 auto',
                    position: 'relative',
                    minHeight: '128mm',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: '#faf9f7',
                }}
            >
                <p
                    style={{
                        fontSize: CHAPTER_COVER_NUMBER_SIZE,
                        fontFamily: REPORT_FONT_FAMILIES.sans,
                        letterSpacing: CHAPTER_COVER_NUMBER_LETTER_SPACING,
                        color: 'var(--text-muted)',
                        marginBottom: '8mm',
                        fontWeight: REPORT_FONT_WEIGHTS.body,
                        textTransform: 'uppercase',
                    }}
                >
                    Part {formattedNumber}
                </p>

                <h1
                    style={{
                        fontFamily: REPORT_FONT_FAMILIES.serif,
                        fontSize: CHAPTER_COVER_TITLE_SIZE,
                        fontWeight: REPORT_FONT_WEIGHTS.title,
                        letterSpacing: '-0.01em',
                        lineHeight: REPORT_LINE_HEIGHTS.display,
                        marginBottom: '6mm',
                        color: 'var(--text-heading, #111827)',
                    }}
                >
                    {title}
                </h1>

                <div style={reportSectionRule} />

                {subtitle ? (
                    <p
                        style={{
                            fontSize: CHAPTER_COVER_SUBTITLE_SIZE,
                            letterSpacing: '0.08em',
                            color: 'var(--text-muted)',
                            marginTop: '4mm',
                            fontFamily: REPORT_FONT_FAMILIES.sans,
                            fontWeight: REPORT_FONT_WEIGHTS.body,
                        }}
                    >
                        {subtitle}
                    </p>
                ) : null}

                <div
                    style={{
                        position: 'absolute',
                        left: '50%',
                        top: '108%',
                        transform: 'translateX(-50%)',
                        width: '46px',
                        height: '46px',
                        borderRadius: '999px',
                        border: '1px solid #d97706',
                        color: '#b45309',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: REPORT_FONT_FAMILIES.serif,
                        lineHeight: 1,
                        fontWeight: REPORT_FONT_WEIGHTS.heading,
                        fontSize: CHAPTER_COVER_FU_SIZE,
                        background: '#fff',
                    }}
                >
                    福
                </div>
            </div>
        </div>
    );
}
