/**
 * 세운(歲運) 및 월운(月運) 모듈
 * 
 * 세운: 연도별 운세 (60갑자 순환)
 * 월운: 월별 운세 (연두법에 따른 월간 계산)
 */

import { HEAVENLY_STEMS, EARTHLY_BRANCHES, Pillar, SajuResult, STEM_INFO, BRANCH_INFO } from './manse';
import { getTwelveLuckStar } from './twelveLuckStars';
import { getFortuneShinsalArray } from './twelveShinsal';

// ===== 60갑자 배열 생성 =====
const SIXTY_GANJI: string[] = [];
for (let i = 0; i < 60; i++) {
    const stem = HEAVENLY_STEMS[i % 10];
    const branch = EARTHLY_BRANCHES[i % 12];
    SIXTY_GANJI.push(stem + branch);
}

export interface YearlyFortune {
    year: number;           // 양력 연도
    age: number;            // 만 나이
    koreanAge: number;      // 한국 나이
    gan: string;            // 천간
    ji: string;             // 지지
    ganElement: string;     // 천간 오행
    jiElement: string;      // 지지 오행
    tenGod: string;         // 천간 십성 (일간 기준)
    jiTenGod: string;       // 지지 십성 (일간 기준)
    luckStar: string;       // 12운성 (일간 기준)
    twelveShinsal: string[]; // 12신살 (년지/일지 기준)
}

export interface MonthlyFortune {
    month: number;          // 1-12월
    gan: string;            // 천간
    ji: string;             // 지지
    ganElement: string;     // 천간 오행
    jiElement: string;      // 지지 오행
    tenGod: string;         // 천간 십성
    jiTenGod: string;       // 지지 십성
    luckStar: string;       // 12운성
    twelveShinsal: string[]; // 12신살 (년지/일지 기준)
}

/**
 * 특정 연도의 간지(干支) 계산
 * 갑자년(甲子年) = 1984년 기준
 */
export function getYearGanji(year: number): { gan: string; ji: string } {
    // 1984년 = 갑자년 (인덱스 0)
    const offset = (year - 1984) % 60;
    const index = offset >= 0 ? offset : 60 + offset;
    
    const gan = HEAVENLY_STEMS[index % 10];
    const ji = EARTHLY_BRANCHES[index % 12];
    
    return { gan, ji };
}

/**
 * 연두법(年頭法)에 따른 월간(月干) 계산
 * 
 * 년간에 따라 1월(인월) 천간이 결정됨:
 * - 갑/기년 → 병인월 시작
 * - 을/경년 → 무인월 시작
 * - 병/신년 → 경인월 시작
 * - 정/임년 → 임인월 시작
 * - 무/계년 → 갑인월 시작
 */
const MONTH_STEM_START: Record<string, string> = {
    '갑': '병', '기': '병',  // 병인월 시작
    '을': '무', '경': '무',  // 무인월 시작
    '병': '경', '신': '경',  // 경인월 시작
    '정': '임', '임': '임',  // 임인월 시작
    '무': '갑', '계': '갑',  // 갑인월 시작
};

// 월별 지지 (절기 기준, 인월=1월~축월=12월)
const MONTH_BRANCHES = ['인', '묘', '진', '사', '오', '미', '신', '유', '술', '해', '자', '축'];

/**
 * 특정 연도의 월간지(月干支) 계산
 * @param yearGan 년간
 * @param month 1-12 (1=인월, 2=묘월, ...)
 */
export function getMonthGanji(yearGan: string, month: number): { gan: string; ji: string } {
    const startStem = MONTH_STEM_START[yearGan];
    const startIndex = HEAVENLY_STEMS.indexOf(startStem);
    
    // 월에 따른 천간 오프셋
    const stemIndex = (startIndex + (month - 1)) % 10;
    const gan = HEAVENLY_STEMS[stemIndex];
    const ji = MONTH_BRANCHES[month - 1];
    
    return { gan, ji };
}

/**
 * 십성(十神) 계산 헬퍼
 */
function calculateTenGod(dayStem: string, targetStem: string): string {
    const dayInfo = STEM_INFO[dayStem];
    const targetInfo = STEM_INFO[targetStem];
    
    if (!dayInfo || !targetInfo) return '';
    
    const sameYinYang = dayInfo.yinYang === targetInfo.yinYang;
    const dayElement = dayInfo.element;
    const targetElement = targetInfo.element;
    
    // 오행 관계
    const generates: Record<string, string> = { Wood: 'Fire', Fire: 'Earth', Earth: 'Metal', Metal: 'Water', Water: 'Wood' };
    const controls: Record<string, string> = { Wood: 'Earth', Fire: 'Metal', Earth: 'Water', Metal: 'Wood', Water: 'Fire' };
    
    if (dayElement === targetElement) {
        return sameYinYang ? '비견' : '겁재';
    } else if (generates[dayElement] === targetElement) {
        return sameYinYang ? '식신' : '상관';
    } else if (generates[targetElement] === dayElement) {
        return sameYinYang ? '편인' : '정인';
    } else if (controls[dayElement] === targetElement) {
        return sameYinYang ? '편재' : '정재';
    } else if (controls[targetElement] === dayElement) {
        return sameYinYang ? '편관' : '정관';
    }
    
    return '';
}

/**
 * 지지 십성 계산 (지지의 본기 기준)
 */
function calculateJiTenGod(dayStem: string, branch: string): string {
    // 지지의 본기 천간
    const BRANCH_MAIN_STEM: Record<string, string> = {
        '자': '계', '축': '기', '인': '갑', '묘': '을',
        '진': '무', '사': '병', '오': '정', '미': '기',
        '신': '경', '유': '신', '술': '무', '해': '임'
    };
    
    const mainStem = BRANCH_MAIN_STEM[branch];
    return mainStem ? calculateTenGod(dayStem, mainStem) : '';
}

/**
 * 세운(歲運) 계산 - 특정 기간의 연도별 운세
 * @param birthYear 출생 연도
 * @param dayStem 일간
 * @param startYear 시작 연도
 * @param count 계산할 연도 수
 * @param yearBranch 원국 년지 (12신살 계산용)
 * @param dayBranch 원국 일지 (12신살 계산용)
 */
export function calculateYearlyFortunes(
    birthYear: number,
    dayStem: string,
    startYear: number,
    count: number = 10,
    yearBranch: string = '',
    dayBranch: string = ''
): YearlyFortune[] {
    const results: YearlyFortune[] = [];
    
    for (let i = 0; i < count; i++) {
        const year = startYear + i;
        const { gan, ji } = getYearGanji(year);
        
        const twelveShinsal = (yearBranch && dayBranch)
            ? getFortuneShinsalArray(yearBranch, dayBranch, ji)
            : [];
        
        results.push({
            year,
            age: year - birthYear,
            koreanAge: year - birthYear + 1,
            gan,
            ji,
            ganElement: STEM_INFO[gan]?.element || '',
            jiElement: BRANCH_INFO[ji]?.element || '',
            tenGod: calculateTenGod(dayStem, gan),
            jiTenGod: calculateJiTenGod(dayStem, ji),
            luckStar: getTwelveLuckStar(dayStem, ji),
            twelveShinsal,
        });
    }
    
    return results;
}

/**
 * 월운(月運) 계산 - 특정 연도의 12개월 운세
 * @param year 양력 연도
 * @param dayStem 일간
 * @param yearBranch 원국 년지 (12신살 계산용)
 * @param dayBranch 원국 일지 (12신살 계산용)
 */
export function calculateMonthlyFortunes(
    year: number,
    dayStem: string,
    yearBranch: string = '',
    dayBranch: string = ''
): MonthlyFortune[] {
    const { gan: yearGan } = getYearGanji(year);
    const results: MonthlyFortune[] = [];
    
    for (let month = 1; month <= 12; month++) {
        const { gan, ji } = getMonthGanji(yearGan, month);
        
        const twelveShinsal = (yearBranch && dayBranch)
            ? getFortuneShinsalArray(yearBranch, dayBranch, ji)
            : [];
        
        results.push({
            month,
            gan,
            ji,
            ganElement: STEM_INFO[gan]?.element || '',
            jiElement: BRANCH_INFO[ji]?.element || '',
            tenGod: calculateTenGod(dayStem, gan),
            jiTenGod: calculateJiTenGod(dayStem, ji),
            luckStar: getTwelveLuckStar(dayStem, ji),
            twelveShinsal,
        });
    }
    
    return results;
}

/**
 * 전생애 세운 계산 (출생년도 ~ 100세까지)
 * DB 저장용
 */
export function calculateLifetimeFortunes(
    birthYear: number,
    dayStem: string,
    maxAge: number = 100
): YearlyFortune[] {
    return calculateYearlyFortunes(birthYear, dayStem, birthYear, maxAge);
}
