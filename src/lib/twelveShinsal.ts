/**
 * 12신살 (十二神殺) 모듈
 * 
 * 삼합의 원리를 이용한 12가지 체계적인 신살
 * 년지/일지 기준으로 4기둥 각 지지를 체크
 * 
 * 순서: 겁살 → 재살 → 천살 → 지살 → 년살 → 월살 → 망신살 → 장성살 → 반안살 → 역마살 → 육해살 → 화개살
 */

import { SajuResult } from './manse';

// ============================================
// 타입 정의
// ============================================

export interface TwelveShinsalResult {
    name: string;
    index: number;          // 0-11
    type: 'positive' | 'negative' | 'neutral';
    positions: string[];    // 발견된 위치
    description: string;
}

// 12신살 정보 (export for external use)
export const TWELVE_SHINSAL_INFO: Array<{
    name: string;
    type: 'positive' | 'negative' | 'neutral';
    description: string;
}> = [
    { name: '겁살', type: 'negative', description: '빼앗김, 강제성, 돌발 손실' },
    { name: '재살', type: 'negative', description: '수옥살, 관재구설, 제약' },
    { name: '천살', type: 'negative', description: '천재지변, 불가항력, 예측불가' },
    { name: '지살', type: 'neutral', description: '이동, 변동, 역마와 유사' },
    { name: '년살', type: 'neutral', description: '도화살, 인기, 유흥, 이성' },
    { name: '월살', type: 'negative', description: '고초, 답답함, 정체' },
    { name: '망신살', type: 'negative', description: '망신, 실수로 인한 노출' },
    { name: '장성살', type: 'positive', description: '리더, 중심, 정점, 성취' },
    { name: '반안살', type: 'positive', description: '말안장에 오름, 합격, 성공' },
    { name: '역마살', type: 'neutral', description: '이동, 분주함, 해외, 변화' },
    { name: '육해살', type: 'negative', description: '여섯 해로움, 질병 주의' },
    { name: '화개살', type: 'neutral', description: '예술, 종교, 마무리, 반복' },
];

// ============================================
// 삼합 기반 12신살 시작점 테이블
// ============================================

/**
 * 삼합별 12신살 시작 인덱스 (겁살 위치)
 * 
 * 인오술(火) 삼합: 겁살 = 해 → 순환 시작
 * 사유축(金) 삼합: 겁살 = 인
 * 신자진(水) 삼합: 겁살 = 사
 * 해묘미(木) 삼합: 겁살 = 신
 */
const SAMHAP_GEOBSAL_START: Record<string, string> = {
    // 인오술 삼합 → 겁살 시작점 = 해
    '인': '해', '오': '해', '술': '해',
    // 사유축 삼합 → 겁살 시작점 = 인
    '사': '인', '유': '인', '축': '인',
    // 신자진 삼합 → 겁살 시작점 = 사
    '신': '사', '자': '사', '진': '사',
    // 해묘미 삼합 → 겁살 시작점 = 신
    '해': '신', '묘': '신', '미': '신',
};

// 12지지 순서
const BRANCHES_ORDER = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

/**
 * 특정 지지가 12신살 중 어떤 것인지 계산
 * @param baseBranch 기준 지지 (년지 또는 일지)
 * @param targetBranch 대상 지지
 * @returns 12신살 인덱스 (0-11) 또는 -1
 */
function getShinsalIndex(baseBranch: string, targetBranch: string): number {
    const geobsalBranch = SAMHAP_GEOBSAL_START[baseBranch];
    if (!geobsalBranch) return -1;
    
    const startIndex = BRANCHES_ORDER.indexOf(geobsalBranch);
    const targetIndex = BRANCHES_ORDER.indexOf(targetBranch);
    
    if (startIndex === -1 || targetIndex === -1) return -1;
    
    // 겁살부터 순환
    return (targetIndex - startIndex + 12) % 12;
}

/**
 * 특정 지지의 12신살 이름 반환 (외부용)
 * @param baseBranch 기준 지지 (년지 또는 일지)
 * @param targetBranch 대상 지지 (대운/세운/월운 지지)
 * @returns 12신살 이름 또는 빈 문자열
 */
export function getShinsalName(baseBranch: string, targetBranch: string): string {
    const index = getShinsalIndex(baseBranch, targetBranch);
    if (index < 0 || index >= 12) return '';
    return TWELVE_SHINSAL_INFO[index].name;
}

/**
 * 대운/세운/월운용 12신살 배열 반환 (기준 표시)
 * 년지 기준 + 일지 기준 모두 계산, 기준 명시
 * @param yearBranch 원국 년지
 * @param dayBranch 원국 일지
 * @param fortuneBranch 운(運)의 지지
 * @returns 12신살 문자열 배열 (예: ['역마살(년,일)', '화개살(일)'])
 */
export function getFortuneShinsalArray(
    yearBranch: string,
    dayBranch: string,
    fortuneBranch: string
): string[] {
    // 각 기준별로 신살 계산
    const yearBasedShinsal = getShinsalName(yearBranch, fortuneBranch);
    const dayBasedShinsal = getShinsalName(dayBranch, fortuneBranch);
    
    // 결과 맵: 신살명 -> 기준 배열
    const shinsalMap: Record<string, string[]> = {};
    
    if (yearBasedShinsal) {
        shinsalMap[yearBasedShinsal] = shinsalMap[yearBasedShinsal] || [];
        shinsalMap[yearBasedShinsal].push('년');
    }
    
    if (dayBasedShinsal) {
        shinsalMap[dayBasedShinsal] = shinsalMap[dayBasedShinsal] || [];
        if (!shinsalMap[dayBasedShinsal].includes('일')) {
            shinsalMap[dayBasedShinsal].push('일');
        }
    }
    
    // '역마살(년,일)' 형태로 변환
    return Object.entries(shinsalMap).map(([name, bases]) => 
        `${name}(${bases.join(',')})`
    );
}

// ============================================
// 분석 함수
// ============================================

/**
 * 특정 기준(년지/일지)으로 12신살 분석
 */
export function analyzeTwelveShinsal(
    baseBranch: string,
    allBranches: string[],
    basis: '년' | '일'
): TwelveShinsalResult[] {
    const results: TwelveShinsalResult[] = [];
    const positionNames = ['년', '월', '일', '시'];
    
    // 각 12신살에 대해 해당하는 위치 찾기
    const shinsalPositions: string[][] = Array(12).fill(null).map(() => []);
    
    allBranches.forEach((branch, i) => {
        const shinsalIndex = getShinsalIndex(baseBranch, branch);
        if (shinsalIndex >= 0 && shinsalIndex < 12) {
            shinsalPositions[shinsalIndex].push(positionNames[i]);
        }
    });
    
    // 해당되는 신살만 결과에 포함
    shinsalPositions.forEach((positions, index) => {
        if (positions.length > 0) {
            const info = TWELVE_SHINSAL_INFO[index];
            results.push({
                name: info.name,
                index,
                type: info.type,
                positions,
                description: `[${basis}지 기준] ${positions.join(',')}에 ${info.name}. ${info.description}`,
            });
        }
    });
    
    return results;
}

/**
 * 사주 전체 12신살 분석 (년지 + 일지 기준)
 */
export function analyzeAllTwelveShinsal(saju: SajuResult): TwelveShinsalResult[] {
    const allBranches = [saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji];
    
    // 년지 기준
    const yearBased = analyzeTwelveShinsal(saju.year.ji, allBranches, '년');
    
    // 일지 기준
    const dayBased = analyzeTwelveShinsal(saju.day.ji, allBranches, '일');
    
    // 합치되 중복 제거 (같은 신살이 둘 다 있으면 둘 다 표시)
    return [...yearBased, ...dayBased];
}

/**
 * 12신살 요약 (주요 신살만)
 */
export function getTwelveShinsalSummary(results: TwelveShinsalResult[]): string[] {
    // 양성/부정적 신살 위주로 요약
    const important = results.filter(r => 
        ['역마살', '도화살', '년살', '화개살', '장성살', '반안살', '겁살', '재살', '망신살'].includes(r.name)
    );
    
    return important.map(r => `${r.name}(${r.positions.join(',')})`);
}
