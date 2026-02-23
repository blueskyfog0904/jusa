'use client';

import React, { useEffect, useState } from 'react';
import { createReportPageStyle, reportSectionRule, reportDarkRule } from '@/lib/reportShellStyles';
import {
    REPORT_FONT_FAMILIES,
    REPORT_FONT_SIZES,
    REPORT_LINE_HEIGHTS,
    REPORT_FONT_WEIGHTS,
    getScaledReportFontPx,
} from '@/lib/reportTypography';

interface TocItem {
    id: string;
    title: string;
    subtitle?: string;
    order?: number;
    enabled?: boolean;
}

interface AdminSetting {
    key: string;
    value: string | null;
}

const TOC_PAGE_LAYOUT = {
    gap: '4mm',
    paddingTop: '10mm',
    paddingBottom: '9mm',
} as const;
const TOC_FONT_ENGLISH = getScaledReportFontPx('9px');
const TOC_FONT_TITLE = REPORT_FONT_SIZES.section;
const TOC_ITEM_NUMBER_SIZE = getScaledReportFontPx('11.4px');
const TOC_ITEM_TITLE_SIZE = REPORT_FONT_SIZES.body12;
const TOC_SUBTITLE_SIZE = REPORT_FONT_SIZES.bodyXSmall;

const normalizeSettingValue = (value: unknown): string => {
    if (typeof value !== 'string') return '';
    return value.startsWith('"') && value.endsWith('"')
        ? value.slice(1, -1)
        : value;
};

export default function ReportToc() {
    const [tocItems, setTocItems] = useState<TocItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const res = await fetch('/api/admin/settings?category=report');
            const data = await res.json();

            if (data.success && data.data) {
                data.data.forEach((setting: AdminSetting) => {
                    if (setting.key === 'report_toc_config') {
                        const cleanVal = normalizeSettingValue(setting.value);

                        try {
                            const parsed = typeof cleanVal === 'string' ? JSON.parse(cleanVal) : cleanVal;
                            if (!Array.isArray(parsed)) {
                                return;
                            }

                            const enabledItems = parsed
                                .filter((item): item is { id: string; title: string; subtitle?: string; order?: number; enabled?: boolean } =>
                                    typeof item === 'object'
                                    && item !== null
                                    && typeof (item as { id?: unknown }).id === 'string'
                                    && typeof (item as { title?: unknown }).title === 'string'
                                )
                                .filter((item) => item.enabled !== false)
                                .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
                            setTocItems(enabledItems);
                        } catch (e) {
                            console.error('Failed to parse TOC config:', e);
                        }
                    }
                });
            }
        } catch (error) {
            console.error('Failed to fetch TOC settings:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatIndex = (index: number): string => {
        return String(index + 1).padStart(2, '0');
    };

    if (loading) {
        return (
            <div
                style={{
                    ...createReportPageStyle(),
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: '#f9fafb',
                }}
            >
                <div className="animate-pulse text-gray-400">로딩 중...</div>
            </div>
        );
    }

    if (tocItems.length === 0) {
        return null;
    }

    return (
        <div
            style={{
                ...createReportPageStyle(),
                ...TOC_PAGE_LAYOUT,
                backgroundColor: '#ffffff',
            }}
        >
            <header>
                <p
                    style={{
                        fontSize: TOC_FONT_ENGLISH,
                        fontFamily: REPORT_FONT_FAMILIES.sans,
                        fontWeight: REPORT_FONT_WEIGHTS.body,
                        color: 'var(--text-secondary)',
                        letterSpacing: '0.22em',
                        textTransform: 'uppercase',
                        marginBottom: '2mm',
                    }}
                >
                    Table of Contents
                </p>
                <h1
                    style={{
                        fontFamily: REPORT_FONT_FAMILIES.serif,
                        fontSize: TOC_FONT_TITLE,
                        fontWeight: REPORT_FONT_WEIGHTS.heading,
                        marginBottom: '4mm',
                        letterSpacing: '-0.02em',
                        lineHeight: REPORT_LINE_HEIGHTS.tight,
                    }}
                >
                    목차
                </h1>
                <div style={reportDarkRule} />
            </header>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={reportSectionRule} />
                <ul style={{ marginTop: '4mm' }}>
                    {tocItems.map((item, index) => (
                        <li
                            key={item.id}
                            style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                borderBottom: '1px solid var(--border-light)',
                                padding: '6mm 0',
                            }}
                        >
                            <span
                                style={{
                                    width: '28px',
                                    marginRight: '12px',
                                    color: 'var(--text-secondary)',
                                    fontSize: TOC_ITEM_NUMBER_SIZE,
                                    fontFamily: REPORT_FONT_FAMILIES.sans,
                                    letterSpacing: '0.16em',
                                    fontWeight: REPORT_FONT_WEIGHTS.strong,
                                    lineHeight: REPORT_LINE_HEIGHTS.body,
                                    flexShrink: 0,
                                }}
                            >
                                {formatIndex(index)}
                            </span>
                            <div style={{
                                minHeight: '18px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                color: 'var(--text-primary)',
                                fontFamily: REPORT_FONT_FAMILIES.serif,
                                fontSize: TOC_ITEM_TITLE_SIZE,
                                fontWeight: REPORT_FONT_WEIGHTS.strong,
                                lineHeight: REPORT_LINE_HEIGHTS.tight,
                            }}>
                                <span>{item.title}</span>
                                {item.subtitle ? (
                                    <span
                                        style={{
                                            fontFamily: REPORT_FONT_FAMILIES.sans,
                                            fontSize: TOC_SUBTITLE_SIZE,
                                            fontWeight: REPORT_FONT_WEIGHTS.body,
                                            color: 'var(--text-muted)',
                                            letterSpacing: '0.01em',
                                        }}
                                    >
                                        · {item.subtitle}
                                    </span>
                                ) : null}
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
