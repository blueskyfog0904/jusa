/**
 * 주요 신살 (Major Shinsal) 모듈
 * 
 * 3대 흉살 & 특수살 (강력한 캐릭터성)
 * - 백호대살, 괴강살, 양인살, 현침살, 귀문관살, 원진살
 */

import { SajuResult, Pillar } from './manse';

// ============================================
// 타입 정의
// ============================================

export interface MajorShinsalResult {
    name: string;
    type: 'positive' | 'negative' | 'neutral';
    positions: string[];
    description: string;
    impact: 'high' | 'medium';  // 영향력
}

// ============================================
// 백호대살 (白虎大殺)
// ============================================

const BAEKHO_PILLARS = [
    '갑진', '을축', '병술', '정미', '무진',
    '기축', '경술', '신미', '임진', '계축'
];

export function findBaekhodaesal(saju: SajuResult): MajorShinsalResult | null {
    const pillars = [
        { name: '년', ganji: saju.year.gan + saju.year.ji },
        { name: '월', ganji: saju.month.gan + saju.month.ji },
        { name: '일', ganji: saju.day.gan + saju.day.ji },
        { name: '시', ganji: saju.hour.gan + saju.hour.ji },
    ];
    
    const positions: string[] = [];
    pillars.forEach(p => {
        if (BAEKHO_PILLARS.includes(p.ganji)) {
            positions.push(p.name);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '백호대살',
        type: 'neutral',
        positions,
        description: `${positions.join(',')}주에 백호대살. 피를 보는 살, 폭발적 에너지. 의료직/군인/프로페셔널 적성.`,
        impact: 'high',
    };
}

// ============================================
// 괴강살 (魁罡殺)
// ============================================

const GOEGANG_PILLARS = ['경진', '경술', '임진', '무술'];

export function findGoegang(dayPillar: Pillar): MajorShinsalResult | null {
    const ganji = dayPillar.gan + dayPillar.ji;
    
    if (!GOEGANG_PILLARS.includes(ganji)) return null;
    
    return {
        name: '괴강살',
        type: 'neutral',
        positions: ['일'],
        description: '일주 괴강살. 우두머리 기질, 카리스마, 극단적 길흉. 리더십 강함.',
        impact: 'high',
    };
}

// ============================================
// 양인살 (羊刃殺)
// ============================================

const YANGIN_TABLE: Record<string, string> = {
    '갑': '묘', '을': '진',
    '병': '오', '정': '미',
    '무': '오', '기': '미',
    '경': '유', '신': '술',
    '임': '자', '계': '축',
};

export function findYangin(dayStem: string, allBranches: string[]): MajorShinsalResult | null {
    const yanginBranch = YANGIN_TABLE[dayStem];
    if (!yanginBranch) return null;
    
    const positions: string[] = [];
    const posNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((b, i) => {
        if (b === yanginBranch) {
            positions.push(posNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '양인살',
        type: 'negative',
        positions,
        description: `${positions.join(',')}에 양인살. 칼을 든 양, 강한 고집, 전문 기술직 유리.`,
        impact: 'high',
    };
}

// ============================================
// 현침살 (懸針殺)
// ============================================

// 세로 획이 길거나 뾰족한 글자
const HYEONCHIM_CHARS = ['갑', '을', '신', '임', '진', '사', '신', '유', '해'];

export function findHyeonchim(saju: SajuResult): MajorShinsalResult | null {
    const allChars = [
        saju.year.gan, saju.year.ji,
        saju.month.gan, saju.month.ji,
        saju.day.gan, saju.day.ji,
        saju.hour.gan, saju.hour.ji,
    ];
    
    const count = allChars.filter(c => HYEONCHIM_CHARS.includes(c)).length;
    
    if (count < 4) return null;  // 4개 이상일 때만
    
    return {
        name: '현침살',
        type: 'neutral',
        positions: ['전체'],
        description: `현침살 기운 강함 (${count}개). 바늘처럼 예리함, 의료/IT/기술직 적성.`,
        impact: 'medium',
    };
}

// ============================================
// 귀문관살 (鬼門關殺)
// ============================================

const GWIMUNGWAN_PAIRS: [string, string][] = [
    ['진', '해'], ['오', '축'], ['사', '술'],
    ['묘', '신'], ['인', '미'], ['자', '유'],
];

export function findGwimungwan(allBranches: string[]): MajorShinsalResult | null {
    const positions: string[] = [];
    const posNames = ['년', '월', '일', '시'];
    
    for (let i = 0; i < allBranches.length; i++) {
        for (let j = i + 1; j < allBranches.length; j++) {
            const pair = [allBranches[i], allBranches[j]];
            for (const [a, b] of GWIMUNGWAN_PAIRS) {
                if ((pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a)) {
                    positions.push(`${posNames[i]}-${posNames[j]}`);
                }
            }
        }
    }
    
    if (positions.length === 0) return null;
    
    return {
        name: '귀문관살',
        type: 'negative',
        positions,
        description: `${positions.join(', ')}에 귀문관살. 천재적 直感 or 예민함, 영감 강함.`,
        impact: 'high',
    };
}

// ============================================
// 원진살 (怨嗔殺)
// ============================================

const WONJIN_PAIRS: Record<string, string> = {
    '자': '미', '미': '자',
    '축': '오', '오': '축',
    '인': '사', '사': '인',
    '묘': '진', '진': '묘',
    '신': '해', '해': '신',
    '유': '술', '술': '유',
};

export function findWonjin(allBranches: string[]): MajorShinsalResult | null {
    const positions: string[] = [];
    const posNames = ['년', '월', '일', '시'];
    
    for (let i = 0; i < allBranches.length; i++) {
        for (let j = i + 1; j < allBranches.length; j++) {
            if (WONJIN_PAIRS[allBranches[i]] === allBranches[j]) {
                positions.push(`${posNames[i]}-${posNames[j]}`);
            }
        }
    }
    
    if (positions.length === 0) return null;
    
    return {
        name: '원진살',
        type: 'negative',
        positions,
        description: `${positions.join(', ')}에 원진살. 이유 없이 미워함, 애증 관계, 멀리하면 길.`,
        impact: 'medium',
    };
}

// ============================================
// 전체 분석
// ============================================

export function analyzeAllMajorShinsal(saju: SajuResult): MajorShinsalResult[] {
    const allBranches = [saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji];
    const results: MajorShinsalResult[] = [];
    
    // 백호대살
    const baekho = findBaekhodaesal(saju);
    if (baekho) results.push(baekho);
    
    // 괴강살
    const goegang = findGoegang(saju.day);
    if (goegang) results.push(goegang);
    
    // 양인살
    const yangin = findYangin(saju.day.gan, allBranches);
    if (yangin) results.push(yangin);
    
    // 현침살
    const hyeonchim = findHyeonchim(saju);
    if (hyeonchim) results.push(hyeonchim);
    
    // 귀문관살
    const gwimungwan = findGwimungwan(allBranches);
    if (gwimungwan) results.push(gwimungwan);
    
    // 원진살
    const wonjin = findWonjin(allBranches);
    if (wonjin) results.push(wonjin);
    
    return results;
}
