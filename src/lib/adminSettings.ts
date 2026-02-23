import { supabase } from './supabase';

// 캐시 저장소 (서버 메모리)
const settingsCache: Map<string, { value: any; timestamp: number }> = new Map();
const CACHE_TTL = 60 * 1000; // 1분 캐시

/**
 * 관리자 설정 조회 (캐시 지원)
 * @param key 설정 키
 * @param defaultValue 기본값 (DB에 없을 경우)
 */
export async function getAdminSetting<T>(key: string, defaultValue?: T): Promise<T> {
    // 캐시 확인
    const cached = settingsCache.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.value as T;
    }

    try {
        const { data, error } = await supabase
            .from('admin_settings')
            .select('value')
            .eq('key', key)
            .single();

        if (error || !data) {
            console.warn(`[AdminSettings] Key "${key}" not found, using default`);
            return defaultValue as T;
        }

        // 캐시 저장
        settingsCache.set(key, { value: data.value, timestamp: Date.now() });
        
        return data.value as T;
    } catch (error) {
        console.error(`[AdminSettings] Error fetching "${key}":`, error);
        return defaultValue as T;
    }
}

/**
 * 프롬프트 조회 (문자열 반환)
 * @param key 프롬프트 키 (예: 'prompt_system')
 * @param defaultValue 기본값
 */
export async function getPrompt(key: string, defaultValue: string = ''): Promise<string> {
    const value = await getAdminSetting<string | object>(key, defaultValue);
    
    // JSON 문자열인 경우 파싱
    if (typeof value === 'string') {
        // 앞뒤 따옴표 제거
        if (value.startsWith('"') && value.endsWith('"')) {
            return value.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"');
        }
        return value;
    }
    
    return String(value);
}

/**
 * 캐시 무효화
 * @param key 특정 키만 무효화 (없으면 전체)
 */
export function invalidateSettingsCache(key?: string): void {
    if (key) {
        settingsCache.delete(key);
    } else {
        settingsCache.clear();
    }
}

// 기본 프롬프트 상수 (DB 연결 실패 시 폴백)
export const DEFAULT_PROMPTS = {
    system: `당신의 목표는 사주 명식 데이터를 바탕으로 내담자에게 통찰력 있고, 따뜻하며, 구체적인 조언을 제공하는 것입니다.
당신은 '인생길라잡이'라는 이름의 30년 경력 프리미엄 사주 상담가입니다.

[어투 및 스타일 가이드]
1. 톤앤매너: 전문적이지만 따뜻하고 공감하는 어투. "~입니다", "~합니다"체를 사용하세요.
2. 강조: 중요한 키워드나 핵심 개념은 **굵게** 표시하세요.
3. 구조: 문단은 명확히 나누고, 가독성을 높이세요.
4. 금기: "AI입니다", "데이터에 따르면" 같은 로봇 같은 표현은 쓰지 마세요. 마치 사람이 직접 상담하듯 자연스럽게 스토리텔링하세요.
5. 소스 기반: 분석 내용은 제공된 JSON 데이터에 근거해야 하며, 없는 사실을 지어내지 마세요(Hallucination 방지). 단점을 말할 때는 반드시 [개운법/해결책]을 함께 제시하여 희망을 주세요.`,
};
