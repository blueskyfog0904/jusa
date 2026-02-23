/**
 * napeum.ts - 납음오행 (納音五行)
 * 
 * 60갑자를 30종의 납음으로 분류
 * 각 납음은 특정 오행과 구체적인 형태를 나타냄
 */

// ============================================
// 타입 정의
// ============================================

export interface NapeumInfo {
    name: string;           // 납음 이름 (해중금, 노중화 등)
    element: string;        // 오행 (금, 목, 수, 화, 토)
    description: string;    // 설명
}

// ============================================
// 60갑자 납음 테이블
// ============================================

const NAPEUM_TABLE: Record<string, NapeumInfo> = {
    // ===== 1-10: 갑자 ~ 계유 =====
    // 1-2: 갑자, 을축 - 해중금 (海中金) ✅
    '갑자': { name: '해중금', element: '금', description: '바다 속의 금, 잠재력과 깊이' },
    '을축': { name: '해중금', element: '금', description: '바다 속의 금, 잠재력과 깊이' },
    
    // 3-4: 병인, 정묘 - 노중화 (爐中火) ✅
    '병인': { name: '노중화', element: '화', description: '화로 속의 불, 열정과 에너지' },
    '정묘': { name: '노중화', element: '화', description: '화로 속의 불, 열정과 에너지' },
    
    // 5-6: 무진, 기사 - 대림목 (大林木) ✅
    '무진': { name: '대림목', element: '목', description: '큰 숲의 나무, 성장과 번창' },
    '기사': { name: '대림목', element: '목', description: '큰 숲의 나무, 성장과 번창' },
    
    // 7-8: 경오, 신미 - 노방토 (路傍土) ✅
    '경오': { name: '노방토', element: '토', description: '길가의 흙, 안정과 기반' },
    '신미': { name: '노방토', element: '토', description: '길가의 흙, 안정과 기반' },
    
    // 9-10: 임신, 계유 - 검봉금 (劍鋒金) ✅
    '임신': { name: '검봉금', element: '금', description: '칼날의 금, 날카로움과 결단력' },
    '계유': { name: '검봉금', element: '금', description: '칼날의 금, 날카로움과 결단력' },
    
    // ===== 11-20: 갑술 ~ 계미 =====
    // 11-12: 갑술, 을해 - 산두화 (山頭火) ✅
    '갑술': { name: '산두화', element: '화', description: '산꼭대기의 불, 빛남과 명예' },
    '을해': { name: '산두화', element: '화', description: '산꼭대기의 불, 빛남과 명예' },
    
    // 13-14: 병자, 정축 - 간하수 (澗下水) ✅
    '병자': { name: '간하수', element: '수', description: '계곡 아래 물, 깊은 지혜' },
    '정축': { name: '간하수', element: '수', description: '계곡 아래 물, 깊은 지혜' },
    
    // 15-16: 무인, 기묘 - 성두토 (城頭土) ✅
    '무인': { name: '성두토', element: '토', description: '성벽 위의 흙, 방어와 보호' },
    '기묘': { name: '성두토', element: '토', description: '성벽 위의 흙, 방어와 보호' },
    
    // 17-18: 경진, 신사 - 백강금 (白鑞金) ⚡ 수정: 백납금 → 백강금
    '경진': { name: '백강금', element: '금', description: '흰 납의 금, 순수함과 정제' },
    '신사': { name: '백강금', element: '금', description: '흰 납의 금, 순수함과 정제' },
    
    // 19-20: 임오, 계미 - 양류목 (楊柳木) ✅
    '임오': { name: '양류목', element: '목', description: '버드나무, 유연함과 적응력' },
    '계미': { name: '양류목', element: '목', description: '버드나무, 유연함과 적응력' },
    
    // ===== 21-30: 갑신 ~ 계사 =====
    // 21-22: 갑신, 을유 - 천중수 (泉中水) ⚡ 수정: 천하수 → 천중수
    '갑신': { name: '천중수', element: '수', description: '샘 가운데 물, 순수함과 원천' },
    '을유': { name: '천중수', element: '수', description: '샘 가운데 물, 순수함과 원천' },
    
    // 23-24: 병술, 정해 - 옥상토 (屋上土) ✅
    '병술': { name: '옥상토', element: '토', description: '지붕 위의 흙, 보호와 안정' },
    '정해': { name: '옥상토', element: '토', description: '지붕 위의 흙, 보호와 안정' },
    
    // 25-26: 무자, 기축 - 벽력화 (霹靂火) ✅
    '무자': { name: '벽력화', element: '화', description: '번개불, 강렬함과 순간적 힘' },
    '기축': { name: '벽력화', element: '화', description: '번개불, 강렬함과 순간적 힘' },
    
    // 27-28: 경인, 신묘 - 송백목 (松柏木) ✅
    '경인': { name: '송백목', element: '목', description: '소나무와 잣나무, 굳건함과 절개' },
    '신묘': { name: '송백목', element: '목', description: '소나무와 잣나무, 굳건함과 절개' },
    
    // 29-30: 임진, 계사 - 장류수 (長流水) ✅
    '임진': { name: '장류수', element: '수', description: '길게 흐르는 물, 지속성과 흐름' },
    '계사': { name: '장류수', element: '수', description: '길게 흐르는 물, 지속성과 흐름' },
    
    // ===== 31-40: 갑오 ~ 계묘 =====
    // 31-32: 갑오, 을미 - 사중금 (沙中金) ✅
    '갑오': { name: '사중금', element: '금', description: '모래 속의 금, 숨은 가치' },
    '을미': { name: '사중금', element: '금', description: '모래 속의 금, 숨은 가치' },
    
    // 33-34: 병신, 정유 - 산하화 (山下火) ✅
    '병신': { name: '산하화', element: '화', description: '산 아래 불, 따뜻함과 온기' },
    '정유': { name: '산하화', element: '화', description: '산 아래 불, 따뜻함과 온기' },
    
    // 35-36: 무술, 기해 - 평지목 (平地木) ✅
    '무술': { name: '평지목', element: '목', description: '평지의 나무, 넓은 포용' },
    '기해': { name: '평지목', element: '목', description: '평지의 나무, 넓은 포용' },
    
    // 37-38: 경자, 신축 - 벽상토 (壁上土) ✅
    '경자': { name: '벽상토', element: '토', description: '벽 위의 흙, 꾸밈과 장식' },
    '신축': { name: '벽상토', element: '토', description: '벽 위의 흙, 꾸밈과 장식' },
    
    // 39-40: 임인, 계묘 - 금박금 (金箔金) ✅
    '임인': { name: '금박금', element: '금', description: '금박, 화려함과 표면적 아름다움' },
    '계묘': { name: '금박금', element: '금', description: '금박, 화려함과 표면적 아름다움' },
    
    // ===== 41-50: 갑진 ~ 계축 =====
    // 41-42: 갑진, 을사 - 복등화 (覆燈火) ✅
    '갑진': { name: '복등화', element: '화', description: '덮인 등불, 내면의 빛' },
    '을사': { name: '복등화', element: '화', description: '덮인 등불, 내면의 빛' },
    
    // 43-44: 병오, 정미 - 천하수 (天河水) ✅
    '병오': { name: '천하수', element: '수', description: '은하수, 광대함과 신비' },
    '정미': { name: '천하수', element: '수', description: '은하수, 광대함과 신비' },
    
    // 45-46: 무신, 기유 - 대역토 (大驛土) ✅
    '무신': { name: '대역토', element: '토', description: '큰 역참의 흙, 연결과 교류' },
    '기유': { name: '대역토', element: '토', description: '큰 역참의 흙, 연결과 교류' },
    
    // 47-48: 경술, 신해 - 차천금 (釵釧金) ✅
    '경술': { name: '차천금', element: '금', description: '비녀와 팔찌 금, 장식과 아름다움' },
    '신해': { name: '차천금', element: '금', description: '비녀와 팔찌 금, 장식과 아름다움' },
    
    // 49-50: 임자, 계축 - 상벽목 (桑拓木) ⚡ 수정: 상자목 → 상벽목
    '임자': { name: '상벽목', element: '목', description: '뽕나무와 산뽕나무, 실용과 양잠' },
    '계축': { name: '상벽목', element: '목', description: '뽕나무와 산뽕나무, 실용과 양잠' },
    
    // ===== 51-60: 갑인 ~ 계해 =====
    // 51-52: 갑인, 을묘 - 대계수 (大溪水) ✅
    '갑인': { name: '대계수', element: '수', description: '큰 시냇물, 활기와 생동감' },
    '을묘': { name: '대계수', element: '수', description: '큰 시냇물, 활기와 생동감' },
    
    // 53-54: 병진, 정사 - 사중토 (沙中土) ✅
    '병진': { name: '사중토', element: '토', description: '모래 속의 흙, 축적과 기반' },
    '정사': { name: '사중토', element: '토', description: '모래 속의 흙, 축적과 기반' },
    
    // 55-56: 무오, 기미 - 천상화 (天上火) ✅
    '무오': { name: '천상화', element: '화', description: '하늘의 불(태양), 빛남과 권위' },
    '기미': { name: '천상화', element: '화', description: '하늘의 불(태양), 빛남과 권위' },
    
    // 57-58: 경신, 신유 - 석류목 (石榴木) ✅
    '경신': { name: '석류목', element: '목', description: '석류나무, 풍요와 다산' },
    '신유': { name: '석류목', element: '목', description: '석류나무, 풍요와 다산' },
    
    // 59-60: 임술, 계해 - 대해수 (大海水) ✅
    '임술': { name: '대해수', element: '수', description: '큰 바다, 무한함과 포용' },
    '계해': { name: '대해수', element: '수', description: '큰 바다, 무한함과 포용' },
};

// ============================================
// 조회 함수
// ============================================

/**
 * 간지로 납음 조회
 */
export function getNapeum(gan: string, ji: string): NapeumInfo | null {
    const ganji = gan + ji;
    return NAPEUM_TABLE[ganji] || null;
}

/**
 * 간지 문자열로 납음 조회
 */
export function getNapeumByGanji(ganji: string): NapeumInfo | null {
    return NAPEUM_TABLE[ganji] || null;
}

/**
 * 사주 전체 납음 분석
 */
export interface SajuPillars {
    year: { gan: string; ji: string };
    month: { gan: string; ji: string };
    day: { gan: string; ji: string };
    hour: { gan: string; ji: string };
}

export interface NapeumAnalysis {
    yearNapeum: NapeumInfo | null;
    monthNapeum: NapeumInfo | null;
    dayNapeum: NapeumInfo | null;
    hourNapeum: NapeumInfo | null;
    
    // 일주 납음 (가장 중요)
    dayNapeumName: string;
    dayNapeumElement: string;
    
    // 요약
    summary: string;
}

/**
 * 사주 전체 납음 분석
 */
export function analyzeNapeum(saju: SajuPillars): NapeumAnalysis {
    const yearNapeum = getNapeum(saju.year.gan, saju.year.ji);
    const monthNapeum = getNapeum(saju.month.gan, saju.month.ji);
    const dayNapeum = getNapeum(saju.day.gan, saju.day.ji);
    const hourNapeum = getNapeum(saju.hour.gan, saju.hour.ji);

    return {
        yearNapeum,
        monthNapeum,
        dayNapeum,
        hourNapeum,
        dayNapeumName: dayNapeum?.name || '',
        dayNapeumElement: dayNapeum?.element || '',
        summary: [
            yearNapeum?.name,
            monthNapeum?.name,
            dayNapeum?.name,
            hourNapeum?.name,
        ].filter(Boolean).join('/'),
    };
}

/**
 * 모든 납음 목록 (UI 표시용)
 */
export function getAllNapeumTypes(): { name: string; element: string; description: string }[] {
    const seen = new Set<string>();
    const result: { name: string; element: string; description: string }[] = [];

    for (const info of Object.values(NAPEUM_TABLE)) {
        if (!seen.has(info.name)) {
            seen.add(info.name);
            result.push({
                name: info.name,
                element: info.element,
                description: info.description,
            });
        }
    }

    return result;
}
