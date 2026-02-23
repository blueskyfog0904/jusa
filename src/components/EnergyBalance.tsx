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
export interface YinYangData {
    yang: number;
    yin: number;
}

export interface ElementData {
    element: 'Wood' | 'Fire' | 'Earth' | 'Metal' | 'Water';
    count: number;
    percentage: number;
}

export interface EnergyBalanceProps {
    yinYang: YinYangData;
    elements: ElementData[];
}

// --- Element Configuration ---
const ELEMENT_CONFIG: Record<string, {
    hanja: string;
    name: string;
    bgColor: string;
    barColor: string;
}> = {
    Wood: {
        hanja: '木',
        name: '나무',
        bgColor: '#5B8C5A',
        barColor: '#8FBC8F',
    },
    Fire: {
        hanja: '火',
        name: '불',
        bgColor: '#E57358',
        barColor: '#E57358',
    },
    Earth: {
        hanja: '土',
        name: '흙',
        bgColor: '#C4A77D',
        barColor: '#C4A77D',
    },
    Metal: {
        hanja: '金',
        name: '금',
        bgColor: '#7B9BA6',
        barColor: '#7B9BA6',
    },
    Water: {
        hanja: '水',
        name: '물',
        bgColor: '#6B7B8C',
        barColor: '#6B7B8C',
    },
};

const COLORS = {
    yang: '#E57358',
    yin: '#3B4058',
    text: {
        primary: '#111827',
        secondary: '#6b7280',
        muted: '#9ca3af',
    }
};

const ENERGY_PAGE_LAYOUT = {
    gap: '4mm',
    paddingTop: '10mm',
    paddingBottom: '9mm',
} as const;
const ENERGY_PAGE_PREFIX_SIZE = getScaledReportFontPx('9.6px');
const ENERGY_PAGE_TITLE_SIZE = REPORT_FONT_SIZES.sectionSmall;
const ENERGY_HANJA_SIZE = getScaledReportFontPx('13.2px');
const ENERGY_LABEL_SIZE = REPORT_FONT_SIZES.bodySmall;
const ENERGY_SMALL_SIZE = REPORT_FONT_SIZES.bodyXSmall;
const ENERGY_PERCENT_SIZE = REPORT_FONT_SIZES.caption;
const ENERGY_FOOTNOTE_SIZE = REPORT_FONT_SIZES.bodyXSmall;

export default function EnergyBalance({
    yinYang,
    elements,
}: EnergyBalanceProps) {
    const total = yinYang.yang + yinYang.yin;
    const yangPercentage = total > 0 ? Math.round((yinYang.yang / total) * 100) : 50;
    const yinPercentage = 100 - yangPercentage;

    return (
        <div style={{
            ...createReportPageStyle(),
            ...ENERGY_PAGE_LAYOUT,
            backgroundColor: '#fff',
        }}>
            <header>
                <p style={{
                    fontSize: ENERGY_PAGE_PREFIX_SIZE,
                    color: 'var(--text-secondary)',
                    letterSpacing: '0.12em',
                    fontFamily: REPORT_FONT_FAMILIES.serif,
                    fontWeight: REPORT_FONT_WEIGHTS.body,
                    textTransform: 'uppercase',
                    marginBottom: '1mm',
                }}>
                    음양오행
                </p>
                <h1
                    style={{
                        fontFamily: REPORT_FONT_FAMILIES.serif,
                        fontSize: ENERGY_PAGE_TITLE_SIZE,
                        fontWeight: REPORT_FONT_WEIGHTS.title,
                        letterSpacing: '-0.015em',
                        marginBottom: '1mm',
                    }}
                >
                    나를 구성하는 에너지의 균형
                </h1>
                <div style={reportSectionRule} />
            </header>

            <section
                style={{
                    ...reportSubtleBg,
                    borderRadius: '0.65rem',
                    padding: '5mm',
                    marginBottom: '3mm',
                }}
            >
                <h2 style={{
                    fontSize: ENERGY_LABEL_SIZE,
                    fontFamily: REPORT_FONT_FAMILIES.sans,
                    fontWeight: REPORT_FONT_WEIGHTS.body,
                    color: COLORS.text.secondary,
                    marginBottom: '2.5mm',
                }}>
                    음양의 조화
                </h2>

                <div style={{
                    display: 'flex',
                    width: '100%',
                    height: '2.25rem',
                    borderRadius: '9999px',
                    overflow: 'hidden',
                    border: '1px solid var(--border-light)',
                }}>
                    <div style={{
                        width: `${yangPercentage}%`,
                        minWidth: 0,
                        backgroundColor: COLORS.yang,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        paddingLeft: '0.6rem',
                    }}>
                                <span style={{
                                    color: '#fff',
                                    fontWeight: REPORT_FONT_WEIGHTS.strong,
                                    fontSize: ENERGY_PERCENT_SIZE,
                                    fontFamily: REPORT_FONT_FAMILIES.sans,
                                    whiteSpace: 'nowrap',
                        }}>
                            陽 {yinYang.yang}개 ({yangPercentage}%)
                        </span>
                    </div>
                    <div style={{
                        width: `${yinPercentage}%`,
                        minWidth: 0,
                        backgroundColor: COLORS.yin,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        paddingRight: '0.6rem',
                    }}>
                        <span style={{
                            color: '#fff',
                            fontWeight: REPORT_FONT_WEIGHTS.strong,
                            fontSize: ENERGY_PERCENT_SIZE,
                            fontFamily: REPORT_FONT_FAMILIES.sans,
                            whiteSpace: 'nowrap',
                        }}>
                            陰 {yinYang.yin}개 ({yinPercentage}%)
                        </span>
                    </div>
                </div>
            </section>

            <section
                style={{
                    ...reportSubtleBg,
                    borderRadius: '0.65rem',
                    padding: '5mm',
                    marginBottom: '2.5mm',
                }}
            >
                <h2 style={{
                    fontSize: ENERGY_LABEL_SIZE,
                    fontFamily: REPORT_FONT_FAMILIES.sans,
                    fontWeight: REPORT_FONT_WEIGHTS.body,
                    color: COLORS.text.secondary,
                    marginBottom: '2.5mm',
                }}>
                    오행 분포도
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {elements.map((el) => {
                        const config = ELEMENT_CONFIG[el.element];
                        const percentText = `${el.percentage}%`;

                        return (
                            <div
                                key={el.element}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.7rem',
                                }}
                            >
                                <div
                                    style={{
                                        width: '2.2rem',
                                        height: '2.2rem',
                                        borderRadius: '9999px',
                                        backgroundColor: config.bgColor,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                    }}
                                >
                                <span style={{
                                    color: '#fff',
                                    fontFamily: REPORT_FONT_FAMILIES.serif,
                                    fontWeight: REPORT_FONT_WEIGHTS.strong,
                                    fontSize: ENERGY_HANJA_SIZE,
                                }}>
                                    {config.hanja}
                                </span>
                                </div>
                                <span
                                    style={{
                                        width: '2rem',
                                        fontWeight: REPORT_FONT_WEIGHTS.strong,
                                        fontSize: ENERGY_LABEL_SIZE,
                                        flexShrink: 0,
                                        color: COLORS.text.primary,
                                        fontFamily: REPORT_FONT_FAMILIES.sans,
                                    }}
                                >
                                    {config.name}
                                </span>

                                <div style={{
                                    flex: 1,
                                    height: '1.55rem',
                                    background: 'var(--border-light)',
                                    borderRadius: '9999px',
                                    overflow: 'hidden',
                                    position: 'relative',
                                }}>
                                    <div
                                        style={{
                                            width: `${el.percentage}%`,
                                            height: '100%',
                                            background: config.barColor,
                                            borderRadius: '9999px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: el.percentage > 10 ? 'flex-end' : 'flex-start',
                                            paddingRight: el.percentage > 10 ? '0.5rem' : '0',
                                            paddingLeft: el.percentage > 10 ? '0' : '0.5rem',
                                        }}
                                    >
                                        {el.percentage > 10 && (
                                        <span
                                            style={{
                                                color: '#fff',
                                                fontSize: ENERGY_PERCENT_SIZE,
                                                fontWeight: REPORT_FONT_WEIGHTS.strong,
                                                fontFamily: REPORT_FONT_FAMILIES.sans,
                                            }}
                                        >
                                            {percentText}
                                        </span>
                                        )}
                                    </div>
                                {!el.percentage || el.percentage <= 10 ? (
                                    <span
                                        style={{
                                            position: 'absolute',
                                            left: `${Math.min(el.percentage + 5, 80)}%`,
                                            top: '50%',
                                                transform: 'translateY(-50%)',
                                                color: COLORS.text.secondary,
                                                fontSize: ENERGY_FOOTNOTE_SIZE,
                                                fontWeight: REPORT_FONT_WEIGHTS.strong,
                                                fontFamily: REPORT_FONT_FAMILIES.sans,
                                            }}
                                        >
                                            {percentText}
                                        </span>
                                    ) : null}
                                </div>

                                <span
                                    style={{
                                        width: '2rem',
                                        textAlign: 'right',
                                        color: COLORS.text.secondary,
                                        fontSize: ENERGY_SMALL_SIZE,
                                        fontFamily: REPORT_FONT_FAMILIES.sans,
                                        fontWeight: REPORT_FONT_WEIGHTS.body,
                                        flexShrink: 0,
                                    }}
                                >
                                    {el.count}개
                                </span>
                            </div>
                        );
                    })}
                </div>
            </section>

            <footer
                style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '1rem',
                    marginTop: 'auto',
                }}
            >
                <div>
                        <p style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.45rem',
                            marginBottom: '0.4rem',
                            fontSize: ENERGY_FOOTNOTE_SIZE,
                            fontWeight: REPORT_FONT_WEIGHTS.strong,
                            fontFamily: REPORT_FONT_FAMILIES.sans,
                        }}>
                        <span style={{
                            width: '0.45rem',
                            height: '0.45rem',
                            borderRadius: '9999px',
                            background: COLORS.yang,
                        }} />
                        양이란
                    </p>
                    <p style={{
                        fontSize: ENERGY_FOOTNOTE_SIZE,
                        color: COLORS.text.secondary,
                        fontFamily: REPORT_FONT_FAMILIES.sans,
                        lineHeight: REPORT_LINE_HEIGHTS.loose,
                    }}>
                        세상 만물을 이루는 두 가지 기운입니다. <strong>양(陽)</strong>은 빛, 발산, 활동적인 에너지입니다.
                    </p>
                </div>
                <div>
                        <p style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.45rem',
                            marginBottom: '0.4rem',
                            fontSize: ENERGY_FOOTNOTE_SIZE,
                            fontWeight: REPORT_FONT_WEIGHTS.strong,
                            fontFamily: REPORT_FONT_FAMILIES.sans,
                        }}>
                        <span style={{
                            width: '0.45rem',
                            height: '0.45rem',
                            borderRadius: '9999px',
                            background: '#5B8C5A',
                        }} />
                        오행이란
                    </p>
                    <p style={{
                        fontSize: ENERGY_FOOTNOTE_SIZE,
                        color: COLORS.text.secondary,
                        lineHeight: REPORT_LINE_HEIGHTS.loose,
                        fontFamily: REPORT_FONT_FAMILIES.sans,
                    }}>
                        목·화·토·금·수의 기운 분포이며, 강한 기운은 핵심 성향, 낮은 기운은 보완 지점을 뜻합니다.
                    </p>
                </div>
            </footer>
        </div>
    );
}
