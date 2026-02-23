const ENTITY_DECODERS: Array<[RegExp, string]> = [
    [/&nbsp;/gi, ' '],
    [/&#160;/gi, ' '],
    [/&amp;/gi, '&'],
    [/&lt;/gi, '<'],
    [/&gt;/gi, '>'],
    [/&quot;/gi, '"'],
    [/&#34;/gi, '"'],
    [/&#39;/gi, "'"],
    [/&apos;/gi, "'"],
];

const TEXT_KEYS = ['content', 'text', 'analysis', 'summary', 'description', 'message', 'result'];
const META_LINE_KEYS = ['chapter_number', 'sub_chapter_title', 'section_title', 'content'];
const META_LINE_PREFIX_RE = new RegExp(`^\"?(${META_LINE_KEYS.join('|')})\"?\\s*:\\s*`, 'i');

export interface ParsedJsonCandidate {
    value: unknown;
    raw: string;
}

export const stripCodeFence = (text: string): string => {
    if (!text) return '';

    return text
        .replace(/^```[a-zA-Z0-9_-]*\s*/gm, '')
        .replace(/\s*```$/gm, '')
        .trim();
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isTextValue = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

const decodeCommonHtmlEntities = (value: string): string => {
    let output = value;
    ENTITY_DECODERS.forEach(([pattern, replacement]) => {
        output = output.replace(pattern, replacement);
    });
    return output;
};

const decodeLooseEscapes = (value: string): string => value
    .replace(/\\u([0-9A-Fa-f]{4})/g, (_match, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\\/g, '\\')
    .replace(/\\"/g, '"');

const normalizeTextLine = (value: string): string => value
    .replace(/\r/g, '')
    .replace(/\t/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .trim();

const hasJsonLinePrefix = (value: string): boolean => META_LINE_PREFIX_RE.test(value.trim());

const stripLeadingJsonMetaValue = (value: string): string => value
    .replace(/^\s*["']?([a-zA-Z0-9_]+)["']?\s*:\s*/g, '')
    .replace(/^\\/, '')
    .trim();

const stripOuterQuotes = (value: string): string => value
    .replace(/^[\s"'`]+/g, '')
    .replace(/[\s"'`]+$/g, '')
    .trim();

const normalizeMetaValue = (value: string): string => normalizeTextLine(
    value
        .replace(/^\\\"(.*)\\\"$/g, '$1')
        .replace(/^["']|["']$/g, '')
        .replace(/,$/g, '')
);

const parseJsonMetaLine = (line: string): string | null => {
    const match = line.match(new RegExp(`^\\"?(${META_LINE_KEYS.join('|')})\\"?\\s*:\\s*(.*)$`, 'i'));
    if (!match) {
        return null;
    }

    const value = match[2] || '';
    return value
        .replace(/,$/, '')
        .replace(/^\"|\"$/g, '')
        .trim();
};

const cleanupForDisplay = (value: string): string => value
    .replace(/<[^>]+>/g, '')
    .replace(/[ ]{2,}/g, ' ')
    .trim();

function findJsonSegment(text: string, start: number): string | null {
    const startToken = text[start];
    if (startToken !== '{' && startToken !== '[') return null;

    const closeToken = startToken === '{' ? '}' : ']';
    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let i = start; i < text.length; i += 1) {
        const ch = text[i];

        if (inString) {
            if (escaped) {
                escaped = false;
            } else if (ch === '\\') {
                escaped = true;
            } else if (ch === '"') {
                inString = false;
            }
            continue;
        }

        if (ch === '"') {
            inString = true;
            continue;
        }

        if (ch === startToken) {
            depth += 1;
            continue;
        }

        if (ch === closeToken) {
            depth -= 1;
            if (depth === 0) {
                return text.slice(start, i + 1);
            }
        }
    }

    return null;
}

function safeParseJson(text: string): ParsedJsonCandidate | null {
    try {
        return {
            value: JSON.parse(text),
            raw: text,
        };
    } catch {
        return null;
    }
}

function normalizeLooseJsonText(text: string): string {
    return text
        .replace(/,\s*(}|])/g, '$1')
        .replace(/\bNone\b/g, 'null')
        .replace(/\bTrue\b/g, 'true')
        .replace(/\bFalse\b/g, 'false');
}

function parseReadableText(value: unknown, depth = 0): string[] {
    if (isTextValue(value)) {
        return [cleanupForDisplay(normalizeTextLine(decodeCommonHtmlEntities(value)))];
    }

    if (Array.isArray(value)) {
        return value
            .flatMap((item) => parseReadableText(item, depth + 1))
            .filter(Boolean);
    }

    if (!isPlainObject(value)) {
        return [];
    }

    if (depth > 4) {
        return [];
    }

    for (const key of TEXT_KEYS) {
        const nested = value[key];
        const normalized = parseReadableText(nested, depth + 1);
        if (normalized.length > 0) {
            return normalized;
        }
    }

    if (Array.isArray(value.items)) {
        const normalized = parseReadableText(value.items, depth + 1);
        if (normalized.length > 0) {
            return normalized;
        }
    }

    return [];
}

function parseEmbeddedJsonCandidateTexts(rawText: string): string[] {
    const text = stripCodeFence(rawText);
    if (!text) return [];

    const starts: number[] = [];
    for (let i = 0; i < text.length; i += 1) {
        if (text[i] === '{' || text[i] === '[') {
            starts.push(i);
        }
    }

    const candidates: string[] = [];
    for (const start of starts) {
        const segment = findJsonSegment(text, start);
        if (!segment) {
            continue;
        }

        const repaired = normalizeLooseJsonText(segment);
        if (safeParseJson(segment)) {
            if (!candidates.includes(segment)) {
                candidates.push(segment);
            }
            continue;
        }
        if (safeParseJson(repaired) && !candidates.includes(repaired)) {
            candidates.push(repaired);
        }
    }

    return candidates;
}

const parseLooseJsonCandidate = (candidateText: string): unknown | null => {
    const parsed = safeParseJson(candidateText);
    if (parsed) {
        return parsed.value;
    }

    return safeParseJson(normalizeLooseJsonText(candidateText))?.value ?? null;
};

function parseEmbeddedJsonCandidates(rawText: string): unknown[] {
    return parseEmbeddedJsonCandidateTexts(rawText)
        .map((candidate) => parseLooseJsonCandidate(candidate))
        .filter((value): value is unknown => value !== null && value !== undefined);
}

function parseLooseContentValues(text: string): string[] {
    const values: string[] = [];
    const lowered = text.toLowerCase();
    const keyPattern = /"content"\s*:\s*/g;

    let match = keyPattern.exec(lowered);
    while (match !== null) {
        let cursor = match.index + match[0].length;
        while (cursor < text.length && /\s/.test(text[cursor])) {
            cursor += 1;
        }

        if (cursor >= text.length || text[cursor] !== '"') {
            match = keyPattern.exec(lowered);
            continue;
        }

        cursor += 1;
        let buffer = '';
        let escaped = false;

        while (cursor < text.length) {
            const ch = text[cursor];
            if (escaped) {
                if (ch === 'n') {
                    buffer += '\n';
                } else if (ch === 'r') {
                    buffer += '\r';
                } else if (ch === 't') {
                    buffer += '\t';
                } else if (ch === '"') {
                    buffer += '"';
                } else if (ch === '\\') {
                    buffer += '\\';
                } else {
                    buffer += ch;
                }
                escaped = false;
                cursor += 1;
                continue;
            }

            if (ch === '\\') {
                escaped = true;
                cursor += 1;
                continue;
            }

            if (ch === '"') {
                break;
            }

            buffer += ch;
            cursor += 1;
        }

        const normalized = buffer.trim();
        if (normalized) {
            values.push(normalized);
        }

        keyPattern.lastIndex = cursor + 1;
        match = keyPattern.exec(lowered);
    }

    return values;
}

function removeJsonEnvelopeArtifacts(value: string): string {
    if (!value) return '';

    const lines = decodeLooseEscapes(decodeCommonHtmlEntities(value))
        .replace(/\r/g, '')
        .split('\n')
        .map((line) => normalizeTextLine(line))
        .filter((line) => line.length > 0);

    const normalized = lines
        .map((line) => {
            const meta = parseJsonMetaLine(line);
            if (meta !== null) {
                return normalizeMetaValue(meta);
            }

            if (/^[\[\]{}],?$/.test(line)) return '';
            if (/^[,\s]*[}\]"]*[,}]?$/.test(line)) return '';
            if (/^\"+$/.test(line) || /^'+$/.test(line)) return '';
            if (/^\\+$/.test(line)) return '';

            return stripOuterQuotes(line)
                .replace(/^,\s*/, '')
                .replace(/[,}\]]$/g, '')
                .trim();
        })
        .filter((line) => line.length > 0);

    return normalized.join('\n\n').trim();
}

export function extractEmbeddedJsonCandidate(rawText: string): string | null {
    const candidates = parseEmbeddedJsonCandidateTexts(rawText);
    return candidates[0] ?? null;
}

export function parseEmbeddedJson<T = unknown>(rawText: string): T | null {
    const text = decodeCommonHtmlEntities(rawText || '');
    const parsedCandidates = parseEmbeddedJsonCandidateTexts(text)
        .map((candidate) => ({
            candidate,
            value: parseLooseJsonCandidate(candidate),
        }))
        .filter((entry): entry is { candidate: string; value: unknown } => entry.value !== null && entry.value !== undefined);

    if (parsedCandidates.length === 0) {
        return null;
    }

    const arrayCandidate = parsedCandidates.find((entry) => Array.isArray(entry.value));
    if (arrayCandidate) {
        return arrayCandidate.value as T;
    }

    const objectItems = parsedCandidates
        .map((entry) => entry.value)
        .filter((value): value is Record<string, unknown> => isPlainObject(value));

    if (objectItems.length > 0) {
        return objectItems as T;
    }

    return parsedCandidates[0].value as T;
}

export function normalizePlainText(raw: unknown): string {
    if (raw === null || raw === undefined) return '';
    if (typeof raw === 'string') {
        return cleanupForDisplay(decodeCommonHtmlEntities(raw));
    }

    if (isPlainObject(raw) || Array.isArray(raw)) {
        try {
            return cleanupForDisplay(decodeCommonHtmlEntities(JSON.stringify(raw)));
        } catch {
            return String(raw);
        }
    }

    return String(raw);
}

export function parseTextPayload(rawText: unknown): string {
    const normalized = normalizePlainText(rawText);
    if (!normalized) return '';

    const parseTarget = typeof rawText === 'string' ? rawText : normalized;
    const parsedCandidate = parseEmbeddedJson(parseTarget);
    if (parsedCandidate !== null && parsedCandidate !== undefined) {
        const extracted = parseReadableText(parsedCandidate)
            .map((item) => normalizeTextLine(item))
            .filter((item) => item.length > 0);

        if (extracted.length > 0) {
            return extracted.join('\n\n');
        }

        const looseContents = parseLooseContentValues(JSON.stringify(parsedCandidate))
            .map((item) => normalizeTextLine(item))
            .filter((item) => item.length > 0);
        if (looseContents.length > 0) {
            return looseContents.join('\n\n');
        }
    }

    const looseContents = parseLooseContentValues(decodeLooseEscapes(normalized))
        .map((item) => normalizeTextLine(stripLeadingJsonMetaValue(item)))
        .filter((item) => item.length > 0);
    if (looseContents.length > 0) {
        return looseContents.join('\n\n');
    }

    const fallback = normalizeTextLine(removeJsonEnvelopeArtifacts(decodeLooseEscapes(normalized)));
    if (fallback) {
        return fallback;
    }

    if (hasJsonLinePrefix(normalized)) {
        return '';
    }

    return normalizeTextLine(normalized);
}

export function parseContentLines(rawText: unknown): string {
    return parseTextPayload(rawText);
}
