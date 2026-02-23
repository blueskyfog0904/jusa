/**
 * 기타 잡살 (Minor Shinsal) 모듈
 * 
 * 디테일을 높이는 부가적인 신살들
 * - 홍염살, 고란살, 효신살, 낙정관살, 탕화살, 평두살, 격각살
 */

import { SajuResult } from './manse';

// ============================================
// 타입 정의
// ============================================

export interface MinorShinsalResult {
    name: string;
    type: 'positive' | 'negative' | 'neutral';
    positions: string[];
    description: string;
}

// ============================================
// 홍염살 (紅艷殺) - 도화살과 유사, 은근한 매력
// ============================================

const HONGYEOM_TABLE: Record<string, string> = {
    '갑': '오', '을': '오',
    '병': '인', '정': '미',
    '무': '진', '기': '진',
    '경': '술', '신': '유',
    '임': '자', '계': '신',
};

export function findHongyeom(dayStem: string, allBranches: string[]): MinorShinsalResult | null {
    const target = HONGYEOM_TABLE[dayStem];
    if (!target) return null;
    
    const positions: string[] = [];
    const posNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((b, i) => {
        if (b === target) positions.push(posNames[i]);
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '홍염살',
        type: 'neutral',
        positions,
        description: `${positions.join(',')}에 홍염살. 은근한 매력, 이성 인기, 예술성.`,
    };
}

// ============================================
// 고란살 (孤鸞殺) - 외로움, 배우자운 약함
// ============================================

const GORAN_PILLARS = ['을사', '정사', '신해', '무신', '갑인', '임인', '병오', '무오'];

export function findGoran(saju: SajuResult): MinorShinsalResult | null {
    const dayGanji = saju.day.gan + saju.day.ji;
    
    if (!GORAN_PILLARS.includes(dayGanji)) return null;
    
    return {
        name: '고란살',
        type: 'negative',
        positions: ['일'],
        description: '일주 고란살. 외로움, 배우자운 약함, 결혼 지연 가능.',
    };
}

// ============================================
// 효신살 (梟神殺) - 편인이 기신일 때
// ============================================

export function findHyoshin(saju: SajuResult): MinorShinsalResult | null {
    // 편인(효신)이 강하게 있으면서 식신/상관을 극하는 경우
    const tenGods = [saju.year.tenGod, saju.month.tenGod, saju.hour.tenGod];
    const hasEdge = tenGods.filter(t => t === '편인').length >= 2;
    const hasFood = tenGods.some(t => t === '식신' || t === '상관');
    
    if (!hasEdge || !hasFood) return null;
    
    return {
        name: '효신살',
        type: 'negative',
        positions: ['전체'],
        description: '효신살 기운. 편인이 식상을 극함. 어머니와의 갈등, 창의성 억압 주의.',
    };
}

// ============================================
// 낙정관살 (落井關殺) - 물 조심
// ============================================

const NAKJEONG_PILLARS = ['갑자', '을축', '갑인', '기사', '갑오', '을해'];

export function findNakjeong(saju: SajuResult): MinorShinsalResult | null {
    const dayGanji = saju.day.gan + saju.day.ji;
    
    if (!NAKJEONG_PILLARS.includes(dayGanji)) return null;
    
    return {
        name: '낙정관살',
        type: 'negative',
        positions: ['일'],
        description: '일주 낙정관살. 물가 주의, 익사 관련 사고 조심.',
    };
}

// ============================================
// 탕화살 (湯火殺) - 불/화상 조심
// ============================================

const TANGHWA_TABLE: Record<string, string[]> = {
    '자': ['사', '오'],
    '축': ['사', '오'],
    '인': ['해', '자'],
    '묘': ['해', '자'],
    '진': ['해', '자'],
    '사': ['인', '묘'],
    '오': ['인', '묘'],
    '미': ['인', '묘'],
    '신': ['사', '오'],
    '유': ['사', '오'],
    '술': ['사', '오'],
    '해': ['사', '오'],
};

export function findTanghwa(saju: SajuResult): MinorShinsalResult | null {
    const dayBranch = saju.day.ji;
    const targets = TANGHWA_TABLE[dayBranch];
    if (!targets) return null;
    
    const allBranches = [saju.year.ji, saju.month.ji, saju.hour.ji];
    const positions: string[] = [];
    const posNames = ['년', '월', '시'];
    
    allBranches.forEach((b, i) => {
        if (targets.includes(b)) positions.push(posNames[i]);
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '탕화살',
        type: 'negative',
        positions,
        description: `${positions.join(',')}에 탕화살. 불/화상 주의, 감정 기복.`,
    };
}

// ============================================
// 평두살 (平頭殺) - 글자 머리가 평평함
// ============================================

const PYEONGDU_CHARS = ['갑', '병', '무', '임', '신', '인', '자'];

export function findPyeongdu(saju: SajuResult): MinorShinsalResult | null {
    const allChars = [
        saju.year.gan, saju.month.gan, saju.day.gan, saju.hour.gan
    ];
    
    const count = allChars.filter(c => PYEONGDU_CHARS.includes(c)).length;
    
    if (count < 3) return null;
    
    return {
        name: '평두살',
        type: 'neutral',
        positions: ['천간'],
        description: `평두살 (${count}개). 종교성, 활인업, 봉사정신 강함.`,
    };
}

// ============================================
// 격각살 (隔角殺) - 떨어져 지냄
// ============================================

export function findGyeokgak(saju: SajuResult): MinorShinsalResult | null {
    // 년-월, 월-일, 일-시 천간이 상극이면
    const stems = [saju.year.gan, saju.month.gan, saju.day.gan, saju.hour.gan];
    
    // 상극 관계 (간단히)
    const clashPairs: Record<string, string[]> = {
        '갑': ['경', '신'], '을': ['경', '신'],
        '병': ['임', '계'], '정': ['임', '계'],
        '무': ['갑', '을'], '기': ['갑', '을'],
        '경': ['병', '정'], '신': ['병', '정'],
        '임': ['무', '기'], '계': ['무', '기'],
    };
    
    let clashCount = 0;
    for (let i = 0; i < stems.length - 1; i++) {
        if (clashPairs[stems[i]]?.includes(stems[i + 1])) {
            clashCount++;
        }
    }
    
    if (clashCount < 2) return null;
    
    return {
        name: '격각살',
        type: 'negative',
        positions: ['천간'],
        description: `격각살. 가족과 떨어져 지냄, 이별 경향, 독립심 강함.`,
    };
}

// ============================================
// 전체 분석
// ============================================

export function analyzeAllMinorShinsal(saju: SajuResult): MinorShinsalResult[] {
    const allBranches = [saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji];
    const results: MinorShinsalResult[] = [];
    
    const hongyeom = findHongyeom(saju.day.gan, allBranches);
    if (hongyeom) results.push(hongyeom);
    
    const goran = findGoran(saju);
    if (goran) results.push(goran);
    
    const hyoshin = findHyoshin(saju);
    if (hyoshin) results.push(hyoshin);
    
    const nakjeong = findNakjeong(saju);
    if (nakjeong) results.push(nakjeong);
    
    const tanghwa = findTanghwa(saju);
    if (tanghwa) results.push(tanghwa);
    
    const pyeongdu = findPyeongdu(saju);
    if (pyeongdu) results.push(pyeongdu);
    
    const gyeokgak = findGyeokgak(saju);
    if (gyeokgak) results.push(gyeokgak);
    
    return results;
}
