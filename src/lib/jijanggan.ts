/**
 * 지장간(支藏干) 모듈
 * 지지(地支) 안에 숨어있는 천간(天干)을 분석합니다.
 * 
 * 지장간은 본기(本氣), 중기(中氣), 여기(餘氣)로 구분됩니다:
 * - 본기: 해당 지지의 주된 기운 (가장 강함)
 * - 중기: 두 번째 기운 (있는 경우)
 * - 여기: 세 번째 기운 (있는 경우)
 */

import { STEM_INFO, BRANCH_INFO } from './manse';

export interface JijangganInfo {
    branch: string;       // 지지
    bongi: string;        // 본기 (主氣)
    junggi?: string;      // 중기 (있으면)
    yeogi?: string;       // 여기 (있으면)
    all: string[];        // 모든 지장간
    elements: string[];   // 지장간 오행
}

// 지장간 테이블 (한글)
export const JIJANGGAN_TABLE: Record<string, { bongi: string; junggi?: string; yeogi?: string }> = {
    // 자(子) - 11월
    '자': { bongi: '계' },
    
    // 축(丑) - 12월 (토 월지, 습토)
    '축': { bongi: '기', junggi: '계', yeogi: '신' },
    
    // 인(寅) - 1월 (봄의 시작)
    '인': { bongi: '갑', junggi: '병', yeogi: '무' },
    
    // 묘(卯) - 2월
    '묘': { bongi: '을' },
    
    // 진(辰) - 3월 (토 월지, 습토)
    '진': { bongi: '무', junggi: '을', yeogi: '계' },
    
    // 사(巳) - 4월
    '사': { bongi: '병', junggi: '무', yeogi: '경' },
    
    // 오(午) - 5월
    '오': { bongi: '정', junggi: '기' },
    
    // 미(未) - 6월 (토 월지, 조토)
    '미': { bongi: '기', junggi: '정', yeogi: '을' },
    
    // 신(申) - 7월
    '신': { bongi: '경', junggi: '임', yeogi: '무' },
    
    // 유(酉) - 8월
    '유': { bongi: '신' },
    
    // 술(戌) - 9월 (토 월지, 조토)
    '술': { bongi: '무', junggi: '신', yeogi: '정' },
    
    // 해(亥) - 10월
    '해': { bongi: '임', junggi: '갑' },
};

// 한자 매핑
export const BRANCH_HANJA: Record<string, string> = {
    '자': '子', '축': '丑', '인': '寅', '묘': '卯',
    '진': '辰', '사': '巳', '오': '午', '미': '未',
    '신': '申', '유': '酉', '술': '戌', '해': '亥'
};

export const STEM_HANJA: Record<string, string> = {
    '갑': '甲', '을': '乙', '병': '丙', '정': '丁', '무': '戊',
    '기': '己', '경': '庚', '신': '辛', '임': '壬', '계': '癸'
};

/**
 * 특정 지지의 지장간 정보 반환
 */
export function getJijanggan(branch: string): JijangganInfo | null {
    const data = JIJANGGAN_TABLE[branch];
    if (!data) return null;
    
    const all: string[] = [data.bongi];
    if (data.junggi) all.push(data.junggi);
    if (data.yeogi) all.push(data.yeogi);
    
    const elements = all.map(stem => STEM_INFO[stem]?.element || 'Unknown');
    
    return {
        branch,
        bongi: data.bongi,
        junggi: data.junggi,
        yeogi: data.yeogi,
        all,
        elements
    };
}

/**
 * 지지 배열의 지장간 정보 반환
 */
export function getAllJijanggan(branches: string[]): JijangganInfo[] {
    return branches
        .map(getJijanggan)
        .filter((info): info is JijangganInfo => info !== null);
}

export interface SajuJijangganAnalysis {
    year: JijangganInfo;
    month: JijangganInfo;
    day: JijangganInfo;
    hour: JijangganInfo | null;  // 시간 미상 시 null
    
    // 통계
    hiddenStems: {
        stem: string;
        element: string;
        count: number;
        positions: string[];
    }[];
    
    // 일간과의 관계
    dayMasterRelations: {
        stem: string;
        tenGod: string;
        position: string;
    }[];
}

/**
 * 사주 전체 지장간 분석
 * @param hourBranch 시지 (시간 미상 시 빈 문자열 '')
 */
export function analyzeSajuJijanggan(
    yearBranch: string,
    monthBranch: string,
    dayBranch: string,
    hourBranch: string,
    dayStem: string,
    calculateTenGod: (dayStem: string, target: string, isStem: boolean) => string
): SajuJijangganAnalysis {
    const yearJj = getJijanggan(yearBranch)!;
    const monthJj = getJijanggan(monthBranch)!;
    const dayJj = getJijanggan(dayBranch)!;
    // 시간 미상 시 hourJj는 null
    const hourJj = hourBranch ? getJijanggan(hourBranch) : null;
    
    // 모든 지장간 수집
    const allHiddenStems: { stem: string; position: string }[] = [];
    
    const addStems = (jj: JijangganInfo | null, position: string) => {
        if (jj) {
            jj.all.forEach(stem => {
                allHiddenStems.push({ stem, position });
            });
        }
    };
    
    addStems(yearJj, '년지');
    addStems(monthJj, '월지');
    addStems(dayJj, '일지');
    addStems(hourJj, '시지');  // hourJj가 null이면 건너뜀
    
    // 천간별 통계
    const stemCounts: Record<string, { count: number; positions: string[] }> = {};
    allHiddenStems.forEach(({ stem, position }) => {
        if (!stemCounts[stem]) {
            stemCounts[stem] = { count: 0, positions: [] };
        }
        stemCounts[stem].count++;
        stemCounts[stem].positions.push(position);
    });
    
    const hiddenStems = Object.entries(stemCounts).map(([stem, data]) => ({
        stem,
        element: STEM_INFO[stem]?.element || 'Unknown',
        count: data.count,
        positions: data.positions
    })).sort((a, b) => b.count - a.count);
    
    // 일간과의 십성 관계
    const dayMasterRelations = allHiddenStems.map(({ stem, position }) => ({
        stem,
        tenGod: calculateTenGod(dayStem, stem, true),
        position
    }));
    
    return {
        year: yearJj,
        month: monthJj,
        day: dayJj,
        hour: hourJj,  // 시간 미상 시 null
        hiddenStems,
        dayMasterRelations
    };
}

/**
 * 지장간 세력 분석 (일간 강약 판단용)
 */
export function analyzeJijangganStrength(
    sajuJijanggan: SajuJijangganAnalysis,
    dayStem: string
): {
    supportingStems: number;    // 일간을 돕는 지장간 수
    drainingStems: number;      // 일간을 빼는 지장간 수  
    controllingStems: number;   // 일간을 극하는 지장간 수
    isStrong: boolean;          // 신강 여부
} {
    const dayElement = STEM_INFO[dayStem]?.element;
    if (!dayElement) {
        return { supportingStems: 0, drainingStems: 0, controllingStems: 0, isStrong: false };
    }
    
    let supporting = 0;
    let draining = 0;
    let controlling = 0;
    
    const elementCycle = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
    const dayIdx = elementCycle.indexOf(dayElement);
    
    sajuJijanggan.hiddenStems.forEach(({ element, count }) => {
        const elemIdx = elementCycle.indexOf(element);
        
        // 같은 오행 또는 생하는 오행 = 지원
        if (element === dayElement || (elemIdx + 1) % 5 === dayIdx) {
            supporting += count;
        }
        // 설기하는 오행 = 소모
        else if ((dayIdx + 1) % 5 === elemIdx) {
            draining += count;
        }
        // 극하는 오행 = 제어
        else if ((elemIdx + 2) % 5 === dayIdx) {
            controlling += count;
        }
    });
    
    // 신강 판단: 지원 >= 소모 + 제어
    const isStrong = supporting >= (draining + controlling);
    
    return {
        supportingStems: supporting,
        drainingStems: draining,
        controllingStems: controlling,
        isStrong
    };
}

/**
 * 월령 (月令) 반환
 * 월지의 정기(正氣) = 해당 월을 지배하는 천간
 * 
 * @param monthBranch 월지
 * @returns 월령 천간
 */
export function getWollyeong(monthBranch: string): string {
    const jijanggan = JIJANGGAN_TABLE[monthBranch];
    if (!jijanggan) {
        throw new Error(`Invalid month branch: ${monthBranch}`);
    }
    return jijanggan.bongi;  // 본기 = 정기 = 월령
}

/**
 * 월령 상세 정보
 */
export function getWollyeongInfo(monthBranch: string): {
    wollyeong: string;
    wollyeongElement: string;
    jijanggan: JijangganInfo;
} | null {
    const jjg = getJijanggan(monthBranch);
    if (!jjg) return null;
    
    const wollyeong = jjg.bongi;
    const wollyeongElement = STEM_INFO[wollyeong]?.element || '';
    
    return {
        wollyeong,
        wollyeongElement,
        jijanggan: jjg,
    };
}
