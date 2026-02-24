import { NextRequest, NextResponse } from 'next/server';
import { ManseManager } from '@/lib/manse';
import { getGeminiModel } from '@/lib/ai';
import { supabase } from '@/lib/supabase';
import { SYSTEM_PROMPT } from '@/lib/prompts';
import { analyzeSajuJijanggan, analyzeJijangganStrength } from '@/lib/jijanggan';
import { getPrompt, getAdminSetting } from '@/lib/adminSettings';
import { getFullLuckStars } from '@/lib/twelveLuckStars';
import { calculateGongmangByPillar } from '@/lib/gongmang';
import { analyzeAllTwelveShinsal } from '@/lib/twelveShinsal';
import { calculateYearlyFortunes, calculateMonthlyFortunes } from '@/lib/fortune';
import { analyzeRelations, getRelationsSummary } from '@/lib/relations';
import { analyzeElements } from '@/lib/elements';
import { analyzeNapeum } from '@/lib/napeum';
import { ManseInterpreter, stripInterpretations } from '@/lib/ManseInterpreter';
import fs from 'fs/promises';
import path from 'path';

// Helper to save log
async function saveAiLog(title: string, content: string, type: 'PROMPT' | 'RESPONSE' = 'RESPONSE') {
    try {
        const logDir = path.join(process.cwd(), 'logs', 'gemini');
        await fs.mkdir(logDir, { recursive: true });
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const sanitizedTitle = title.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9가-힣_-]/g, '');
        const extension = type === 'RESPONSE' ? 'json' : 'txt';
        const filename = `${timestamp}_${sanitizedTitle}_${type}.${extension}`;
        
        await fs.writeFile(path.join(logDir, filename), content, 'utf-8');
        console.log(`💾 [LOG] Saved to logs/gemini/${filename}`);
    } catch (e) {
        console.error('❌ Failed to save log file:', e);
    }
}


type PromptMode = 'single' | 'multiple' | 'auto';
type PromptModeResponse = 'single' | 'multiple';

interface TocConfigItem {
    id: string;
    title: string;
    enabled?: boolean;
    promptId?: string;
    order?: number;
}

interface SpouseAnalyzeInput {
    name: string;
    birthDate: string;
    birthTime: string | null;
    gender: 'male' | 'female';
    timeUnknown: boolean;
    calendarType: 'solar' | 'lunar';
    isLeapMonth: boolean;
}

interface AnalyzeRequestBody {
    name: string;
    birthDate: string;
    gender: 'male' | 'female';
    birthTime?: string | null;
    timeUnknown?: boolean;
    targetYear?: number;
    spouse?: SpouseAnalyzeInput;
}

const DEFAULT_PROMPT_MODE: PromptMode = 'single';

const DEFAULT_PROMPT_CONCURRENCY = 5;
const MAX_PROMPT_CONCURRENCY = 8;
const DEFAULT_PROMPT_TIMEOUT_MS = 90_000;
const MAX_PROMPT_TIMEOUT_MS = 300_000;
const MIN_PROMPT_TIMEOUT_MS = 10_000;
const DEFAULT_PROMPT_RETRY = 1;
const MAX_PROMPT_RETRY = 5;

const parsePromptMode = (value: unknown): PromptMode => {
    const raw = String(value ?? '').trim().toLowerCase();
    if (raw === 'multiple') return 'multiple';
    if (raw === 'auto') return 'auto';
    if (raw === 'single') return 'single';
    return DEFAULT_PROMPT_MODE;
};

const getRequestMode = (value: unknown): PromptModeResponse => {
    const mode = parsePromptMode(value);
    if (mode === 'multiple') return 'multiple';
    return 'single';
};

const toObjectFromSettingValue = (value: unknown): Record<string, unknown> | null => {
    if (typeof value !== 'string') {
        if (value && typeof value === 'object') {
            return value as Record<string, unknown>;
        }

        return null;
    }

    let current: unknown = value.trim();

    for (let step = 0; step < 3; step += 1) {
        if (typeof current !== 'string') {
            if (current && typeof current === 'object') {
                return current as Record<string, unknown>;
            }
            break;
        }

        const candidate = String(current).trim();
        if (!candidate) return null;

        if (candidate.startsWith('"') && candidate.endsWith('"')) {
            try {
                const unquoted = JSON.parse(candidate);
                current = unquoted;
                continue;
            } catch {
                current = candidate.slice(1, -1);
                continue;
            }
        }

        try {
            const parsed = JSON.parse(candidate);
            current = parsed;
            continue;
        } catch {
            return null;
        }
    }

    return null;
};

const normalizeTocItems = (value: unknown): TocConfigItem[] => {
    let parsedValue: unknown = value;

    if (typeof value === 'string') {
        parsedValue = toObjectFromSettingValue(value);
        if (parsedValue === null) {
            return [];
        }
    }

    if (!parsedValue || typeof parsedValue !== 'object') return [];

    const list = Array.isArray(parsedValue)
        ? parsedValue
        : (parsedValue as { items?: unknown[] }).items;

    if (!Array.isArray(list)) return [];

    return list
        .filter((item): item is TocConfigItem => {
            if (!item || typeof item !== 'object') return false;
            const hasId = typeof (item as { id?: unknown }).id === 'string';
            const hasTitle = typeof (item as { title?: unknown }).title === 'string';
            return hasId && hasTitle;
        })
        .map((item) => ({
            id: String((item as { id: string }).id),
            title: String((item as { title: string }).title),
            promptId: (item as { promptId?: unknown }).promptId as string | undefined,
            enabled: (item as { enabled?: unknown }).enabled as boolean | undefined,
            order: (item as { order?: unknown }).order as number | undefined,
        }));
};

const extractMessage = (error: unknown): string =>
    error instanceof Error ? error.message : String(error || '알 수 없는 오류');

const parseNumberSetting = (value: unknown, fallback: number, min: number, max: number): number => {
    const raw = typeof value === 'number' ? value : Number.parseInt(String(value), 10);

    if (!Number.isFinite(raw)) {
        return fallback;
    }

    return Math.min(max, Math.max(min, raw));
};

// Default output format prompt (used as fallback if not set in admin settings)
const DEFAULT_OUTPUT_FORMAT_PROMPT = `[출력 형식 - 매우 중요!]
반드시 아래의 **JSON 배열([]) 형식만** 출력하세요. 마크다운, 코드블록, 부가 설명은 절대 포함하지 마세요.
하나의 큰 주제를 2~3개의 소주제로 나누어 깊이 있게 분석해주세요.

[
  {
    "chapter_number": "{{CHAPTER_NUM}}-1",
    "sub_chapter_title": "첫 번째 소주제 제목",
    "section_title": "{{CHAPTER_TITLE}}",
    "content": "분석 내용..."
  },
  {
    "chapter_number": "{{CHAPTER_NUM}}-2",
    "sub_chapter_title": "두 번째 소주제 제목",
    "section_title": "{{CHAPTER_TITLE}}",
    "content": "분석 내용..."
  }
]

주의사항:
- 반드시 배열([])로 감싸야 합니다.
- 2개 이상의 소주제로 나누어 작성하세요.
- 줄바꿈은 \\n을 사용하세요.`;

export async function POST(req: NextRequest) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🔮 [API] 사주 심층 분석 요청 시작 (/api/analyze)');

    try {
        const body = (await req.json()) as AnalyzeRequestBody;
        const { name: inputName, birthDate: inputDate, gender, birthTime: inputTime, timeUnknown, targetYear, spouse } = body;
        
        // Default to current year if not provided, otherwise use user input
        const analysisYear = targetYear || new Date().getFullYear();

        console.log(`📥 [INPUT] 이름: ${inputName}, 생년월일: ${inputDate}, 성별: ${gender}, 시간: ${inputTime || '모름'}, 기준연도: ${analysisYear}`);
        if (spouse) {
            console.log('👫 [INPUT] 배우자 정보 포함');
        }

        if (!inputName || !inputDate) {
            return NextResponse.json({ error: 'Name and BirthDate are required' }, { status: 400 });
        }

        // 1. Parse birth date properly (handle both YYYY-MM-DD and ISO formats)
        let dateStr = inputDate;
        // If inputDate is ISO format (e.g., 1990-01-15T03:00:00.000Z), convert to local timezone first
        if (inputDate.includes('T')) {
            // Convert UTC ISO string to local Date object, then extract local date
            const utcDate = new Date(inputDate);
            const localYear = utcDate.getFullYear();
            const localMonth = String(utcDate.getMonth() + 1).padStart(2, '0');
            const localDay = String(utcDate.getDate()).padStart(2, '0');
            dateStr = `${localYear}-${localMonth}-${localDay}`;
            console.log(`📅 [DEBUG] Converted UTC to local date: ${inputDate} → ${dateStr}`);
        }
        
        // Construct full datetime string
        let timeStr = (inputTime && !timeUnknown) ? inputTime : '12:00';
        // Normalize time format - remove seconds if present (HH:MM:SS -> HH:MM)
        if (timeStr.split(':').length > 2) {
            timeStr = timeStr.split(':').slice(0, 2).join(':');
        }
        
        const fullDateTimeStr = `${dateStr}T${timeStr}:00`;
        console.log(`📅 [DEBUG] Parsed date: ${fullDateTimeStr}`);
        const birthDateObj = new Date(fullDateTimeStr);
        
        // Validate the date
        if (isNaN(birthDateObj.getTime())) {
            console.error(`❌ [ERROR] Invalid date constructed: ${fullDateTimeStr}`);
            return NextResponse.json({ error: `Invalid date: ${fullDateTimeStr}` }, { status: 400 });
        }
        
        const manager = new ManseManager();
        const sajuResult = manager.calculate(birthDateObj, gender);
        
        // 시간 미상 여부 추가 (삼주 분석용)
        sajuResult.timeUnknown = timeUnknown || !inputTime;

        // 2. Advanced Manse Interpreter (Phase 2)
        const interpreter = new ManseInterpreter();
        let interpretedData = await interpreter.interpret(inputName, birthDateObj, gender);

        let spouseSajuResult: ReturnType<ManseManager['calculate']> | null = null;
        let spouseInterpretedData: Awaited<ReturnType<ManseInterpreter['interpret']>> | null = null;
        let spouseDateStr: string | null = null;
        let spouseBirthDateObj: Date | null = null;
        let spouseInputTime: string | null = null;
        let spouseIsTimeUnknown = false;

        if (spouse) {
            // 배우자 생년월일 파싱 (본인 파싱 로직과 동일 스타일)
            spouseDateStr = spouse.birthDate;
            if (spouse.birthDate.includes('T')) {
                const spouseUtcDate = new Date(spouse.birthDate);
                const spouseLocalYear = spouseUtcDate.getFullYear();
                const spouseLocalMonth = String(spouseUtcDate.getMonth() + 1).padStart(2, '0');
                const spouseLocalDay = String(spouseUtcDate.getDate()).padStart(2, '0');
                spouseDateStr = `${spouseLocalYear}-${spouseLocalMonth}-${spouseLocalDay}`;
                console.log(`📅 [DEBUG] 배우자 UTC→로컬 날짜 변환: ${spouse.birthDate} → ${spouseDateStr}`);
            }

            spouseInputTime = spouse.birthTime;
            spouseIsTimeUnknown = spouse.timeUnknown || !spouse.birthTime;
            let spouseTimeStr = (spouse.birthTime && !spouseIsTimeUnknown) ? spouse.birthTime : '12:00';

            // HH:MM:SS -> HH:MM 정규화
            if (spouseTimeStr.split(':').length > 2) {
                spouseTimeStr = spouseTimeStr.split(':').slice(0, 2).join(':');
            }

            const spouseFullDateTimeStr = `${spouseDateStr}T${spouseTimeStr}:00`;
            console.log(`📅 [DEBUG] 배우자 파싱 날짜: ${spouseFullDateTimeStr}`);
            spouseBirthDateObj = new Date(spouseFullDateTimeStr);

            if (isNaN(spouseBirthDateObj.getTime())) {
                console.error(`❌ [ERROR] Invalid spouse date constructed: ${spouseFullDateTimeStr}`);
                return NextResponse.json({ error: `Invalid spouse date: ${spouseFullDateTimeStr}` }, { status: 400 });
            }

            spouseSajuResult = manager.calculate(spouseBirthDateObj, spouse.gender);
            spouseSajuResult.timeUnknown = spouseIsTimeUnknown;
            spouseInterpretedData = await interpreter.interpret(
                spouse.name,
                spouseBirthDateObj,
                spouse.gender,
                spouseIsTimeUnknown
            );
        }
        
        // 2.1 출력 모드 설정 확인 (Full or Data-only)
        const outputMode = await getAdminSetting<string>('manse_output_mode', 'full');
        if (outputMode === 'data_only') {
            interpretedData = stripInterpretations(interpretedData);
            if (spouseInterpretedData) {
                spouseInterpretedData = stripInterpretations(spouseInterpretedData);
            }
        }

        // 3. Database Operations
        let chartData;
        
        // 3.1 Check existing or create new chart
        const { data: existingChart } = await supabase
            .from('birth_charts')
            .select('id')
            .eq('name', inputName)
            .eq('birth_date', dateStr)
            .eq('birth_time', (inputTime && !timeUnknown) ? inputTime : '00:00:00')
            .eq('gender', gender)
            .single();

        if (existingChart) {
            chartData = existingChart;
        } else {
            // Get required saju data for birth_charts table
            const { data: newChart, error: insertError } = await supabase
                .from('birth_charts')
                .insert({
                    name: inputName,
                    gender,
                    birth_date: dateStr,
                    birth_time: (inputTime && !timeUnknown) ? inputTime : null,
                    birth_time_unknown: timeUnknown || !inputTime,
                    calendar_type: 'solar',
                    // Required saju columns from 001_initial_schema.sql
                    year_gan: sajuResult.year.gan,
                    year_ji: sajuResult.year.ji,
                    month_gan: sajuResult.month.gan,
                    month_ji: sajuResult.month.ji,
                    day_gan: sajuResult.day.gan,
                    day_ji: sajuResult.day.ji,
                    hour_gan: sajuResult.hour.gan,
                    hour_ji: sajuResult.hour.ji,
                    year_ten_god: sajuResult.year.tenGod,
                    month_ten_god: sajuResult.month.tenGod,
                    hour_ten_god: sajuResult.hour.tenGod,
                    year_ji_ten_god: sajuResult.year.jiTenGod,
                    month_ji_ten_god: sajuResult.month.jiTenGod,
                    day_ji_ten_god: sajuResult.day.jiTenGod,
                    hour_ji_ten_god: sajuResult.hour.jiTenGod
                })
                .select()
                .single();
            
            if (insertError) throw new Error(`DB Insert Error: ${insertError.message}`);
            chartData = newChart;
        }

        // 4. Detailed Base Analysis (Legacy Logic for Prompt Data)
        const sajuJijanggan = analyzeSajuJijanggan(
            sajuResult.year.ji, sajuResult.month.ji, sajuResult.day.ji, sajuResult.hour.ji,
            sajuResult.day.gan,
            manager.calculateTenGod.bind(manager)
        );
        
        const strengthAnalysis = analyzeJijangganStrength(sajuJijanggan, sajuResult.day.gan);

        const gongmang = [
            calculateGongmangByPillar(sajuResult.year),
            calculateGongmangByPillar(sajuResult.month),
            calculateGongmangByPillar(sajuResult.day),
            calculateGongmangByPillar(sajuResult.hour)
        ];
        
        const luckStars = getFullLuckStars(sajuResult);
        
        const sinsals = analyzeAllTwelveShinsal(sajuResult);

        const relationAnalysis = analyzeRelations({
             year: sajuResult.year,
             month: sajuResult.month,
             day: sajuResult.day,
             hour: sajuResult.hour
        });
        const relations = getRelationsSummary(relationAnalysis);

        const elements = analyzeElements({
            year: sajuResult.year,
            month: sajuResult.month,
            day: sajuResult.day,
            hour: sajuResult.hour
        });

        const napeum = analyzeNapeum(sajuResult);
        
        const daewoon = manager.calculateDaewoon(
            birthDateObj, gender, sajuResult.month, sajuResult.day.gan, sajuResult.year.gan,
            sajuResult.year.ji, sajuResult.day.ji 
        );

        // 5. Construct Expanded Data for Prompt
        const sajuData = {
            saju: sajuResult,
            spouse: spouseSajuResult ? {
                saju: spouseSajuResult,
                interpreted: spouseInterpretedData,
                metadata: {
                    name: spouse?.name || '',
                    gender: spouse?.gender || '',
                    birthDate: spouseDateStr || spouse?.birthDate || '',
                    birthTime: spouseInputTime || '',
                    timeUnknown: spouseIsTimeUnknown,
                    calendarType: spouse?.calendarType || 'solar',
                    isLeapMonth: spouse?.isLeapMonth || false,
                }
            } : null,
            jijanggan: sajuJijanggan,
            strength: strengthAnalysis,
            luckStars,
            gongmang,
            sinsals,
            elements,
            napeum,
            daewoon,
            relations: relationAnalysis,
            metadata: {
                name: inputName,
                gender: gender,
                birthDate: inputDate,
                birthTime: inputTime || '',
                solarDate: inputDate, 
                lunarDate: '',
                interpretation: interpretedData
            }
        };

        // 6. Prompt Preparation
        // 6.1 Load TOC and System Prompt Template
        const tocConfig = normalizeTocItems(await getAdminSetting<unknown>('report_toc_config', []));
        const enabledTocItems = tocConfig.filter((item) => item.enabled !== false);

        // 6.2 Generate Final User Prompt
        const systemPromptForChapters = await getPrompt('prompt_system', SYSTEM_PROMPT);

        // 6.3 Generate Chapter Contents - Check request mode
        const rawPromptRequestMode = await getAdminSetting<unknown>('prompt_request_mode', DEFAULT_PROMPT_MODE);
        const requestedMode = getRequestMode(rawPromptRequestMode);

        console.log(`🔧 [AI] 프롬프트 요청 모드: ${requestedMode === 'single' ? 'single' : 'multiple'} (raw=${String(rawPromptRequestMode)})`);

        const chapters: Record<string, string> = {};

        // Base context for chapter prompts
        const isTimeUnknown = timeUnknown || !inputTime;
        const spouseContext = spouseSajuResult ? `
[배우자 사주 원국]${spouseIsTimeUnknown ? ' (시간 미상 - 삼주 분석)' : ''}
- 이름: ${spouse?.name || '배우자'}
- 성별: ${spouseSajuResult.gender === 'male' ? '남성' : '여성'}
- 년주: ${spouseSajuResult.year.gan}${spouseSajuResult.year.ji} (${spouseSajuResult.year.tenGod})
- 월주: ${spouseSajuResult.month.gan}${spouseSajuResult.month.ji} (${spouseSajuResult.month.tenGod})
- 일주: ${spouseSajuResult.day.gan}${spouseSajuResult.day.ji} (본원)
${spouseIsTimeUnknown ? '- 시주: 미상 (출생 시간을 모르므로 시주는 분석에서 제외합니다.)' : `- 시주: ${spouseSajuResult.hour.gan}${spouseSajuResult.hour.ji} (${spouseSajuResult.hour.tenGod})`}

[배우자 심층 해석 데이터]
${JSON.stringify(spouseInterpretedData, null, 2)}
` : '';

        const baseContext = `
[분석 기준 연도]
- ${analysisYear}년 (이 해를 기준으로 월별 운세, 10년 대운 등 시기별 운세를 분석하세요.)

[사주 원국]${isTimeUnknown ? ' (시간 미상 - 삼주 분석)' : ''}
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji} (${sajuResult.year.tenGod})
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji} (${sajuResult.month.tenGod})
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji} (본원)
${isTimeUnknown ? '- 시주: 미상 (출생 시간을 모르므로 시주는 분석에서 제외합니다. 년주, 월주, 일주만으로 삼주 분석을 진행하세요.)' : `- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji} (${sajuResult.hour.tenGod})`}
- 성별: ${sajuResult.gender === 'male' ? '남성' : '여성'}
${spouseContext}
[오행 분포]
${JSON.stringify(elements.distribution)}

[12운성]
${JSON.stringify(luckStars)}

[합충형파해]
${JSON.stringify(relations)}

[심층 해석 데이터]
${JSON.stringify(interpretedData, null, 2)}
`;

        const parseConcurrencySetting = (value: unknown, fallback: number): number => {
            const parsed = parseNumberSetting(value, fallback, 1, MAX_PROMPT_CONCURRENCY);
            return parsed === 0 ? fallback : parsed;
        };

        const retryCountSetting = await getAdminSetting('prompt_request_retries', DEFAULT_PROMPT_RETRY);
        const promptTimeoutMs = parseNumberSetting(
            await getAdminSetting('prompt_request_timeout_ms', DEFAULT_PROMPT_TIMEOUT_MS),
            DEFAULT_PROMPT_TIMEOUT_MS,
            MIN_PROMPT_TIMEOUT_MS,
            MAX_PROMPT_TIMEOUT_MS
        );

        const promptRetryCount = parseNumberSetting(retryCountSetting, DEFAULT_PROMPT_RETRY, 0, MAX_PROMPT_RETRY);

        const retryWithBackoff = async (fn: () => Promise<string>, label: string, maxRetry = 1): Promise<string> => {
            let lastError: unknown;

            for (let attempt = 0; attempt <= maxRetry; attempt += 1) {
                try {
                    return await fn();
                } catch (error) {
                    lastError = error;
                    if (attempt >= maxRetry) {
                        console.error(`❌ [AI] ${label} 재시도 실패 (${attempt + 1}/${maxRetry + 1})`, error);
                        break;
                    }

                    const waitMs = 800 * (attempt + 1);
                    console.warn(`⚠️ [AI] ${label} 재시도 ${attempt + 1}/${maxRetry} - ${waitMs}ms 후 재요청`);
                    await new Promise((resolve) => setTimeout(resolve, waitMs));
                }
            }

            throw lastError;
        };

        const aiModel = await getGeminiModel();
        const generateWithGemini = async (label: string, prompt: string): Promise<string> => retryWithBackoff(
            async () => {
                let timeoutId: ReturnType<typeof setTimeout> | undefined;
                const timedOut = new Promise<never>((_, reject) => {
                    timeoutId = setTimeout(() => {
                        reject(new Error(`${label} 요청이 ${promptTimeoutMs}ms 안에 응답하지 않았습니다.`));
                    }, promptTimeoutMs);
                });

                const result = await Promise.race([
                    aiModel.generateContent(prompt),
                    timedOut,
                ]);

                if (timeoutId) {
                    clearTimeout(timeoutId);
                }

                return result.response.text();
            },
            label,
            promptRetryCount
        );

        // 6.4 Build chapter-level prompts in advance
        const chapterPromptContexts = await Promise.all(
            enabledTocItems.map(async (item, chapterIndex) => ({
                ...item,
                chapterIndex,
                promptTemplate: item.promptId ? await getPrompt(item.promptId, '') : '',
            }))
        );

        const outputFormatTemplate = await getPrompt('prompt_output_format', DEFAULT_OUTPUT_FORMAT_PROMPT);
        const outputTasksDefaultConcurrency = parseConcurrencySetting(
            await getAdminSetting('prompt_concurrency', DEFAULT_PROMPT_CONCURRENCY),
            DEFAULT_PROMPT_CONCURRENCY
        );

        const extractJsonFromText = (raw: string): string | null => {
            const trimmed = raw.trim();
            const normalized = trimmed
                .replace(/^```[a-zA-Z0-9_-]*\s*/gm, '')
                .replace(/\s*```$/gm, '')
                .trim();

            if (!normalized) return null;

            try {
                JSON.parse(normalized);
                return normalized;
            } catch {
                // continue
            }

            const candidates = [normalized.indexOf('{'), normalized.indexOf('[')]
                .filter((idx) => idx >= 0)
                .sort((a, b) => a - b);

            for (const startIndex of candidates) {
                const startToken = normalized[startIndex];
                const endToken = startToken === '{' ? '}' : ']';
                let depth = 0;
                let inString = false;
                let escaped = false;

                for (let i = startIndex; i < normalized.length; i += 1) {
                    const char = normalized[i];

                    if (inString) {
                        if (escaped) {
                            escaped = false;
                        } else if (char === '\\') {
                            escaped = true;
                        } else if (char === '"') {
                            inString = false;
                        }
                        continue;
                    }

                    if (char === '"') {
                        inString = true;
                        continue;
                    }

                    if (char === startToken) {
                        depth += 1;
                        continue;
                    }

                    if (char === endToken) {
                        depth -= 1;
                        if (depth === 0) {
                            const candidate = normalized.slice(startIndex, i + 1);
                            try {
                                JSON.parse(candidate);
                                return candidate;
                            } catch {
                                break;
                            }
                        }
                    }
                }
            }

            return null;
        };

        const parseChapterResults = (raw: string, fallbackKeys: string[] = []): Record<string, unknown> => {
            const jsonText = extractJsonFromText(raw);
            if (!jsonText) {
                throw new Error('JSON을 추출할 수 없습니다.');
            }

            const parsed = JSON.parse(jsonText) as unknown;
            if (!parsed || typeof parsed !== 'object') {
                throw new Error('응답이 JSON 객체 형식이 아닙니다.');
            }

            if (Array.isArray(parsed)) {
                const fallbackRecords = parsed
                    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
                    .reduce<Record<string, unknown>>((acc, item, index) => {
                        const candidateId =
                            typeof (item as { id?: unknown }).id === 'string'
                                ? String((item as { id: unknown }).id)
                                : fallbackKeys[index];

                        if (!candidateId) {
                            return acc;
                        }

                        acc[candidateId] = item;
                        return acc;
                    }, {});

                return fallbackRecords;
            }

            return parsed as Record<string, unknown>;
        };

        const baseOutputHint = Object.fromEntries(
            chapterPromptContexts.map(({ id, title }, chapterIndex) => [
                id,
                [
                    {
                        chapter_number: `${chapterIndex + 1}-1`,
                        sub_chapter_title: '첫 번째 소주제',
                        section_title: title,
                        content: '분석 내용...',
                    },
                    {
                        chapter_number: `${chapterIndex + 1}-2`,
                        sub_chapter_title: '두 번째 소주제',
                        section_title: title,
                        content: '분석 내용...',
                    },
                ],
            ])
        );

        const isAutoMode = String(rawPromptRequestMode).toLowerCase() === 'auto';
        const shouldFallbackAfterSingle = isAutoMode;

        let generatedBySingleMode = false;

        if (requestedMode === 'single') {
            try {
                console.log('🤖 [AI] 단일 모드 - 전체 목차를 한 번에 분석 시작...');

                const chapterInstructions = chapterPromptContexts
                    .map(
                        ({ chapterIndex, title, promptTemplate, id }) =>
                            `### 챕터 ${chapterIndex + 1}: "${title}" (ID: ${id})\n${promptTemplate ? `지침: ${promptTemplate}` : '이 주제에 대해 상세하게 분석해주세요.'}`
                    )
                    .join('\n\n');

                const combinedPrompt = `
${systemPromptForChapters}

[기본 데이터]
${baseContext}

[분석 요청]
${inputName}님의 사주를 바탕으로 아래의 모든 챕터에 대해 분석해주세요.

${chapterInstructions}

[출력 형식 - 매우 중요!]
반드시 아래의 **JSON 객체 형식만** 출력하세요. 마크다운, 코드블록, 부가 설명은 절대 포함하지 마세요.
각 챕터 ID를 key로 하고, 해당 챕터의 분석 내용을 value(배열)로 반환하세요.

${JSON.stringify(baseOutputHint, null, 2)}

주의사항:
- 반드시 위 형식의 JSON 객체로만 응답하세요.
- 각 챕터는 2개 이상의 소주제로 나누어 작성하세요.
- 줄바꿈은 \\n을 사용하세요.
`;

                console.log('📝 [AI] 단일 모드 프롬프트:\n', combinedPrompt);
                void saveAiLog(`SINGLE_MODE_PROMPT_${inputName}_${inputDate}`, combinedPrompt, 'PROMPT');

                const combinedResponse = await generateWithGemini(
                    `전체 챕터 단일모드 / ${inputName} / ${inputDate}`,
                    combinedPrompt
                );
                void saveAiLog(`SINGLE_MODE_RESPONSE_${inputName}_${inputDate}`, combinedResponse, 'RESPONSE');

                const parsedChapters = parseChapterResults(combinedResponse, chapterPromptContexts.map((item) => item.id));

                for (const item of enabledTocItems) {
                    const raw = parsedChapters[item.id];
                    if (Array.isArray(raw)) {
                        chapters[item.id] = JSON.stringify(raw);
                        continue;
                    }

                    if (typeof raw === 'string') {
                        chapters[item.id] = raw;
                        continue;
                    }

                    throw new Error(`챕터 "${item.title}" (ID: ${item.id})의 응답 형식이 올바르지 않습니다.`);
                }

                generatedBySingleMode = true;
                console.log('✅ [AI] 단일 모드 - 전체 분석 완료');
            } catch (singleModeError: unknown) {
                console.error('⚠️ [AI] 단일 모드 실패:', extractMessage(singleModeError));
                if (!shouldFallbackAfterSingle) {
                    throw new Error(`단일 모드 분석 실패: ${extractMessage(singleModeError)}`);
                }
            }
        }

        if (!generatedBySingleMode) {
            console.log('🤖 [AI] 다중 모드로 챕터별 분석 수행 시작...');

            const outputTasks = chapterPromptContexts.map((item, i) => ({
                ...item,
                i,
                outputFormatPrompt: outputFormatTemplate
                    .replace(/\{\{CHAPTER_NUM\}\}/g, String(i + 1))
                    .replace(/\{\{CHAPTER_TITLE\}\}/g, item.title),
            }));

            const maxParallel = Math.max(1, Math.min(outputTasks.length, outputTasksDefaultConcurrency));
            let nextChapterIndex = 0;

            const runChapterTask = async (target: {
                title: string;
                i: number;
                id: string;
                promptTemplate: string;
                outputFormatPrompt: string;
            }) => {
                const chapterPrompt = `
${systemPromptForChapters}

[기본 데이터]
${baseContext}

${target.promptTemplate ? `${target.promptTemplate}\n\n` : ''}${target.outputFormatPrompt}
`;

                void saveAiLog(`CHAPTER_${target.i + 1}_${target.title}_PROMPT`, chapterPrompt, 'PROMPT');
                const chapterContent = await generateWithGemini(
                    `챕터 ${target.i + 1} / ${target.title}`,
                    chapterPrompt
                );

                void saveAiLog(`CHAPTER_${target.i + 1}_${target.title}_RESPONSE`, chapterContent, 'RESPONSE');
                chapters[target.id] = chapterContent;
                console.log(`✅ [AI] 챕터 "${target.title}" 완료`);
            };

            const workers = Array.from({ length: maxParallel }, async () => {
                while (true) {
                    const current = nextChapterIndex;
                    nextChapterIndex += 1;

                    if (current >= outputTasks.length) {
                        return;
                    }

                    const target = outputTasks[current];

                    try {
                        await runChapterTask(target);
                    } catch (chapterError: unknown) {
                        console.error(`❌ [AI] 챕터 "${target.title}" 실패:`, extractMessage(chapterError));
                        chapters[target.id] = `분석 생성 중 오류가 발생했습니다: ${extractMessage(chapterError)}`;
                    }
                }
            });

            await Promise.all(workers);
            console.log('✅ [AI] 다중 모드 - 모든 목차별 분석 완료');
        }

        // 8. Background Tasks (Fortune storing etc.)
        (async () => {
             try {
                const birthYear = birthDateObj.getFullYear();
                const yearlyFortunes = calculateYearlyFortunes(birthYear, sajuResult.day.gan, birthYear, 100);
                const fortuneRows = yearlyFortunes.map(f => ({
                    birth_chart_id: chartData.id,
                    year: f.year,
                    age: f.age,
                    korean_age: f.koreanAge,
                    gan: f.gan,
                    ji: f.ji,
                    ten_god: f.tenGod,
                    ji_ten_god: f.jiTenGod,
                    luck_star: f.luckStar,
                    monthly_fortunes: calculateMonthlyFortunes(f.year, sajuResult.day.gan) // JSON
                }));
                await supabase.from('yearly_fortunes').upsert(fortuneRows, { onConflict: 'birth_chart_id,year' });
             } catch (e) {
                 console.error('Background Fortune Task Error:', e);
             }
        })();

        // 9. Save Report to DB for Admin Management (Auto-save)
        try {
            // Use saju_reports table (v3.0) instead of legacy reports/users tables
            const { error: saveError } = await supabase
                .from('saju_reports')
                .insert({
                    birth_chart_id: chartData.id,
                    base_year: analysisYear,
                    status: 'completed',
                    progress: 100,
                    sections: chapters, // Save the analysis chapters as sections
                    completed_at: new Date().toISOString()
                });

            if (saveError) {
                console.error('❌ [AutoSave] Failed to save saju_report:', saveError);
            } else {
                console.log('✅ [AutoSave] Report saved successfully to saju_reports table');
            }

        } catch (saveError) {
            console.error('⚠️ [AutoSave] Unexpected error saving report:', saveError);
            // Continue to return response even if save fails
        }

        // 10. Response with chapters
        return NextResponse.json({
            success: true,
            data: {
                saju: sajuResult,
                manse_data: sajuData,
                interpreted_manse: interpretedData,
                chapters: chapters,
                tocItems: enabledTocItems
            }
        });

    } catch (error: unknown) {
        const message = extractMessage(error);
        console.error('❌ [API Error]', message);
        return NextResponse.json({ success: false, error: message || 'Internal Server Error' }, { status: 500 });
    }
}
