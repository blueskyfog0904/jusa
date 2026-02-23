/**
 * 신살 통합 엔진 (Shinsal Engine)
 * 
 * 모든 신살 분석을 통합하여 한 번에 분석
 * - 12신살 (체계적)
 * - 3대 흉살 & 특수살
 * - 귀인 (길신)
 * - 기타 잡살
 */

import { SajuResult } from './manse';
import { analyzeAllNobles, NobleResult } from './nobles';
import { analyzeAllTwelveShinsal, TwelveShinsalResult } from './twelveShinsal';
import { analyzeAllMajorShinsal, MajorShinsalResult } from './majorShinsal';
import { analyzeAllMinorShinsal, MinorShinsalResult } from './minorShinsal';
import { analyzeGongmangFull, GongmangResult } from './gongmang';
import { getWollyeong } from './jijanggan';

// ============================================
// 통합 결과 타입
// ============================================

export interface FullShinsalAnalysis {
    // 공망
    gongmang: GongmangResult;
    
    // 월령
    wollyeong: string;
    
    // 귀인 (길신)
    nobles: NobleResult[];
    
    // 12신살
    twelveShinsal: TwelveShinsalResult[];
    
    // 주요 흉살/특수살
    majorShinsal: MajorShinsalResult[];
    
    // 기타 잡살
    minorShinsal: MinorShinsalResult[];
    
    // 요약
    summary: {
        positiveCount: number;
        negativeCount: number;
        neutralCount: number;
        highlights: string[];  // 주요 신살 목록
    };
}

// ============================================
// 통합 분석 함수
// ============================================

export function analyzeFullShinsal(saju: SajuResult): FullShinsalAnalysis {
    const allBranches: [string, string, string, string] = [
        saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji
    ];
    
    // 각 분석 실행
    const gongmang = analyzeGongmangFull(saju.year, saju.day, allBranches);
    const wollyeong = getWollyeong(saju.month.ji);
    const nobles = analyzeAllNobles(saju);
    const twelveShinsal = analyzeAllTwelveShinsal(saju);
    const majorShinsal = analyzeAllMajorShinsal(saju);
    const minorShinsal = analyzeAllMinorShinsal(saju);
    
    // 통계 계산
    const allResults = [
        ...nobles.map(n => ({ type: 'positive' as const })),
        ...twelveShinsal.map(t => ({ type: t.type })),
        ...majorShinsal.map(m => ({ type: m.type })),
        ...minorShinsal.map(m => ({ type: m.type })),
    ];
    
    const positiveCount = allResults.filter(r => r.type === 'positive').length;
    const negativeCount = allResults.filter(r => r.type === 'negative').length;
    const neutralCount = allResults.filter(r => r.type === 'neutral').length;
    
    // 주요 하이라이트
    const highlights: string[] = [];
    
    // 천을귀인 확인
    const cheonul = nobles.find(n => n.name === '천을귀인' && n.positions.length > 0);
    if (cheonul) highlights.push(`천을귀인(${cheonul.positions.join(',')})`);
    
    // 주요 12신살
    const importantTwelve = twelveShinsal.filter(t => 
        ['역마살', '년살', '화개살', '장성살', '반안살'].includes(t.name)
    );
    importantTwelve.forEach(t => highlights.push(`${t.name}(${t.positions.join(',')})`));
    
    // 3대 흉살
    majorShinsal.filter(m => m.impact === 'high').forEach(m => {
        highlights.push(`${m.name}(${m.positions.join(',')})`);
    });
    
    return {
        gongmang,
        wollyeong,
        nobles,
        twelveShinsal,
        majorShinsal,
        minorShinsal,
        summary: {
            positiveCount,
            negativeCount,
            neutralCount,
            highlights,
        },
    };
}

// ============================================
// 프롬프트용 텍스트 생성
// ============================================

export function getShinsalPromptText(analysis: FullShinsalAnalysis): string {
    const lines: string[] = [];
    
    // 공망
    lines.push(`[공망]`);
    lines.push(`- 일주 기준: ${analysis.gongmang.dayBased.branches.join(',')}${
        analysis.gongmang.dayBased.affectedPositions.length > 0 
            ? ` (${analysis.gongmang.dayBased.affectedPositions.join(',')}에 해당)` 
            : ''
    }`);
    lines.push(`- 년주 기준: ${analysis.gongmang.yearBased.branches.join(',')}${
        analysis.gongmang.yearBased.affectedPositions.length > 0 
            ? ` (${analysis.gongmang.yearBased.affectedPositions.join(',')}에 해당)` 
            : ''
    }`);
    
    // 월령
    lines.push(`\n[월령] ${analysis.wollyeong}`);
    
    // 귀인
    if (analysis.nobles.length > 0) {
        lines.push(`\n[귀인 (길신)]`);
        analysis.nobles.forEach(n => {
            if (n.positions.length > 0) {
                lines.push(`- ${n.name}: ${n.positions.join(',')}에 있음`);
            } else {
                lines.push(`- ${n.name}: ${n.branches.join(',')} (사주에 없음, 운에서 만남)`);
            }
        });
    }
    
    // 12신살
    if (analysis.twelveShinsal.length > 0) {
        lines.push(`\n[12신살]`);
        analysis.twelveShinsal.forEach(t => {
            lines.push(`- ${t.name}(${t.positions.join(',')}): ${TWELVE_SHINSAL_BRIEF[t.name] || t.description}`);
        });
    }
    
    // 주요 흉살
    if (analysis.majorShinsal.length > 0) {
        lines.push(`\n[주요 특수살]`);
        analysis.majorShinsal.forEach(m => {
            lines.push(`- ${m.name}(${m.positions.join(',')})`);
        });
    }
    
    // 기타 잡살
    if (analysis.minorShinsal.length > 0) {
        lines.push(`\n[기타 신살]`);
        analysis.minorShinsal.forEach(m => {
            lines.push(`- ${m.name}(${m.positions.join(',')})`);
        });
    }
    
    return lines.join('\n');
}

// 12신살 간략 설명
const TWELVE_SHINSAL_BRIEF: Record<string, string> = {
    '겁살': '강제적 손실',
    '재살': '관재구설, 갇힘',
    '천살': '불가항력',
    '지살': '이동, 변동',
    '년살': '도화, 인기',
    '월살': '고초, 답답함',
    '망신살': '실수로 망신',
    '장성살': '리더, 정점',
    '반안살': '합격, 성공',
    '역마살': '이동, 분주',
    '육해살': '질병 주의',
    '화개살': '예술, 종교',
};
