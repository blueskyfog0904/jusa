/**
 * relations.ts - 합충형파해(合沖刑破害) 및 천간합 분석
 * 
 * 지지 관계: 육합, 삼합(+반합), 방합, 육충, 삼형, 자형, 파, 해
 * 천간 관계: 천간합
 */

import { HEAVENLY_STEMS, EARTHLY_BRANCHES } from './manse';

// ============================================
// 타입 정의
// ============================================

export interface RelationResult {
    type: string;           // 관계 유형 (육합, 삼합, 반합, 육충 등)
    branches: string[];     // 관련 지지들
    positions: string[];    // 위치 (년/월/일/시)
    element?: string;       // 결과 오행 (합의 경우)
    description: string;    // 설명
}

export interface StemRelation {
    type: string;           // 천간합
    stems: string[];        // 관련 천간들
    positions: string[];    // 위치
    element: string;        // 결과 오행
}

export interface RelationsAnalysis {
    // 지지 합
    yukHap: RelationResult[];       // 육합
    samHap: RelationResult[];       // 삼합 (완전)
    banHap: RelationResult[];       // 반합
    bangHap: RelationResult[];      // 방합
    
    // 지지 충/형/파/해
    yukChung: RelationResult[];     // 육충
    samHyung: RelationResult[];     // 삼형
    jaHyung: RelationResult[];      // 자형
    pa: RelationResult[];           // 파
    hae: RelationResult[];          // 해
    
    // 천간
    stemCombine: StemRelation[];    // 천간합
    
    // 요약
    summary: {
        hasHap: boolean;            // 합 있음
        hasChung: boolean;          // 충 있음
        hasHyung: boolean;          // 형 있음
        dominantRelation: string;   // 가장 강한 관계
    };
}

// ============================================
// 지지 육합 (六合) 테이블
// ============================================

const YUK_HAP_TABLE: Record<string, { pair: string; element: string }> = {
    '자': { pair: '축', element: '토' },
    '축': { pair: '자', element: '토' },
    '인': { pair: '해', element: '목' },
    '해': { pair: '인', element: '목' },
    '묘': { pair: '술', element: '화' },
    '술': { pair: '묘', element: '화' },
    '진': { pair: '유', element: '금' },
    '유': { pair: '진', element: '금' },
    '사': { pair: '신', element: '수' },
    '신': { pair: '사', element: '수' },
    '오': { pair: '미', element: '화' },
    '미': { pair: '오', element: '화' },
};

// ============================================
// 지지 삼합 (三合) 테이블
// ============================================

const SAM_HAP_TABLE: { branches: string[]; element: string; wangji: string }[] = [
    { branches: ['신', '자', '진'], element: '수', wangji: '자' },
    { branches: ['인', '오', '술'], element: '화', wangji: '오' },
    { branches: ['해', '묘', '미'], element: '목', wangji: '묘' },
    { branches: ['사', '유', '축'], element: '금', wangji: '유' },
];

// ============================================
// 지지 방합 (方合) 테이블
// ============================================

const BANG_HAP_TABLE: { branches: string[]; element: string; direction: string }[] = [
    { branches: ['인', '묘', '진'], element: '목', direction: '동방' },
    { branches: ['사', '오', '미'], element: '화', direction: '남방' },
    { branches: ['신', '유', '술'], element: '금', direction: '서방' },
    { branches: ['해', '자', '축'], element: '수', direction: '북방' },
];

// ============================================
// 지지 육충 (六沖) 테이블
// ============================================

const YUK_CHUNG_TABLE: Record<string, string> = {
    '자': '오', '오': '자',
    '축': '미', '미': '축',
    '인': '신', '신': '인',
    '묘': '유', '유': '묘',
    '진': '술', '술': '진',
    '사': '해', '해': '사',
};

// ============================================
// 지지 삼형 (三刑) 테이블
// ============================================

const SAM_HYUNG_TABLE: string[][] = [
    ['인', '사', '신'],  // 인사신 삼형
    ['축', '술', '미'],  // 축술미 삼형
];

// ============================================
// 지지 자형 (自刑) 테이블
// ============================================

const JA_HYUNG_BRANCHES = ['진', '오', '유', '해'];

// ============================================
// 지지 파 (破) 테이블
// ============================================

const PA_TABLE: Record<string, string> = {
    '자': '유', '유': '자',
    '축': '진', '진': '축',
    '인': '해', '해': '인',
    '묘': '오', '오': '묘',
    '사': '신', '신': '사',
    '술': '미', '미': '술',
};

// ============================================
// 지지 해 (害) 테이블
// ============================================

const HAE_TABLE: Record<string, string> = {
    '자': '미', '미': '자',
    '축': '오', '오': '축',
    '인': '사', '사': '인',
    '묘': '진', '진': '묘',
    '신': '해', '해': '신',
    '유': '술', '술': '유',
};

// ============================================
// 천간합 테이블
// ============================================

const STEM_COMBINE_TABLE: Record<string, { pair: string; element: string }> = {
    '갑': { pair: '기', element: '토' },
    '기': { pair: '갑', element: '토' },
    '을': { pair: '경', element: '금' },
    '경': { pair: '을', element: '금' },
    '병': { pair: '신', element: '수' },
    '신': { pair: '병', element: '수' },
    '정': { pair: '임', element: '목' },
    '임': { pair: '정', element: '목' },
    '무': { pair: '계', element: '화' },
    '계': { pair: '무', element: '화' },
};

// ============================================
// 분석 함수들
// ============================================

/**
 * 육합 검출
 */
function findYukHap(branches: string[], positions: string[]): RelationResult[] {
    const results: RelationResult[] = [];
    const checked = new Set<string>();

    for (let i = 0; i < branches.length; i++) {
        const b1 = branches[i];
        const hapInfo = YUK_HAP_TABLE[b1];
        if (!hapInfo) continue;

        for (let j = i + 1; j < branches.length; j++) {
            const b2 = branches[j];
            if (b2 === hapInfo.pair) {
                const key = [b1, b2].sort().join('');
                if (!checked.has(key)) {
                    checked.add(key);
                    results.push({
                        type: '육합',
                        branches: [b1, b2],
                        positions: [positions[i], positions[j]],
                        element: hapInfo.element,
                        description: `${b1}${b2}합${hapInfo.element}`,
                    });
                }
            }
        }
    }

    return results;
}

/**
 * 삼합 및 반합 검출
 */
function findSamHap(branches: string[], positions: string[]): { samHap: RelationResult[]; banHap: RelationResult[] } {
    const samHapResults: RelationResult[] = [];
    const banHapResults: RelationResult[] = [];

    for (const hap of SAM_HAP_TABLE) {
        const found: { branch: string; pos: string }[] = [];
        
        for (let i = 0; i < branches.length; i++) {
            if (hap.branches.includes(branches[i])) {
                found.push({ branch: branches[i], pos: positions[i] });
            }
        }

        if (found.length === 3) {
            // 완전한 삼합
            samHapResults.push({
                type: '삼합',
                branches: found.map(f => f.branch),
                positions: found.map(f => f.pos),
                element: hap.element,
                description: `${hap.branches.join('')} ${hap.element}국`,
            });
        } else if (found.length === 2) {
            // 반합 검사: 왕지 포함 여부
            const hasWangji = found.some(f => f.branch === hap.wangji);
            if (hasWangji) {
                banHapResults.push({
                    type: '반합',
                    branches: found.map(f => f.branch),
                    positions: found.map(f => f.pos),
                    element: hap.element,
                    description: `${found.map(f => f.branch).join('')} 반합(${hap.element})`,
                });
            }
        }
    }

    return { samHap: samHapResults, banHap: banHapResults };
}

/**
 * 방합 검출
 */
function findBangHap(branches: string[], positions: string[]): RelationResult[] {
    const results: RelationResult[] = [];

    for (const hap of BANG_HAP_TABLE) {
        const found: { branch: string; pos: string }[] = [];
        
        for (let i = 0; i < branches.length; i++) {
            if (hap.branches.includes(branches[i])) {
                found.push({ branch: branches[i], pos: positions[i] });
            }
        }

        if (found.length === 3) {
            results.push({
                type: '방합',
                branches: found.map(f => f.branch),
                positions: found.map(f => f.pos),
                element: hap.element,
                description: `${hap.direction} ${hap.element}`,
            });
        }
    }

    return results;
}

/**
 * 육충 검출
 */
function findYukChung(branches: string[], positions: string[]): RelationResult[] {
    const results: RelationResult[] = [];
    const checked = new Set<string>();

    for (let i = 0; i < branches.length; i++) {
        const b1 = branches[i];
        const chungPair = YUK_CHUNG_TABLE[b1];
        if (!chungPair) continue;

        for (let j = i + 1; j < branches.length; j++) {
            const b2 = branches[j];
            if (b2 === chungPair) {
                const key = [b1, b2].sort().join('');
                if (!checked.has(key)) {
                    checked.add(key);
                    results.push({
                        type: '육충',
                        branches: [b1, b2],
                        positions: [positions[i], positions[j]],
                        description: `${b1}${b2}충`,
                    });
                }
            }
        }
    }

    return results;
}

/**
 * 삼형 검출
 */
function findSamHyung(branches: string[], positions: string[]): RelationResult[] {
    const results: RelationResult[] = [];

    for (const hyung of SAM_HYUNG_TABLE) {
        const found: { branch: string; pos: string }[] = [];
        
        for (let i = 0; i < branches.length; i++) {
            if (hyung.includes(branches[i])) {
                found.push({ branch: branches[i], pos: positions[i] });
            }
        }

        // 2개 이상이면 형 성립
        if (found.length >= 2) {
            results.push({
                type: found.length === 3 ? '삼형' : '이형',
                branches: found.map(f => f.branch),
                positions: found.map(f => f.pos),
                description: `${found.map(f => f.branch).join('')}형`,
            });
        }
    }

    return results;
}

/**
 * 자형 검출
 */
function findJaHyung(branches: string[], positions: string[]): RelationResult[] {
    const results: RelationResult[] = [];
    const branchCount: Record<string, { count: number; positions: string[] }> = {};

    for (let i = 0; i < branches.length; i++) {
        const b = branches[i];
        if (JA_HYUNG_BRANCHES.includes(b)) {
            if (!branchCount[b]) {
                branchCount[b] = { count: 0, positions: [] };
            }
            branchCount[b].count++;
            branchCount[b].positions.push(positions[i]);
        }
    }

    for (const [branch, info] of Object.entries(branchCount)) {
        if (info.count >= 2) {
            results.push({
                type: '자형',
                branches: [branch, branch],
                positions: info.positions,
                description: `${branch}${branch}자형`,
            });
        }
    }

    return results;
}

/**
 * 파 검출
 */
function findPa(branches: string[], positions: string[]): RelationResult[] {
    const results: RelationResult[] = [];
    const checked = new Set<string>();

    for (let i = 0; i < branches.length; i++) {
        const b1 = branches[i];
        const paPair = PA_TABLE[b1];
        if (!paPair) continue;

        for (let j = i + 1; j < branches.length; j++) {
            const b2 = branches[j];
            if (b2 === paPair) {
                const key = [b1, b2].sort().join('');
                if (!checked.has(key)) {
                    checked.add(key);
                    results.push({
                        type: '파',
                        branches: [b1, b2],
                        positions: [positions[i], positions[j]],
                        description: `${b1}${b2}파`,
                    });
                }
            }
        }
    }

    return results;
}

/**
 * 해 검출
 */
function findHae(branches: string[], positions: string[]): RelationResult[] {
    const results: RelationResult[] = [];
    const checked = new Set<string>();

    for (let i = 0; i < branches.length; i++) {
        const b1 = branches[i];
        const haePair = HAE_TABLE[b1];
        if (!haePair) continue;

        for (let j = i + 1; j < branches.length; j++) {
            const b2 = branches[j];
            if (b2 === haePair) {
                const key = [b1, b2].sort().join('');
                if (!checked.has(key)) {
                    checked.add(key);
                    results.push({
                        type: '해',
                        branches: [b1, b2],
                        positions: [positions[i], positions[j]],
                        description: `${b1}${b2}해`,
                    });
                }
            }
        }
    }

    return results;
}

/**
 * 천간합 검출
 */
function findStemCombine(stems: string[], positions: string[]): StemRelation[] {
    const results: StemRelation[] = [];
    const checked = new Set<string>();

    for (let i = 0; i < stems.length; i++) {
        const s1 = stems[i];
        const combineInfo = STEM_COMBINE_TABLE[s1];
        if (!combineInfo) continue;

        for (let j = i + 1; j < stems.length; j++) {
            const s2 = stems[j];
            if (s2 === combineInfo.pair) {
                const key = [s1, s2].sort().join('');
                if (!checked.has(key)) {
                    checked.add(key);
                    results.push({
                        type: '천간합',
                        stems: [s1, s2],
                        positions: [positions[i], positions[j]],
                        element: combineInfo.element,
                    });
                }
            }
        }
    }

    return results;
}

// ============================================
// 메인 분석 함수
// ============================================

export interface SajuPillars {
    year: { gan: string; ji: string };
    month: { gan: string; ji: string };
    day: { gan: string; ji: string };
    hour?: { gan: string; ji: string };  // 시간 미상 시 optional
}

/**
 * 사주 전체 합충형파해 분석
 */
export function analyzeRelations(saju: SajuPillars): RelationsAnalysis {
    // 시간 미상 시 시주 제외
    const branches = saju.hour 
        ? [saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji]
        : [saju.year.ji, saju.month.ji, saju.day.ji];
    const stems = saju.hour
        ? [saju.year.gan, saju.month.gan, saju.day.gan, saju.hour.gan]
        : [saju.year.gan, saju.month.gan, saju.day.gan];
    const positions = saju.hour ? ['년', '월', '일', '시'] : ['년', '월', '일'];

    // 지지 관계 분석
    const yukHap = findYukHap(branches, positions);
    const { samHap, banHap } = findSamHap(branches, positions);
    const bangHap = findBangHap(branches, positions);
    const yukChung = findYukChung(branches, positions);
    const samHyung = findSamHyung(branches, positions);
    const jaHyung = findJaHyung(branches, positions);
    const pa = findPa(branches, positions);
    const hae = findHae(branches, positions);

    // 천간 관계 분석
    const stemCombine = findStemCombine(stems, positions);

    // 요약 생성
    const hasHap = yukHap.length > 0 || samHap.length > 0 || banHap.length > 0 || bangHap.length > 0;
    const hasChung = yukChung.length > 0;
    const hasHyung = samHyung.length > 0 || jaHyung.length > 0;

    let dominantRelation = '없음';
    if (samHap.length > 0) dominantRelation = '삼합';
    else if (yukChung.length > 0) dominantRelation = '육충';
    else if (samHyung.length > 0) dominantRelation = '삼형';
    else if (yukHap.length > 0) dominantRelation = '육합';
    else if (banHap.length > 0) dominantRelation = '반합';

    return {
        yukHap,
        samHap,
        banHap,
        bangHap,
        yukChung,
        samHyung,
        jaHyung,
        pa,
        hae,
        stemCombine,
        summary: {
            hasHap,
            hasChung,
            hasHyung,
            dominantRelation,
        },
    };
}

/**
 * 간단한 관계 요약 (DB 저장용)
 */
export function getRelationsSummary(analysis: RelationsAnalysis): string[] {
    const summary: string[] = [];

    for (const r of analysis.yukHap) summary.push(r.description);
    for (const r of analysis.samHap) summary.push(r.description);
    for (const r of analysis.banHap) summary.push(r.description);
    for (const r of analysis.bangHap) summary.push(r.description);
    for (const r of analysis.yukChung) summary.push(r.description);
    for (const r of analysis.samHyung) summary.push(r.description);
    for (const r of analysis.jaHyung) summary.push(r.description);
    for (const r of analysis.pa) summary.push(r.description);
    for (const r of analysis.hae) summary.push(r.description);
    for (const s of analysis.stemCombine) summary.push(`${s.stems.join('')}합${s.element}`);

    return summary;
}
