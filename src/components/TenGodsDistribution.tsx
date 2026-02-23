'use client';

import React from 'react';
import { createReportPageStyle, reportSectionRule, reportSubtleBg } from '@/lib/reportShellStyles';
import {
    REPORT_FONT_FAMILIES,
    REPORT_FONT_SIZES,
    REPORT_FONT_WEIGHTS,
    REPORT_LINE_HEIGHTS,
    getScaledReportFontPx,
} from '@/lib/reportTypography';

// --- Types ---
export interface TenGodItem {
    category: 'BiGyeop' | 'SikSang' | 'JaeSung' | 'GwanSung' | 'InSung';
    count: number;
}

export interface TenGodsDistributionProps {
    items: TenGodItem[];
}

// --- Ten God Configuration ---
const TEN_GOD_CONFIG: Record<string, {
    hanja: string;
    title: string;
    subtitle: string;
    description: string;
    color: string;
}> = {
    BiGyeop: {
        hanja: '比',
        title: '비겁',
        subtitle: '비견·겁재',
        description: '자아의 힘, 독립심, 경쟁에서의 주체성을 의미합니다.',
        color: '#3B82F6',
    },
    SikSang: {
        hanja: '食',
        title: '식상',
        subtitle: '식신·상관',
        description: '창의적인 표현력, 언변, 재능 발휘를 상징합니다.',
        color: '#22C55E',
    },
    JaeSung: {
        hanja: '財',
        title: '재성',
        subtitle: '편재·정재',
        description: '현실적인 감각, 목표 달성 능력, 재물을 의미합니다.',
        color: '#EF4444',
    },
    GwanSung: {
        hanja: '官',
        title: '관성',
        subtitle: '편관·정관',
        description: '사회적 책임, 명예, 조직 내의 규율을 의미합니다.',
        color: '#F59E0B',
    },
    InSung: {
        hanja: '印',
        title: '인성',
        subtitle: '편인·정인',
        description: '지혜, 학문적 성취, 문서운, 수용 능력을 상징합니다.',
        color: '#F97316',
    },
};

const COLORS = {
    text: {
        primary: '#111827',
        secondary: '#6b7280',
        muted: '#9ca3af',
        disabled: '#cbd5e1',
    }
};

const DISTRIBUTION_PAGE_LAYOUT = {
    gap: '4mm',
    paddingTop: '10mm',
    paddingBottom: '9mm',
} as const;
const SANS_FONT = REPORT_FONT_FAMILIES.sans;
const TEN_GODS_PREFIX_SIZE = REPORT_FONT_SIZES.bodyXXSmall;
const TEN_GODS_TITLE_SIZE = REPORT_FONT_SIZES.section;
const TEN_GODS_ITEM_TITLE_SIZE = REPORT_FONT_SIZES.sectionSmall;
const TEN_GODS_ITEM_DESC_SIZE = REPORT_FONT_SIZES.body12;
const TEN_GODS_ITEM_COUNT_SIZE = getScaledReportFontPx('26.4px');
const TEN_GODS_CHART_LABEL_SIZE = REPORT_FONT_SIZES.bodyXSmall;
const TEN_GODS_HANJA_SIZE = getScaledReportFontPx('18px');

const CircularProgressIcon = ({
    hanja,
    color,
    count,
}: {
    hanja: string;
    color: string;
    count: number;
}) => {
    const isZero = count === 0;
    const strokeColor = isZero ? COLORS.text.disabled : color;
    const textColor = isZero ? COLORS.text.disabled : COLORS.text.primary;
    const circumference = 125.66;
    const maxCount = 3;
    const fillRatio = Math.min(count, maxCount) / maxCount;
    const strokeDasharray = `${circumference * fillRatio} ${circumference * (1 - fillRatio)}`;

    return (
        <div style={{ position: 'relative', width: '2.65rem', height: '2.65rem', flexShrink: 0 }}>
            <svg
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    transform: 'rotate(-90deg)',
                }}
                viewBox="0 0 48 48"
            >
                <circle
                    cx="24"
                    cy="24"
                    r="20"
                    fill="white"
                    stroke="var(--border-light)"
                    strokeWidth="3"
                />
                {count > 0 && (
                    <circle
                        cx="24"
                        cy="24"
                        r="20"
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth="3"
                        strokeDasharray={strokeDasharray}
                        strokeLinecap="round"
                    />
                )}
            </svg>

            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <span style={{
                    fontFamily: SANS_FONT,
                    fontSize: TEN_GODS_HANJA_SIZE,
                    fontWeight: REPORT_FONT_WEIGHTS.strong,
                    color: textColor,
                }}>
                    {hanja}
                </span>
            </div>
        </div>
    );
};

export default function TenGodsDistribution({
    items,
}: TenGodsDistributionProps) {

    const orderedCategories: Array<'BiGyeop' | 'SikSang' | 'JaeSung' | 'GwanSung' | 'InSung'> = [
        'BiGyeop', 'SikSang', 'JaeSung', 'GwanSung', 'InSung'
    ];

    const itemMap = new Map(items.map(item => [item.category, item.count]));

    return (
        <div style={{
            ...createReportPageStyle(),
            ...DISTRIBUTION_PAGE_LAYOUT,
            backgroundColor: '#fff',
        }}>
            <header style={{ textAlign: 'center', marginBottom: '1mm' }}>
                <h1
                    style={{
                        fontFamily: REPORT_FONT_FAMILIES.sans,
                        fontSize: TEN_GODS_TITLE_SIZE,
                        fontWeight: REPORT_FONT_WEIGHTS.heading,
                        letterSpacing: '-0.02em',
                        marginBottom: '2mm',
                    }}
                >
                    십신(十神) 분포
                </h1>
                <p style={{
                    fontSize: TEN_GODS_PREFIX_SIZE,
                    fontFamily: REPORT_FONT_FAMILIES.sans,
                    fontWeight: REPORT_FONT_WEIGHTS.body,
                    letterSpacing: '0.15em',
                    color: COLORS.text.muted,
                    textTransform: 'uppercase',
                    marginBottom: '2.5mm',
                }}>
                    Ten Gods Distribution
                </p>
                <div style={reportSectionRule} />
            </header>

            <div
                style={{
                    ...reportSubtleBg,
                    borderRadius: '0.6rem',
                    padding: '0.8rem 1rem',
                    marginBottom: '2mm',
                }}
            >
                <p style={{
                    fontSize: TEN_GODS_ITEM_DESC_SIZE,
                    fontFamily: REPORT_FONT_FAMILIES.sans,
                    fontWeight: REPORT_FONT_WEIGHTS.body,
                    lineHeight: REPORT_LINE_HEIGHTS.loose,
                    color: COLORS.text.secondary,
                }}>
                    사주 원국에 나타난 오행의 기운을 분석한 결과입니다. 채워진 정도는 해당 성분의 영향력의 비중을 뜻합니다.
                </p>
            </div>

            <div style={{ borderTop: '1px solid var(--border-light)' }} />

            <div>
                {orderedCategories.map((category, index) => {
                    const config = TEN_GOD_CONFIG[category];
                    const count = itemMap.get(category) ?? 0;
                    const isZero = count === 0;
                    const isLast = index === orderedCategories.length - 1;

                    return (
                        <div
                            key={category}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                padding: '1.2rem 0',
                                borderBottom: isLast ? 'none' : '1px solid var(--border-light)',
                                minHeight: '2.8rem',
                            }}
                        >
                            <CircularProgressIcon
                                hanja={config.hanja}
                                color={config.color}
                                count={count}
                            />

                            <div style={{ flex: 1, marginLeft: '0.85rem' }}>
                                <h3
                                    style={{
                                        fontSize: TEN_GODS_ITEM_TITLE_SIZE,
                                        fontFamily: REPORT_FONT_FAMILIES.sans,
                                        fontWeight: REPORT_FONT_WEIGHTS.strong,
                                        color: isZero ? COLORS.text.muted : COLORS.text.primary,
                                        marginBottom: '0.2rem',
                                    }}
                                >
                                    {config.title} ({config.subtitle})
                                </h3>
                                <p style={{
                                    fontSize: TEN_GODS_ITEM_DESC_SIZE,
                                    fontFamily: REPORT_FONT_FAMILIES.sans,
                                    color: isZero ? COLORS.text.disabled : COLORS.text.secondary,
                                    lineHeight: REPORT_LINE_HEIGHTS.bodyDense,
                                }}>
                                    {config.description}
                                </p>
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'baseline',
                                    marginLeft: '0.7rem',
                                    minWidth: '2.7rem',
                                    justifyContent: 'flex-end',
                                }}
                            >
                                <span
                                    style={{
                                        fontSize: TEN_GODS_ITEM_COUNT_SIZE,
                                        lineHeight: 1,
                                        fontWeight: REPORT_FONT_WEIGHTS.strong,
                                        fontFamily: REPORT_FONT_FAMILIES.serif,
                                        color: isZero ? COLORS.text.disabled : config.color,
                                    }}
                                >
                                    {count}
                                </span>
                                <span style={{
                                    fontSize: TEN_GODS_CHART_LABEL_SIZE,
                                    fontFamily: REPORT_FONT_FAMILIES.sans,
                                    fontWeight: REPORT_FONT_WEIGHTS.body,
                                    marginLeft: '0.1rem',
                                    color: COLORS.text.muted,
                                }}>
                                    개
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
