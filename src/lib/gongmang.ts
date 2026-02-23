/**
 * 공망 (空亡) 모듈
 * 
 * 60갑자를 6순(旬)으로 나누어, 기준주가 속한 순에서 짝이 없는 2개 지지
 * 천중살(天中殺)이라고도 함
 * 
 * - 일주 기준 공망: 가장 일반적으로 사용
 * - 년주 기준 공망: 세운/대운 분석에 사용
 */

import { HEAVENLY_STEMS, EARTHLY_BRANCHES, Pillar } from './manse';

/**
 * 60갑자 배열 생성
 */
const SIXTY_GANJI: string[] = [];
for (let i = 0; i < 60; i++) {
    const stem = HEAVENLY_STEMS[i % 10];
    const branch = EARTHLY_BRANCHES[i % 12];
    SIXTY_GANJI.push(stem + branch);
}

/**
 * 6순(旬)별 공망 지지
 * - 갑자순(甲子旬): 술, 해 공망
 * - 갑술순(甲戌旬): 신, 유 공망
 * - 갑신순(甲申旬): 오, 미 공망
 * - 갑오순(甲午旬): 진, 사 공망
 * - 갑진순(甲辰旬): 인, 묘 공망
 * - 갑인순(甲寅旬): 자, 축 공망
 */
const GONGMANG_TABLE: [string, string][] = [
    ['술', '해'],  // 갑자~계유
    ['신', '유'],  // 갑술~계미
    ['오', '미'],  // 갑신~계사
    ['진', '사'],  // 갑오~계묘
    ['인', '묘'],  // 갑진~계축
    ['자', '축'],  // 갑인~계해
];

export interface GongmangResult {
    // 일주 기준 공망
    dayBased: {
        branches: [string, string];
        affectedPositions: string[];  // 어느 위치가 공망인지
        resolved: string[];           // 🆕 탈공망된 지지
    };
    // 년주 기준 공망
    yearBased: {
        branches: [string, string];
        affectedPositions: string[];
        resolved: string[];           // 🆕 탈공망된 지지
    };
    // 레거시 호환
    branches: [string, string];
    yearGongmang: boolean;
    monthGongmang: boolean;
    hourGongmang: boolean;
    description: string;
}

/**
 * 특정 주(柱) 기준 공망 계산
 * @param pillar 기준 주 (년주 또는 일주)
 * @returns 공망 지지 2개
 */
export function calculateGongmangByPillar(pillar: Pillar): [string, string] {
    const ganji = pillar.gan + pillar.ji;
    const index = SIXTY_GANJI.indexOf(ganji);
    
    if (index === -1) {
        throw new Error(`Invalid pillar: ${ganji}`);
    }
    
    // 어느 순에 속하는지 (0-5)
    const xunIndex = Math.floor(index / 10);
    
    return GONGMANG_TABLE[xunIndex];
}

/**
 * 일주 기준 공망 계산 (레거시 호환)
 */
export function calculateGongmang(dayPillar: Pillar): [string, string] {
    return calculateGongmangByPillar(dayPillar);
}

// ============================================
// 탈공망(脫空亡) 분석
// 합(合) 또는 충(衝)이 발생하면 공망 해소
// ============================================

// 육합 테이블
const YUK_HAP_PAIRS: [string, string][] = [
    ['자', '축'], ['인', '해'], ['묘', '술'],
    ['진', '유'], ['사', '신'], ['오', '미']
];

// 삼합 테이블
const SAM_HAP_GROUPS: string[][] = [
    ['인', '오', '술'], // 화국
    ['신', '자', '진'], // 수국
    ['해', '묘', '미'], // 목국
    ['사', '유', '축']  // 금국
];

// 육충 테이블
const YUK_CHUNG_PAIRS: [string, string][] = [
    ['자', '오'], ['축', '미'], ['인', '신'],
    ['묘', '유'], ['진', '술'], ['사', '해']
];

/**
 * 탈공망 조건 확인
 * 합(육합, 삼합) 또는 충(육충)이 발생하면 공망 해소
 * 
 * @param gongmangBranches 공망 지지 2개
 * @param allBranches 사주의 모든 지지
 * @returns 해소된 공망 지지 배열
 */
export function checkGongmangResolution(
    gongmangBranches: [string, string],
    allBranches: string[]
): string[] {
    const resolved: string[] = [];
    
    gongmangBranches.forEach(gongmang => {
        // 해당 공망이 사주에 있는지 확인
        if (!allBranches.includes(gongmang)) return;
        
        // 1. 육합으로 해소 확인
        const yukHapPartner = YUK_HAP_PAIRS.find(pair => 
            pair.includes(gongmang)
        )?.find(b => b !== gongmang);
        
        if (yukHapPartner && allBranches.includes(yukHapPartner)) {
            resolved.push(gongmang);
            return;
        }
        
        // 2. 삼합으로 해소 확인 (반합 포함)
        const samHapGroup = SAM_HAP_GROUPS.find(group => group.includes(gongmang));
        if (samHapGroup) {
            const otherMembers = samHapGroup.filter(b => b !== gongmang);
            // 삼합의 다른 구성원 중 하나라도 있으면 반합으로 해소
            if (otherMembers.some(b => allBranches.includes(b))) {
                resolved.push(gongmang);
                return;
            }
        }
        
        // 3. 육충으로 해소 확인
        const chungPartner = YUK_CHUNG_PAIRS.find(pair =>
            pair.includes(gongmang)
        )?.find(b => b !== gongmang);
        
        if (chungPartner && allBranches.includes(chungPartner)) {
            resolved.push(gongmang);
            return;
        }
    });
    
    return resolved;
}

/**
 * 사주 전체에서 공망 분석 (확장판)
 * @param yearPillar 년주
 * @param dayPillar 일주
 * @param allBranches [년지, 월지, 일지, 시지?] - 시간 미상 시 3개
 * @returns 공망 분석 결과
 */
export function analyzeGongmangFull(
    yearPillar: Pillar,
    dayPillar: Pillar,
    allBranches: string[]  // 3개 또는 4개 지지
): GongmangResult {
    const [yearBranch, monthBranch, dayBranch, hourBranch] = allBranches;
    const positionNames = allBranches.length === 4 ? ['년', '월', '일', '시'] : ['년', '월', '일'];
    
    // 일주 기준 공망
    const dayBasedGongmang = calculateGongmangByPillar(dayPillar);
    const dayAffected: string[] = [];
    allBranches.forEach((b, i) => {
        if (i !== 2 && (b === dayBasedGongmang[0] || b === dayBasedGongmang[1])) {
            dayAffected.push(positionNames[i]);
        }
    });
    
    // 일주 기준 탈공망 확인
    const dayResolved = checkGongmangResolution(dayBasedGongmang, allBranches);
    
    // 년주 기준 공망
    const yearBasedGongmang = calculateGongmangByPillar(yearPillar);
    const yearAffected: string[] = [];
    allBranches.forEach((b, i) => {
        if (i !== 0 && (b === yearBasedGongmang[0] || b === yearBasedGongmang[1])) {
            yearAffected.push(positionNames[i]);
        }
    });
    
    // 년주 기준 탈공망 확인
    const yearResolved = checkGongmangResolution(yearBasedGongmang, allBranches);
    
    // 설명 생성
    let description = `[일주기준] ${dayBasedGongmang.join(',')}`;
    if (dayAffected.length > 0) description += ` (${dayAffected.join(',')}에 해당)`;
    if (dayResolved.length > 0) description += ` [${dayResolved.join(',')} 탈공망]`;
    description += ` / [년주기준] ${yearBasedGongmang.join(',')}`;
    if (yearAffected.length > 0) description += ` (${yearAffected.join(',')}에 해당)`;
    if (yearResolved.length > 0) description += ` [${yearResolved.join(',')} 탈공망]`;
    
    return {
        dayBased: {
            branches: dayBasedGongmang,
            affectedPositions: dayAffected,
            resolved: dayResolved,
        },
        yearBased: {
            branches: yearBasedGongmang,
            affectedPositions: yearAffected,
            resolved: yearResolved,
        },
        // 레거시 호환
        branches: dayBasedGongmang,
        yearGongmang: yearBranch === dayBasedGongmang[0] || yearBranch === dayBasedGongmang[1],
        monthGongmang: monthBranch === dayBasedGongmang[0] || monthBranch === dayBasedGongmang[1],
        hourGongmang: hourBranch ? (hourBranch === dayBasedGongmang[0] || hourBranch === dayBasedGongmang[1]) : false,
        description,
    };
}

/**
 * 사주 전체에서 공망 분석 (레거시 호환)
 */
export function analyzeGongmang(
    dayPillar: Pillar,
    yearBranch: string,
    monthBranch: string,
    hourBranch: string
): GongmangResult {
    const yearPillar: Pillar = { gan: '갑', ji: yearBranch }; // 년간은 임의값
    return analyzeGongmangFull(
        yearPillar,
        dayPillar,
        [yearBranch, monthBranch, dayPillar.ji, hourBranch]
    );
}

/**
 * 공망 해설
 */
export const GONGMANG_MEANINGS: Record<string, string> = {
    '년': '조상/부모와의 인연이 약하거나 조기 독립 경향',
    '월': '형제/직장 관계에서 공허함이나 변화가 많음',
    '시': '자녀/말년 운에서 변화나 공허감 가능',
};


