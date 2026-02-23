'use client';

import React from 'react';
import { createReportPageStyle, reportSectionRule } from '@/lib/reportShellStyles';
import {
    REPORT_FONT_FAMILIES,
    REPORT_FONT_SIZES,
    REPORT_FONT_WEIGHTS,
    REPORT_LINE_HEIGHTS,
    getScaledReportFontPx,
} from '@/lib/reportTypography';

// --- Types ---
export interface SajuPillar {
    gan: string;
    ji: string;
    ganKo: string;
    jiKo: string;
    ganElement: 'Wood' | 'Fire' | 'Earth' | 'Metal' | 'Water';
    jiElement: 'Wood' | 'Fire' | 'Earth' | 'Metal' | 'Water';
    tenGod: string;
    jiTenGod: string;
    twelveStar: string;
    shinsal: string[];
}

export interface FiveElementData {
    element: 'Wood' | 'Fire' | 'Earth' | 'Metal' | 'Water';
    name: string;
    percentage: number;
    count: number;
}

export interface DetailAnalysis {
    category: string;
    title: string;
    summary: string;
    content: string[];
}

export interface FortuneFlow {
    age: number;
    year: number;
    gan: string;
    ji: string;
    tenGod: string;
    description: string;
}

export interface SajuReportProps {
    userInfo: {
        name: string;
        birthDate: string;
        birthTime: string;
        gender: 'Male' | 'Female';
    };
    pillars: {
        year: SajuPillar;
        month: SajuPillar;
        day: SajuPillar;
        time: SajuPillar | null;
    };
    timeUnknown?: boolean;
    fiveElements: FiveElementData[];
    details: DetailAnalysis[];
    fortuneFlow: FortuneFlow[];
}

// --- Element Color Mapping ---
const ELEMENT_HEX_COLORS: Record<string, string> = {
    Wood: '#059669',
    Fire: '#f43f5e',
    Earth: '#ca8a04',
    Metal: '#334155',
    Water: '#2563eb',
};

const SAJU_PAGE_LAYOUT = {
    gap: '4mm',
    paddingTop: '10mm',
    paddingBottom: '9mm',
} as const;
const SAJU_LABEL_SIZE = REPORT_FONT_SIZES.bodyXXSmall;
const SAJU_TITLE_SIZE = REPORT_FONT_SIZES.section;
const SAJU_SUBTITLE_SIZE = REPORT_FONT_SIZES.bodyMicro;
const SAJU_TABLE_LABEL_SIZE = REPORT_FONT_SIZES.tableBody;
const SAJU_YONGSHIN_TITLE_SIZE = getScaledReportFontPx('15px');
const SAJU_TABLE_META_SIZE = getScaledReportFontPx('11.4px');
const SAJU_TABLE_HANJA_SIZE = REPORT_FONT_SIZES.body;

export default function SajuReport({
    userInfo,
    pillars,
}: SajuReportProps) {
    const yongshinData = [
        { label: '용신', element: 'Fire', char: '火' },
        { label: '희신', element: 'Wood', char: '木' },
        { label: '기신', element: 'Water', char: '水' },
        { label: '구신', element: 'Metal', char: '金' },
        { label: '한신', element: 'Earth', char: '土' },
    ];

    const pillarList: (SajuPillar | null)[] = [pillars.time, pillars.day, pillars.month, pillars.year];
    const pillarLabels = ['시주', '일주', '월주', '년주'];

    return (
        <div style={{
            ...createReportPageStyle(),
            ...SAJU_PAGE_LAYOUT,
            backgroundColor: '#fff',
            pageBreakAfter: 'always',
            pageBreakInside: 'avoid',
            breakAfter: 'page',
        }}>
            <header style={{ textAlign: 'center', marginBottom: '6mm' }}>
                <p style={{
                    fontSize: SAJU_LABEL_SIZE,
                    fontFamily: REPORT_FONT_FAMILIES.sans,
                    fontWeight: REPORT_FONT_WEIGHTS.body,
                    color: 'var(--text-secondary)',
                    letterSpacing: '0.2em',
                    marginBottom: '2mm',
                    textTransform: 'uppercase',
                }}>
                    The Destiny Chart
                </p>
                <h1
                    style={{
                        fontFamily: REPORT_FONT_FAMILIES.serif,
                        fontSize: SAJU_TITLE_SIZE,
                        fontWeight: REPORT_FONT_WEIGHTS.title,
                        marginBottom: '2mm',
                        letterSpacing: '-0.02em',
                    }}
                >
                    사주원국표
                </h1>
                <p style={{
                    fontSize: SAJU_SUBTITLE_SIZE,
                    fontFamily: REPORT_FONT_FAMILIES.sans,
                    fontWeight: REPORT_FONT_WEIGHTS.body,
                    color: 'var(--text-secondary)',
                    marginBottom: '4mm',
                    lineHeight: REPORT_LINE_HEIGHTS.compact,
                }}>
                    {userInfo.name} ({userInfo.gender === 'Male' ? '남성' : '여성'}) · 양력 {userInfo.birthDate} · 출생시 {userInfo.birthTime}
                </p>
                <div style={reportSectionRule} />
            </header>

            <div style={{
                border: '1px solid var(--border-light)',
                borderRadius: '0.75rem',
                overflow: 'hidden',
                marginBottom: '4mm',
            }}>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '0.9fr repeat(4, 1fr)',
                    textAlign: 'center',
                    padding: '6px 0',
                    borderBottom: '2px solid var(--border-light)',
                    background: '#f8fafc',
                    fontSize: SAJU_TABLE_LABEL_SIZE,
                    fontFamily: REPORT_FONT_FAMILIES.sans,
                    color: '#64748b',
                    fontWeight: REPORT_FONT_WEIGHTS.strong,
                }}>
                    <div style={{}}>{/* label */}</div>
                    {pillarLabels.map((label) => (
                        <div key={label}>{label}</div>
                    ))}
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '0.9fr repeat(4, 1fr)',
                    textAlign: 'center',
                    padding: '8px 0',
                    borderBottom: '1px solid var(--border-light)',
                    color: '#64748b',
                    fontSize: SAJU_TABLE_LABEL_SIZE,
                    fontFamily: REPORT_FONT_FAMILIES.sans,
                    fontWeight: REPORT_FONT_WEIGHTS.body,
                }}>
                    <div>십성</div>
                    {pillarList.map((p, i) => (
                        <div key={i}>
                            {p ? p.tenGod : '-'}
                        </div>
                    ))}
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '0.9fr repeat(4, 1fr)',
                    textAlign: 'center',
                    padding: '12px 0',
                    borderBottom: '1px solid var(--border-light)',
                }}>
                    <div style={{ fontSize: SAJU_TABLE_META_SIZE, color: '#64748b' }}>천간</div>
                    {pillarList.map((p, i) => (
                        <div key={i} style={{
                            fontFamily: REPORT_FONT_FAMILIES.monospace,
                            fontSize: SAJU_TABLE_HANJA_SIZE,
                            fontWeight: REPORT_FONT_WEIGHTS.heading,
                            color: p ? ELEMENT_HEX_COLORS[p.ganElement] : '#cbd5e1',
                            lineHeight: REPORT_LINE_HEIGHTS.bodyDense,
                        }}>
                            {p ? p.gan : '-'}
                        </div>
                    ))}
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '0.9fr repeat(4, 1fr)',
                    textAlign: 'center',
                    padding: '12px 0',
                    borderBottom: '1px solid var(--border-light)',
                }}>
                    <div style={{ fontSize: SAJU_TABLE_META_SIZE, color: '#64748b' }}>지지</div>
                    {pillarList.map((p, i) => (
                        <div key={i} style={{
                            fontFamily: REPORT_FONT_FAMILIES.monospace,
                            fontSize: SAJU_TABLE_HANJA_SIZE,
                            fontWeight: REPORT_FONT_WEIGHTS.heading,
                            color: p ? ELEMENT_HEX_COLORS[p.jiElement] : '#cbd5e1',
                            lineHeight: REPORT_LINE_HEIGHTS.bodyDense,
                        }}>
                            {p ? p.ji : '-'}
                        </div>
                    ))}
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '0.9fr repeat(4, 1fr)',
                    textAlign: 'center',
                    padding: '8px 0',
                    borderBottom: '1px solid var(--border-light)',
                    color: '#334155',
                    fontSize: SAJU_TABLE_META_SIZE,
                }}>
                    <div>십성</div>
                    {pillarList.map((p, i) => (
                        <div key={i}>{p ? p.jiTenGod : '-'}</div>
                    ))}
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '0.9fr repeat(4, 1fr)',
                    textAlign: 'center',
                    padding: '8px 0',
                    borderBottom: '1px solid var(--border-light)',
                    color: '#334155',
                    fontSize: SAJU_TABLE_META_SIZE,
                }}>
                    <div>운성</div>
                    {pillarList.map((p, i) => (
                        <div key={i}>{p ? p.twelveStar : '-'}</div>
                    ))}
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '0.9fr repeat(4, 1fr)',
                    textAlign: 'center',
                    padding: '8px 0',
                    fontSize: SAJU_TABLE_META_SIZE,
                    color: '#334155',
                }}>
                    <div>신살</div>
                    {pillarList.map((p, i) => (
                        <div key={i}>{p ? (p.shinsal[0] || '-') : '-'}</div>
                    ))}
                </div>
            </div>

            <section style={{
                background: '#f8fafc',
                borderRadius: '0.8rem',
                padding: '3mm 4mm',
            }}>
                <h3 style={{
                    fontFamily: REPORT_FONT_FAMILIES.serif,
                    fontSize: SAJU_YONGSHIN_TITLE_SIZE,
                    fontWeight: REPORT_FONT_WEIGHTS.heading,
                    marginBottom: '0.5mm',
                }}>
                    용신분석
                </h3>
                <p style={{
                    fontSize: SAJU_SUBTITLE_SIZE,
                    color: 'var(--text-secondary)',
                    marginBottom: '4mm',
                }}>
                    오행의 조화와 균형
                </p>

                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(5, 1fr)',
                        gap: '4px',
                    }}
                >
                    {yongshinData.map((item) => (
                        <div
                            key={item.label}
                            style={{
                                background: '#fff',
                                borderRadius: '0.5rem',
                                padding: '6px 2px',
                                minHeight: '68px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: '1px solid var(--border-light)',
                                gap: '3px',
                            }}
                        >
	                                <span style={{
                                    fontSize: REPORT_FONT_SIZES.bodyXSmall,
                                    fontFamily: REPORT_FONT_FAMILIES.sans,
                                    fontWeight: REPORT_FONT_WEIGHTS.body,
                                    color: '#94a3b8',
                                }}>
                                    {item.label}
                                </span>
                                <span style={{
                                    fontFamily: REPORT_FONT_FAMILIES.serif,
                                    fontSize: REPORT_FONT_SIZES.sectionXSmall,
                                    fontWeight: REPORT_FONT_WEIGHTS.heading,
                                    color: ELEMENT_HEX_COLORS[item.element],
                                }}>
                                    {item.char}
                                </span>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
