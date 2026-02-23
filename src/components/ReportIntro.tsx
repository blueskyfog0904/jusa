'use client';

import React, { useEffect, useState } from 'react';
import { createReportPageStyle, reportSectionRule } from '@/lib/reportShellStyles';
import {
    REPORT_FONT_FAMILIES,
    REPORT_FONT_SIZES,
    REPORT_LINE_HEIGHTS,
} from '@/lib/reportTypography';

interface ReportIntroProps {
    userName: string;
}

interface AdminSetting {
    key: string;
    value: string | null;
}

const INTRO_PAGE_LAYOUT = {
    gap: '4mm',
    paddingTop: '10mm',
    paddingBottom: '9mm',
} as const;
const INTRO_PAGE_PREFIX_SIZE = REPORT_FONT_SIZES.bodyXXSmall;
const INTRO_HEADING_SIZE = REPORT_FONT_SIZES.sectionLarge;
const INTRO_TITLE_FONT_FAMILY = REPORT_FONT_FAMILIES.serif;
const INTRO_BODY_FONT_FAMILY = REPORT_FONT_FAMILIES.sans;
const INTRO_CONTENT_FONT_SIZE = REPORT_FONT_SIZES.body;
const INTRO_CONTENT_LINE_HEIGHT = REPORT_LINE_HEIGHTS.body;
const INTRO_IMAGE_TAG_CLASS = 'max-w-full h-auto rounded-lg my-5 block';
const INTRO_IMAGE_URL_PATTERN = /(?:https?:\/\/[^\s"']+\.(?:jpe?g|png|gif|webp|bmp|svg|avif|heic)(?:\?[^\s"']*)?|\/(?:[^\s"'<>]+\.(?:jpe?g|png|gif|webp|bmp|svg|avif|heic)(?:\?[^\s"'<>]*)?))/gi;
const INTRO_IMAGE_PATH_ONLY = /^(?:https?:\/\/[^\s"']+\.(?:jpe?g|png|gif|webp|bmp|svg|avif|heic)(?:\?[^\s"']*)?|\/(?:[^\s"'<>]+\.(?:jpe?g|png|gif|webp|bmp|svg|avif|heic)(?:\?[^\s"'<>]*)?))$/i;
const HTML_TAG_PATTERN = /<[^>]+>/;

const normalizeSettingValue = (value: unknown): string => {
    if (typeof value !== 'string') return '';
    return value.startsWith('"') && value.endsWith('"')
        ? value.slice(1, -1)
        : value;
};

const escapeHtmlText = (text: string): string =>
    text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const toHtmlIntro = (value: string): string => {
    const replaced = value.trim();

    if (!replaced) return '';

    if (HTML_TAG_PATTERN.test(replaced)) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(replaced, 'text/html');
        const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
        let changed = false;

        while (walker.nextNode()) {
            const node = walker.currentNode;
            const text = node.textContent?.trim();
            if (!text || !INTRO_IMAGE_PATH_ONLY.test(text)) continue;

            const img = doc.createElement('img');
            img.src = text;
            img.alt = '소개 이미지';
            img.className = INTRO_IMAGE_TAG_CLASS;

            node.parentNode?.replaceChild(img, node);
            changed = true;
        }

        return changed ? doc.body.innerHTML : replaced;
    }

    const escaped = escapeHtmlText(replaced)
        .replace(INTRO_IMAGE_URL_PATTERN, (url) =>
            `<img src="${url}" alt="소개 이미지" class="${INTRO_IMAGE_TAG_CLASS}" />`
        );

    return escaped
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => `<p style="margin:0 0 20px 0;">${line}</p>`) 
        .join('');
};

export default function ReportIntro({ userName }: ReportIntroProps) {
    const [adminContent, setAdminContent] = useState<string | null>(null);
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
                    const cleanVal = normalizeSettingValue(setting.value);

                    if (setting.key === 'report_intro_content') {
                        const content = cleanVal.replace(/\\"/g, '"');
                        if (content && content.trim() !== '') {
                            setAdminContent(content);
                        }
                    }
                    // Keep settings keys backward-compatible for future extension.
                    // Current output uses fixed typography tokens for report consistency.
                });
            }
        } catch (error) {
            console.error('Failed to fetch intro settings:', error);
        } finally {
            setLoading(false);
        }
    };

    const defaultContent = [
        `안녕하세요, ${userName}님.`,
        `이 분석서는 ${userName}님의 사주팔자를 바탕으로 타고난 기질과 성향, 그리고 앞으로의 운명의 흐름을 분석한 결과입니다.`,
        '사주명리학은 수천 년의 역사를 가진 동양의 지혜로, 태어난 년·월·일·시를 바탕으로 개인의 타고난 기질과 운명의 흐름을 파악하는 학문입니다.',
        `이 분석서가 ${userName}님의 삶에 작은 나침반이 되어, 더 나은 선택과 결정을 내리는 데 도움이 되기를 바랍니다.`,
        '운명은 정해진 것이 아니라, 알고 대비하면 더 좋은 방향으로 바꿀 수 있습니다.',
    ];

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

    const rawAdminContent = adminContent ? adminContent.replace(/{userName}/g, userName).replace(/{name}/g, userName) : null;
    const normalizedAdminHtml = rawAdminContent ? toHtmlIntro(rawAdminContent) : '';

    return (
        <div
            style={{
                ...createReportPageStyle(),
                ...INTRO_PAGE_LAYOUT,
                backgroundColor: '#ffffff',
            }}
        >
            <header style={{ textAlign: 'center' }}>
                <p
                    style={{
                        fontSize: INTRO_PAGE_PREFIX_SIZE,
                        letterSpacing: '0.2em',
                        color: 'var(--text-secondary)',
                        marginBottom: '3mm',
                        textTransform: 'uppercase',
                    }}
                >
                    Introduction
                </p>
                <h2
                    style={{
                        fontFamily: INTRO_TITLE_FONT_FAMILY,
                        fontSize: INTRO_HEADING_SIZE,
                        letterSpacing: '-0.02em',
                        marginBottom: '4mm',
                    }}
                >
                    {userName}님께
                </h2>
                <div style={reportSectionRule} />
            </header>

                <div>
                    {adminContent ? (
                        <div
                            className="space-y-5"
                            style={{
                                fontFamily: INTRO_BODY_FONT_FAMILY,
                                color: 'var(--text-secondary)',
                                fontSize: INTRO_CONTENT_FONT_SIZE,
                                lineHeight: INTRO_CONTENT_LINE_HEIGHT,
                                wordBreak: 'keep-all',
                            }}
                            dangerouslySetInnerHTML={{
                                __html: normalizedAdminHtml || `<p>${userName}님의 사주 분석을 시작합니다.</p>`,
                            }}
                        />
                    ) : (
                    <div style={{ fontFamily: INTRO_BODY_FONT_FAMILY }} className="space-y-5">
                        {defaultContent.map((line, index) => (
                            <p key={`${index}-${line.slice(0, 8)}`} style={{
                                fontSize: INTRO_CONTENT_FONT_SIZE,
                                lineHeight: INTRO_CONTENT_LINE_HEIGHT,
                                color: 'var(--text-secondary)',
                                wordBreak: 'keep-all',
                                margin: 0,
                            }}>
                                {line}
                            </p>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
