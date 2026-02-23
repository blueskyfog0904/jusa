/**
 * energyDepth.ts - 통근(通根) 및 투출(透出) 분석
 * 
 * 통근: 천간이 지지의 지장간에 뿌리를 내렸는지 분석
 * 투출: 지장간의 기운이 천간으로 드러났는지 분석
 * 
 * 이 분석은 천간의 실제 힘과 사회적 발현력을 수치화합니다.
 */

import { JIJANGGAN_TABLE } from './jijanggan';
import { STEM_INFO } from './manse';

// ============================================
// 타입 정의
// ============================================

export interface RootingDetail {
    position: string;           // 뿌리 내린 지지 위치 (year/month/day/hour)
    branch: string;             // 지지
    jijanggan: string;          // 통근한 지장간
    jijangganType: 'bongi' | 'junggi' | 'yeogi';  // 본기/중기/여기
    strength: number;           // 강도 점수 (본기:40, 중기:25, 여기:15)
}

export interface RootingResult {
    stem: string;               // 천간
    position: string;           // 천간 위치 (year/month/day/hour)
    element: string;            // 천간 오행
    roots: RootingDetail[];     // 통근 상세
    totalPower: number;         // 총 통근력 (0-100+)
    isRooted: boolean;          // 통근 여부
}

export interface TuchulResult {
    jijanggan: string;          // 지장간 천간
    jijangganType: 'bongi' | 'junggi' | 'yeogi';
    branchPosition: string;     // 지지 위치
    branch: string;             // 지지
    revealedAt: string;         // 드러난 천간 위치
    element: string;            // 오행
    strength: number;           // 발현 강도 (본기:40, 중기:25, 여기:15)
}

export interface EnergyDepthAnalysis {
    rooting: RootingResult[];   // 통근 분석 결과
    tuchul: TuchulResult[];     // 투출 분석 결과
    summary: {
        strongRoots: string[];  // 강하게 통근한 천간
        weakRoots: string[];    // 약하게 통근한 천간
        unrooted: string[];     // 통근 못한 천간 (부평초)
        revealed: string[];     // 투출된 지장간
    };
}

// ============================================
// 상수
// ============================================

const STRENGTH_SCORES = {
    bongi: 40,   // 본기: 가장 강함
    junggi: 25,  // 중기: 중간
    yeogi: 15    // 여기: 약함
};

const POSITIONS = ['year', 'month', 'day', 'hour'];

// ============================================
// 통근 분석
// ============================================

interface SajuPillarsInput {
    year: { gan: string; ji: string };
    month: { gan: string; ji: string };
    day: { gan: string; ji: string };
    hour?: { gan: string; ji: string };
}

/**
 * 천간이 지지에 통근했는지 분석
 * 
 * 통근 조건: 천간과 동일한 글자가 지지의 지장간에 있으면 통근
 */
export function analyzeRooting(saju: SajuPillarsInput): RootingResult[] {
    const results: RootingResult[] = [];
    
    // 모든 지지 및 지장간 수집
    const pillars = [
        { pos: 'year', gan: saju.year.gan, ji: saju.year.ji },
        { pos: 'month', gan: saju.month.gan, ji: saju.month.ji },
        { pos: 'day', gan: saju.day.gan, ji: saju.day.ji }
    ];
    if (saju.hour) {
        pillars.push({ pos: 'hour', gan: saju.hour.gan, ji: saju.hour.ji });
    }
    
    // 각 천간에 대해 통근 분석
    pillars.forEach(({ pos, gan, ji }) => {
        const roots: RootingDetail[] = [];
        
        // 모든 지지에서 통근 검색
        pillars.forEach(({ pos: branchPos, ji: branch }) => {
            const jijanggan = JIJANGGAN_TABLE[branch];
            if (!jijanggan) return;
            
            // 본기 체크
            if (jijanggan.bongi === gan) {
                roots.push({
                    position: branchPos,
                    branch,
                    jijanggan: jijanggan.bongi,
                    jijangganType: 'bongi',
                    strength: STRENGTH_SCORES.bongi
                });
            }
            
            // 중기 체크
            if (jijanggan.junggi && jijanggan.junggi === gan) {
                roots.push({
                    position: branchPos,
                    branch,
                    jijanggan: jijanggan.junggi,
                    jijangganType: 'junggi',
                    strength: STRENGTH_SCORES.junggi
                });
            }
            
            // 여기 체크
            if (jijanggan.yeogi && jijanggan.yeogi === gan) {
                roots.push({
                    position: branchPos,
                    branch,
                    jijanggan: jijanggan.yeogi,
                    jijangganType: 'yeogi',
                    strength: STRENGTH_SCORES.yeogi
                });
            }
        });
        
        const totalPower = roots.reduce((sum, r) => sum + r.strength, 0);
        
        results.push({
            stem: gan,
            position: pos,
            element: STEM_INFO[gan]?.element || '',
            roots,
            totalPower,
            isRooted: roots.length > 0
        });
    });
    
    return results;
}

// ============================================
// 투출 분석
// ============================================

/**
 * 지장간이 천간으로 투출했는지 분석
 * 
 * 투출 조건: 지장간의 글자가 천간에 드러나면 투출
 * 투출된 기운은 사회적으로 발현된다고 해석
 */
export function analyzeTuchul(saju: SajuPillarsInput): TuchulResult[] {
    const results: TuchulResult[] = [];
    
    const pillars = [
        { pos: 'year', gan: saju.year.gan, ji: saju.year.ji },
        { pos: 'month', gan: saju.month.gan, ji: saju.month.ji },
        { pos: 'day', gan: saju.day.gan, ji: saju.day.ji }
    ];
    if (saju.hour) {
        pillars.push({ pos: 'hour', gan: saju.hour.gan, ji: saju.hour.ji });
    }
    
    // 모든 천간 수집
    const allStems = pillars.map(p => ({ pos: p.pos, gan: p.gan }));
    
    // 각 지지의 지장간에 대해 투출 검색
    pillars.forEach(({ pos: branchPos, ji: branch }) => {
        const jijanggan = JIJANGGAN_TABLE[branch];
        if (!jijanggan) return;
        
        // 본기 투출 체크
        allStems.forEach(({ pos: stemPos, gan }) => {
            if (jijanggan.bongi === gan) {
                results.push({
                    jijanggan: jijanggan.bongi,
                    jijangganType: 'bongi',
                    branchPosition: branchPos,
                    branch,
                    revealedAt: stemPos,
                    element: STEM_INFO[gan]?.element || '',
                    strength: STRENGTH_SCORES.bongi
                });
            }
        });
        
        // 중기 투출 체크
        if (jijanggan.junggi) {
            allStems.forEach(({ pos: stemPos, gan }) => {
                if (jijanggan.junggi === gan) {
                    results.push({
                        jijanggan: jijanggan.junggi!,
                        jijangganType: 'junggi',
                        branchPosition: branchPos,
                        branch,
                        revealedAt: stemPos,
                        element: STEM_INFO[gan]?.element || '',
                        strength: STRENGTH_SCORES.junggi
                    });
                }
            });
        }
        
        // 여기 투출 체크
        if (jijanggan.yeogi) {
            allStems.forEach(({ pos: stemPos, gan }) => {
                if (jijanggan.yeogi === gan) {
                    results.push({
                        jijanggan: jijanggan.yeogi!,
                        jijangganType: 'yeogi',
                        branchPosition: branchPos,
                        branch,
                        revealedAt: stemPos,
                        element: STEM_INFO[gan]?.element || '',
                        strength: STRENGTH_SCORES.yeogi
                    });
                }
            });
        }
    });
    
    return results;
}

// ============================================
// 통합 분석 함수
// ============================================

/**
 * 에너지 밀도 종합 분석
 */
export function analyzeEnergyDepth(saju: SajuPillarsInput): EnergyDepthAnalysis {
    const rooting = analyzeRooting(saju);
    const tuchul = analyzeTuchul(saju);
    
    // 요약 생성
    const strongRoots: string[] = [];
    const weakRoots: string[] = [];
    const unrooted: string[] = [];
    
    rooting.forEach(r => {
        if (!r.isRooted) {
            unrooted.push(`${r.stem}(${r.position})`);
        } else if (r.totalPower >= 40) {
            strongRoots.push(`${r.stem}(${r.position})`);
        } else {
            weakRoots.push(`${r.stem}(${r.position})`);
        }
    });
    
    const revealed = [...new Set(tuchul.map(t => t.jijanggan))];
    
    return {
        rooting,
        tuchul,
        summary: {
            strongRoots,
            weakRoots,
            unrooted,
            revealed
        }
    };
}
