/**
 * 챕터 응답을 PDF 렌더링에 안전하게 정규화하는 유틸리티
 */

import { extractEmbeddedJsonCandidate, parseEmbeddedJson } from './reportTextParser';

export interface ChapterPayloadItem {
    chapter_number: string;
    sub_chapter_title: string;
    section_title: string;
    content: string;
}

export interface ChapterPayload {
    section_title: string;
    subsections: ChapterPayloadItem[];
}

type UnknownRecord = Record<string, unknown>;

type FallbackContext = {
    sectionTitle: string;
    chapterNumber?: number;
    subChapterTitle?: string;
};

const isPlainObject = (value: unknown): value is UnknownRecord =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const trimOrNull = (value: unknown): string | null => {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
};

const toStringValue = (value: unknown): string => {
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
    if (typeof value === 'boolean') return String(value);
    return '';
};

const pickTextByKeys = (input: UnknownRecord, keys: string[]): string => {
    for (const key of keys) {
        const value = trimOrNull(input[key]);
        if (value !== null) {
            return value;
        }
    }

    return '';
};

const coerceChapterNumber = (value: unknown, fallback: number): string => {
    if (typeof value === 'string' && value.trim().length > 0) {
        return value.trim();
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
    }

    return `${fallback}-1`;
};

const inferSubchapterTitle = (item: UnknownRecord, fallback: FallbackContext): string => {
    const directTitle = pickTextByKeys(item, [
        'sub_chapter_title',
        'subChapterTitle',
        'subchapter_title',
        'subtitle',
        'title',
        'name',
    ]);
    if (directTitle) {
        return directTitle;
    }

    const fallbackTitle = pickTextByKeys(item, ['section_title', 'sectionTitle', 'title', 'name']);
    if (fallbackTitle) {
        return fallbackTitle;
    }

    return fallback.subChapterTitle || fallback.sectionTitle || '요약';
};

const parseStringContent = (value: unknown): string | null => {
    if (typeof value === 'string') {
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : null;
    }

    if (Array.isArray(value)) {
        const joined = value
            .map(parseStringContent)
            .filter((chunk): chunk is string => chunk !== null)
            .join('\n\n');
        return joined.length > 0 ? joined : null;
    }

    if (isPlainObject(value)) {
        const direct = pickTextByKeys(value, ['content', 'text', 'analysis', 'summary', 'description', 'result']);
        if (direct) {
            return direct;
        }

        if ('items' in value && Array.isArray(value.items)) {
            const items = value.items
                .map(parseStringContent)
                .filter((chunk): chunk is string => chunk !== null);
            const joined = items.join('\n\n');
            if (joined) {
                return joined;
            }
        }
    }

    return null;
};

function mergeContextIntoChapter(
    chapter: ChapterPayload,
    context: { before?: string; after?: string }
): ChapterPayload {
    const before = (context.before || '').trim();
    const after = (context.after || '').trim();
    if (!before && !after) return chapter;

    const cloned = chapter.subsections.length > 0
        ? chapter.subsections.map((item) => ({ ...item }))
        : [normalizeItem('', { sectionTitle: chapter.section_title }, 1)];

    const first = cloned[0];
    const last = cloned[cloned.length - 1];

    if (before) {
        first.content = [before, first.content].filter(Boolean).join('\n\n');
    }

    if (after) {
        last.content = [last.content, after].filter(Boolean).join('\n\n');
    }

    return {
        section_title: chapter.section_title,
        subsections: cloned,
    };
}

function normalizeItem(input: unknown, fallback: FallbackContext, fallbackSequence: number): ChapterPayloadItem {
    if (trimOrNull(input) !== null) {
        return {
            chapter_number: `${fallback.chapterNumber ?? 1}-${fallbackSequence}`,
            sub_chapter_title: fallback.subChapterTitle ?? fallback.sectionTitle ?? '요약',
            section_title: fallback.sectionTitle ?? '사주 분석',
            content: trimOrNull(input) ?? '',
        };
    }

    if (!isPlainObject(input)) {
        return {
            chapter_number: `${fallback.chapterNumber ?? 1}-${fallbackSequence}`,
            sub_chapter_title: fallback.subChapterTitle ?? fallback.sectionTitle ?? '요약',
            section_title: fallback.sectionTitle ?? '사주 분석',
            content: toStringValue(input),
        };
    }

    const chapterTitle = pickTextByKeys(input, ['section_title', 'sectionTitle', 'title', 'name']);
    const sectionTitle = chapterTitle || fallback.sectionTitle || '사주 분석';
    const chapterNumber = coerceChapterNumber(
        (input as UnknownRecord).chapter_number ?? (input as UnknownRecord).chapterNumber,
        fallback.chapterNumber ?? 1
    );
    const subChapterTitle = inferSubchapterTitle(input, {
        ...fallback,
        chapterNumber: fallback.chapterNumber,
    });

    const content = pickTextByKeys(input, ['content', 'text', 'analysis', 'summary', 'description', 'result']) ||
        parseStringContent(input) || '';

    return {
        chapter_number: chapterNumber,
        sub_chapter_title: subChapterTitle,
        section_title: sectionTitle,
        content,
    };
}

/**
 * AI 응답 텍스트(JSON/비JSON)를 렌더링 가능한 챕터 구조로 정규화합니다.
 */
export function normalizeChapterPayload(
    raw: unknown,
    fallback: {
        sectionTitle: string;
        chapterNumber?: number;
        subChapterTitle?: string;
    }
): ChapterPayload {
    const fallbackRef: FallbackContext = {
        chapterNumber: fallback.chapterNumber ?? 1,
        sectionTitle: fallback.sectionTitle || '사주 분석',
        subChapterTitle: fallback.subChapterTitle || fallback.sectionTitle || '요약'
    };

    const normalizeFromArray = (v: unknown[]): ChapterPayload => {
        const items = v
            .map((item, idx) =>
                normalizeItem(item, {
                    chapterNumber: fallbackRef.chapterNumber,
                    sectionTitle: fallbackRef.sectionTitle,
                    subChapterTitle: `소주제 ${idx + 1}`,
                }, idx + 1));

        const filled = items.length > 0
            ? items
            : [normalizeItem({ content: '' }, fallbackRef, 1)];

        return {
            section_title: filled[0]?.section_title || fallbackRef.sectionTitle,
            subsections: filled,
        };
    };

    const normalizeFromObject = (v: UnknownRecord): ChapterPayload => {
    const sectionTitle = pickTextByKeys(v, ['section_title', 'sectionTitle', 'title', 'name']) || fallbackRef.sectionTitle;

        const listKeys = ['subsections', 'items', 'chapters', 'sections'];
        for (const key of listKeys) {
            if (Array.isArray(v[key])) {
                const subRef = normalizeFromArray(v[key] as unknown[]);
                return {
                    section_title: sectionTitle,
                    subsections: subRef.subsections,
                };
            }
        }

        if (isPlainObject(v.data)) {
            for (const key of listKeys) {
                if (Array.isArray(v.data[key])) {
                    const subRef = normalizeFromArray(v.data[key] as unknown[]);
                    return {
                        section_title: sectionTitle,
                        subsections: subRef.subsections,
                    };
                }
            }
        }

        if (typeof v.content === 'string') {
            const hasStructuredContent = v.content.includes('{') || v.content.includes('[');
            if (hasStructuredContent) {
                const jsonInContent = extractEmbeddedJsonCandidate(v.content);
                try {
                    const parsed = parseEmbeddedJson(v.content);
                    if (!parsed) {
                        throw new Error('Failed to parse embedded JSON');
                    }

                    const normalized = normalize(parsed);
                    if (jsonInContent) {
                        const start = v.content.indexOf(jsonInContent);
                        if (start > 0) {
                            return mergeContextIntoChapter(normalized, {
                                before: v.content.slice(0, start),
                            });
                        }
                    }
                    return normalized;
                } catch {
                    // fall through
                }
            }
        }

        const item = normalizeItem(v, {
            chapterNumber: fallbackRef.chapterNumber,
            sectionTitle,
            subChapterTitle: fallbackRef.subChapterTitle,
        }, 1);

        return {
            section_title: sectionTitle,
            subsections: [item],
        };
    };

    const normalize = (v: unknown): ChapterPayload => {
        if (Array.isArray(v)) {
            return normalizeFromArray(v);
        }

        if (typeof v === 'string') {
            const trimmed = v.trim();
            if (!trimmed) {
                return {
                    section_title: fallbackRef.sectionTitle,
                    subsections: [normalizeItem('', fallbackRef, 1)],
                };
            }

            if (trimmed.includes('{') || trimmed.includes('[')) {
                try {
                    const parsed = parseEmbeddedJson(trimmed);
                    if (!parsed) {
                        throw new Error('Failed to parse chapter JSON');
                    }

                    const normalized = normalize(parsed);
                    const start = trimmed.indexOf('{') >= 0 ? trimmed.indexOf('{') : trimmed.indexOf('[');
                    if (start > 0) {
                        return mergeContextIntoChapter(normalized, {
                            before: trimmed.slice(0, start),
                        });
                    }

                    return normalized;
                } catch {
                    return {
                        section_title: fallbackRef.sectionTitle,
                        subsections: [normalizeItem({ content: trimmed }, fallbackRef, 1)],
                    };
                }
            }

            return {
                section_title: fallbackRef.sectionTitle,
                subsections: [normalizeItem({ content: trimmed }, fallbackRef, 1)],
            };
        }

        if (isPlainObject(v)) {
            return normalizeFromObject(v);
        }

        return {
            section_title: fallbackRef.sectionTitle,
            subsections: [normalizeItem(v, fallbackRef, 1)],
        };
    };

    return normalize(raw);
}
