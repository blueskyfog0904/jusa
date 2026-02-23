'use client';

import React, { useEffect, useState } from 'react';
import { createReportPageStyle, reportDarkRule } from '@/lib/reportShellStyles';
import {
    REPORT_FONT_FAMILIES,
    REPORT_FONT_SIZES,
    REPORT_LINE_HEIGHTS,
    REPORT_FONT_WEIGHTS,
    getScaledReportFontPx,
} from '@/lib/reportTypography';

interface ReportCoverProps {
    userName: string;
    birthDate: string;
    gender: 'male' | 'female';
}

interface CoverSettings {
    coverImage: string | null;
    titleTemplate: string;
    nameTemplate: string;
}

interface AdminSetting {
    key: string;
    value: string | null;
}

const COVER_PAGE_PADDING = '12mm 10.5mm';
const COVER_ENGLISH_SIZE = getScaledReportFontPx('10.5px');
const COVER_TITLE_SIZE = REPORT_FONT_SIZES.sectionXLarge;
const COVER_NAME_SIZE = REPORT_FONT_SIZES.titleSmall;
const COVER_BIRTH_SIZE = getScaledReportFontPx('10.5px');
const COVER_GENDER_SIZE = REPORT_FONT_SIZES.bodyXXSmall;
const COVER_DECORATION_SIZE = REPORT_FONT_SIZES.bodyXSmall;

const normalizeSettingValue = (value: unknown): string => {
    if (typeof value !== 'string') return '';
    return value.startsWith('"') && value.endsWith('"')
        ? value.slice(1, -1)
        : value;
};

export default function ReportCover({ userName, birthDate, gender }: ReportCoverProps) {
    const [settings, setSettings] = useState<CoverSettings>({
        coverImage: null,
        titleTemplate: '사주 분석 보고서',
        nameTemplate: '{name} 님'
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const res = await fetch('/api/admin/settings?category=report');
            const data = await res.json();

            if (data.success && data.data) {
                const newSettings: CoverSettings = { ...settings };

                data.data.forEach((setting: AdminSetting) => {
                    const cleanVal = normalizeSettingValue(setting.value);

                    switch (setting.key) {
                        case 'report_cover_image':
                            newSettings.coverImage = cleanVal === 'null' ? null : cleanVal;
                            break;
                        case 'report_title_template':
                            newSettings.titleTemplate = cleanVal;
                            break;
                        case 'report_name_template':
                            newSettings.nameTemplate = cleanVal;
                            break;
                    }
                });

                setSettings(newSettings);
            }
        } catch (error) {
            console.error('Failed to fetch cover settings:', error);
        } finally {
            setLoading(false);
        }
    };

    const formattedName = settings.nameTemplate.replace('{name}', userName);

    const formatBirthDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return `${date.getFullYear()}년 ${String(date.getMonth() + 1).padStart(2, '0')}월 ${String(date.getDate()).padStart(2, '0')}일`;
    };

    if (loading) {
        return (
            <div
                style={{
                    ...createReportPageStyle(),
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: '#ffffff',
                }}
            >
                <div className="animate-pulse text-gray-400">로딩 중...</div>
            </div>
        );
    }

    return (
        <div
            style={{
                ...createReportPageStyle(),
                justifyContent: 'center',
                alignItems: 'center',
                textAlign: 'center',
                minHeight: '297mm',
                background: settings.coverImage
                    ? `linear-gradient(180deg, rgba(18, 20, 35, 0.42), rgba(18, 20, 35, 0.35)), url(${settings.coverImage}) center/cover no-repeat`
                    : 'linear-gradient(145deg, #20253b 0%, #2a3252 60%, #161a2a 100%)',
                color: '#fff',
                padding: COVER_PAGE_PADDING,
            }}
            className="relative"
        >
            {/* frame */}
            <div style={{
                position: 'absolute',
                inset: '12mm',
                border: '1px solid rgba(255,255,255,0.25)',
                pointerEvents: 'none',
            }} />
            <div style={{
                position: 'absolute',
                top: '24mm',
                left: '22mm',
                width: '9mm',
                height: '9mm',
                borderTop: '2px solid rgba(220,168,83,0.55)',
                borderLeft: '2px solid rgba(220,168,83,0.55)',
                opacity: 0.8,
            }} />
            <div style={{
                position: 'absolute',
                bottom: '24mm',
                right: '22mm',
                width: '9mm',
                height: '9mm',
                borderBottom: '2px solid rgba(220,168,83,0.55)',
                borderRight: '2px solid rgba(220,168,83,0.55)',
                opacity: 0.8,
            }} />

            <div className="relative z-10">
                <p
                    style={{
                        fontFamily: REPORT_FONT_FAMILIES.serif,
                        fontSize: COVER_ENGLISH_SIZE,
                        letterSpacing: '0.2em',
                        marginBottom: '8mm',
                        textTransform: 'uppercase',
                        color: 'rgba(234, 188, 90, 0.95)',
                        fontWeight: REPORT_FONT_WEIGHTS.heading,
                    }}
                >
                    사주 분석 리포트
                </p>

                <h1
                    style={{
                        fontSize: COVER_TITLE_SIZE,
                        fontFamily: REPORT_FONT_FAMILIES.serif,
                        fontWeight: REPORT_FONT_WEIGHTS.title,
                        letterSpacing: '-0.01em',
                        lineHeight: REPORT_LINE_HEIGHTS.display,
                        marginBottom: '11mm',
                    }}
                >
                    {settings.titleTemplate}
                </h1>

                <div style={reportDarkRule} />

                <div className="space-y-2.5 mt-8">
                    <p
                        style={{
                            fontSize: COVER_NAME_SIZE,
                            fontFamily: REPORT_FONT_FAMILIES.serif,
                            color: '#fde68a',
                            lineHeight: REPORT_LINE_HEIGHTS.title,
                        }}
                    >
                        {formattedName}
                    </p>
                    <p
                        style={{
                            fontSize: COVER_BIRTH_SIZE,
                            color: 'rgba(255,255,255,0.82)',
                            letterSpacing: '0.015em',
                        }}
                    >
                        {formatBirthDate(birthDate)}
                    </p>
                    <p
                        style={{
                            fontSize: COVER_GENDER_SIZE,
                            color: 'rgba(255,255,255,0.7)',
                        }}
                    >
                        ({gender === 'male' ? '남성' : '여성'})
                    </p>
                </div>

                <p
                    style={{
                        marginTop: '12mm',
                        fontSize: COVER_DECORATION_SIZE,
                        letterSpacing: '0.34em',
                        color: 'rgba(226, 232, 240, 0.8)',
                    }}
                >
                    ✦ ✦ ✦
                </p>
            </div>
        </div>
    );
}
