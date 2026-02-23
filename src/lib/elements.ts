/**
 * elements.ts - 오행 분포 계산
 * 
 * 천간 + 지지 + 지장간(본기) 기반 오행 분포 분석
 */

import { STEM_INFO, BRANCH_INFO } from './manse';
import { getJijanggan } from './jijanggan';

// ============================================
// 타입 정의
// ============================================

export type ElementType = 'wood' | 'fire' | 'earth' | 'metal' | 'water';

export interface ElementDistribution {
    wood: number;
    fire: number;
    earth: number;
    metal: number;
    water: number;
}

export interface ElementAnalysis {
    // 분포
    distribution: ElementDistribution;
    
    // 한글 분포
    distributionKorean: {
        목: number;
        화: number;
        토: number;
        금: number;
        수: number;
    };
    
    // 분석
    total: number;              // 총 개수
    missing: string[];          // 부족한 오행 (0개)
    weak: string[];             // 약한 오행 (1개)
    strong: string[];           // 강한 오행 (3개 이상)
    excessive: string[];        // 과다한 오행 (4개 이상)
    
    // 균형 점수 (0-100)
    balanceScore: number;
    
    // 가장 강한/약한 오행
    strongestElement: string;
    weakestElement: string;
}

// ============================================
// 오행 매핑
// ============================================

const ELEMENT_KOREAN_TO_ENGLISH: Record<string, ElementType> = {
    '목': 'wood',
    '화': 'fire',
    '토': 'earth',
    '금': 'metal',
    '수': 'water',
};

const ELEMENT_ENGLISH_TO_KOREAN: Record<ElementType, string> = {
    'wood': '목',
    'fire': '화',
    'earth': '토',
    'metal': '금',
    'water': '수',
};

// ============================================
// 천간/지지 오행 정보
// ============================================

const STEM_ELEMENT: Record<string, string> = {
    '갑': '목', '을': '목',
    '병': '화', '정': '화',
    '무': '토', '기': '토',
    '경': '금', '신': '금',
    '임': '수', '계': '수',
};

const BRANCH_ELEMENT: Record<string, string> = {
    '자': '수',
    '축': '토',
    '인': '목',
    '묘': '목',
    '진': '토',
    '사': '화',
    '오': '화',
    '미': '토',
    '신': '금',
    '유': '금',
    '술': '토',
    '해': '수',
};

// ============================================
// 지장간 본기 테이블 (지장간 모듈과 동일하지만 본기만 사용)
// ============================================

const JIJANGGAN_BONGI: Record<string, string> = {
    '자': '계',  // 수
    '축': '기',  // 토
    '인': '갑',  // 목
    '묘': '을',  // 목
    '진': '무',  // 토
    '사': '병',  // 화
    '오': '정',  // 화
    '미': '기',  // 토
    '신': '경',  // 금
    '유': '신',  // 금
    '술': '무',  // 토
    '해': '임',  // 수
};

// ============================================
// 분석 함수
// ============================================

/**
 * 기본 분포 생성
 */
function createEmptyDistribution(): ElementDistribution {
    return { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
}

/**
 * 오행 추가
 */
function addElement(dist: ElementDistribution, elementKorean: string): void {
    const eng = ELEMENT_KOREAN_TO_ENGLISH[elementKorean];
    if (eng) {
        dist[eng]++;
    }
}

/**
 * 천간의 오행 추가
 */
function addStemElement(dist: ElementDistribution, stem: string): void {
    const elem = STEM_ELEMENT[stem];
    if (elem) {
        addElement(dist, elem);
    }
}

/**
 * 지지의 오행 추가
 */
function addBranchElement(dist: ElementDistribution, branch: string): void {
    const elem = BRANCH_ELEMENT[branch];
    if (elem) {
        addElement(dist, elem);
    }
}

/**
 * 지장간 본기의 오행 추가
 */
function addJijangganBongiElement(dist: ElementDistribution, branch: string): void {
    const bongi = JIJANGGAN_BONGI[branch];
    if (bongi) {
        addStemElement(dist, bongi);
    }
}

// ============================================
// 메인 분석 함수
// ============================================

export interface SajuPillars {
    year: { gan: string; ji: string };
    month: { gan: string; ji: string };
    day: { gan: string; ji: string };
    hour: { gan: string; ji: string };
}

/**
 * 사주 오행 분포 분석
 * 계산 방식: 천간 4개 + 지지 4개 + 지장간 본기 4개 = 12개
 */
export function analyzeElements(saju: SajuPillars): ElementAnalysis {
    const dist = createEmptyDistribution();

    // 1. 천간 4개
    addStemElement(dist, saju.year.gan);
    addStemElement(dist, saju.month.gan);
    addStemElement(dist, saju.day.gan);
    addStemElement(dist, saju.hour.gan);

    // 2. 지지 4개
    addBranchElement(dist, saju.year.ji);
    addBranchElement(dist, saju.month.ji);
    addBranchElement(dist, saju.day.ji);
    addBranchElement(dist, saju.hour.ji);

    // 3. 지장간 본기 4개
    addJijangganBongiElement(dist, saju.year.ji);
    addJijangganBongiElement(dist, saju.month.ji);
    addJijangganBongiElement(dist, saju.day.ji);
    addJijangganBongiElement(dist, saju.hour.ji);

    // 분석
    const total = dist.wood + dist.fire + dist.earth + dist.metal + dist.water;
    
    const missing: string[] = [];
    const weak: string[] = [];
    const strong: string[] = [];
    const excessive: string[] = [];

    const elements: ElementType[] = ['wood', 'fire', 'earth', 'metal', 'water'];
    let maxCount = 0;
    let minCount = Infinity;
    let strongestElement = '';
    let weakestElement = '';

    for (const elem of elements) {
        const count = dist[elem];
        const korean = ELEMENT_ENGLISH_TO_KOREAN[elem];

        if (count === 0) missing.push(korean);
        else if (count === 1) weak.push(korean);
        
        if (count >= 4) excessive.push(korean);
        else if (count >= 3) strong.push(korean);

        if (count > maxCount) {
            maxCount = count;
            strongestElement = korean;
        }
        if (count < minCount) {
            minCount = count;
            weakestElement = korean;
        }
    }

    // 균형 점수 계산 (표준편차 기반)
    // 완벽한 균형 = 각 오행 2.4개씩
    const ideal = total / 5;
    let variance = 0;
    for (const elem of elements) {
        variance += Math.pow(dist[elem] - ideal, 2);
    }
    const stdDev = Math.sqrt(variance / 5);
    // 표준편차가 0이면 100점, 클수록 점수 하락
    const balanceScore = Math.max(0, Math.round(100 - stdDev * 25));

    return {
        distribution: dist,
        distributionKorean: {
            목: dist.wood,
            화: dist.fire,
            토: dist.earth,
            금: dist.metal,
            수: dist.water,
        },
        total,
        missing,
        weak,
        strong,
        excessive,
        balanceScore,
        strongestElement,
        weakestElement,
    };
}

/**
 * 오행 상생상극 관계 반환
 */
export function getElementRelation(element1: string, element2: string): 'generate' | 'control' | 'same' | 'none' {
    const e1 = ELEMENT_KOREAN_TO_ENGLISH[element1] || element1;
    const e2 = ELEMENT_KOREAN_TO_ENGLISH[element2] || element2;

    // 상생 (목→화→토→금→수→목)
    const generates: Record<string, string> = {
        'wood': 'fire',
        'fire': 'earth',
        'earth': 'metal',
        'metal': 'water',
        'water': 'wood',
    };

    // 상극 (목→토, 토→수, 수→화, 화→금, 금→목)
    const controls: Record<string, string> = {
        'wood': 'earth',
        'earth': 'water',
        'water': 'fire',
        'fire': 'metal',
        'metal': 'wood',
    };

    if (e1 === e2) return 'same';
    if (generates[e1] === e2) return 'generate';
    if (controls[e1] === e2) return 'control';
    return 'none';
}

/**
 * 간단한 분포 문자열 (DB 저장용)
 */
export function getElementSummary(analysis: ElementAnalysis): string {
    const { distributionKorean, missing, excessive } = analysis;
    let summary = `목${distributionKorean.목}화${distributionKorean.화}토${distributionKorean.토}금${distributionKorean.금}수${distributionKorean.수}`;
    
    if (missing.length > 0) {
        summary += ` (부족: ${missing.join(',')})`;
    }
    if (excessive.length > 0) {
        summary += ` (과다: ${excessive.join(',')})`;
    }
    
    return summary;
}
