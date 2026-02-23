/**
 * specialRelations.ts - 귀문관살(鬼門關殺) 및 원진(怨嗔) 분석
 * 
 * 귀문관살: 축오, 인미, 묘신, 진해, 사술, 자유
 * 원진: 자미, 축오, 인유, 묘술, 진해, 사신
 */

// ============================================
// 타입 정의
// ============================================

export interface SpecialRelation {
    type: '귀문관살' | '원진';
    branches: [string, string];
    positions: [string, string];
    description: string;
}

export interface SpecialRelationsAnalysis {
    gwimun: SpecialRelation[];      // 귀문관살
    wonjin: SpecialRelation[];      // 원진
    all: SpecialRelation[];         // 전체
}

// ============================================
// 귀문관살(鬼門關殺) 테이블
// 정신적 고통, 우울, 정신건강 주의
// ============================================

const GWIMUN_TABLE: Record<string, string> = {
    '축': '오', '오': '축',
    '인': '미', '미': '인',
    '묘': '신', '신': '묘',
    '진': '해', '해': '진',
    '사': '술', '술': '사',
    '자': '유', '유': '자'
};

const GWIMUN_DESCRIPTIONS: Record<string, string> = {
    '축오': '축오 귀문. 정신적 압박, 우울감 주의.',
    '인미': '인미 귀문. 의심과 불안, 정신적 혼란 주의.',
    '묘신': '묘신 귀문. 신경과민, 예민함 주의.',
    '진해': '진해 귀문. 현실과 이상의 괴리, 불안감 주의.',
    '사술': '사술 귀문. 집착과 강박 경향 주의.',
    '자유': '자유 귀문. 고독감, 소외감 주의.'
};

// ============================================
// 원진(怨嗔) 테이블
// 미움, 원한의 관계, 인간관계 갈등
// ============================================

const WONJIN_TABLE: Record<string, string> = {
    '자': '미', '미': '자',
    '축': '오', '오': '축',
    '인': '유', '유': '인',
    '묘': '술', '술': '묘',
    '진': '해', '해': '진',
    '사': '신', '신': '사'
};

const WONJIN_DESCRIPTIONS: Record<string, string> = {
    '자미': '자미 원진. 감정적 갈등, 가정 내 불화 주의.',
    '축오': '축오 원진. 고집과 충돌, 세대 간 갈등 주의.',
    '인유': '인유 원진. 성격 충돌, 직장 내 갈등 주의.',
    '묘술': '묘술 원진. 신념 충돌, 배우자 관계 주의.',
    '진해': '진해 원진. 이해관계 충돌, 사업 파트너 갈등 주의.',
    '사신': '사신 원진. 경쟁과 질투, 동료 관계 주의.'
};

// ============================================
// 분석 함수
// ============================================

/**
 * 귀문관살 검출
 */
function findGwimun(branches: string[], positions: string[]): SpecialRelation[] {
    const results: SpecialRelation[] = [];
    
    for (let i = 0; i < branches.length; i++) {
        for (let j = i + 1; j < branches.length; j++) {
            const b1 = branches[i];
            const b2 = branches[j];
            
            if (GWIMUN_TABLE[b1] === b2) {
                // 정렬된 키로 설명 조회
                const sortedKey = [b1, b2].sort().join('');
                const key = Object.keys(GWIMUN_DESCRIPTIONS).find(k => 
                    k.includes(b1) && k.includes(b2)
                ) || sortedKey;
                
                results.push({
                    type: '귀문관살',
                    branches: [b1, b2],
                    positions: [positions[i], positions[j]],
                    description: GWIMUN_DESCRIPTIONS[key] || `${b1}${b2} 귀문관살.`
                });
            }
        }
    }
    
    return results;
}

/**
 * 원진 검출
 */
function findWonjin(branches: string[], positions: string[]): SpecialRelation[] {
    const results: SpecialRelation[] = [];
    
    for (let i = 0; i < branches.length; i++) {
        for (let j = i + 1; j < branches.length; j++) {
            const b1 = branches[i];
            const b2 = branches[j];
            
            if (WONJIN_TABLE[b1] === b2) {
                // 정렬된 키로 설명 조회
                const sortedKey = [b1, b2].sort().join('');
                const key = Object.keys(WONJIN_DESCRIPTIONS).find(k => 
                    k.includes(b1) && k.includes(b2)
                ) || sortedKey;
                
                results.push({
                    type: '원진',
                    branches: [b1, b2],
                    positions: [positions[i], positions[j]],
                    description: WONJIN_DESCRIPTIONS[key] || `${b1}${b2} 원진.`
                });
            }
        }
    }
    
    return results;
}

// ============================================
// 메인 분석 함수
// ============================================

interface SajuPillarsInput {
    year: { gan: string; ji: string };
    month: { gan: string; ji: string };
    day: { gan: string; ji: string };
    hour?: { gan: string; ji: string };
}

/**
 * 사주 특수 관계 분석 (귀문관살, 원진)
 */
export function analyzeSpecialRelations(saju: SajuPillarsInput): SpecialRelationsAnalysis {
    const branches: string[] = [
        saju.year.ji,
        saju.month.ji,
        saju.day.ji
    ];
    const positions: string[] = ['year', 'month', 'day'];
    
    if (saju.hour) {
        branches.push(saju.hour.ji);
        positions.push('hour');
    }
    
    const gwimun = findGwimun(branches, positions);
    const wonjin = findWonjin(branches, positions);
    
    return {
        gwimun,
        wonjin,
        all: [...gwimun, ...wonjin]
    };
}

/**
 * 운세 지지와의 특수 관계 분석 (대운/세운/월운용)
 */
export function checkSpecialRelationWithFortune(
    sajuBranches: string[],
    fortuneBranch: string
): SpecialRelation[] {
    const results: SpecialRelation[] = [];
    
    sajuBranches.forEach((branch, index) => {
        const positions = ['year', 'month', 'day', 'hour'];
        
        // 귀문관살 체크
        if (GWIMUN_TABLE[branch] === fortuneBranch) {
            const key = Object.keys(GWIMUN_DESCRIPTIONS).find(k => 
                k.includes(branch) && k.includes(fortuneBranch)
            );
            results.push({
                type: '귀문관살',
                branches: [branch, fortuneBranch],
                positions: [positions[index], 'fortune'],
                description: key ? GWIMUN_DESCRIPTIONS[key] : `${branch}${fortuneBranch} 귀문관살.`
            });
        }
        
        // 원진 체크
        if (WONJIN_TABLE[branch] === fortuneBranch) {
            const key = Object.keys(WONJIN_DESCRIPTIONS).find(k => 
                k.includes(branch) && k.includes(fortuneBranch)
            );
            results.push({
                type: '원진',
                branches: [branch, fortuneBranch],
                positions: [positions[index], 'fortune'],
                description: key ? WONJIN_DESCRIPTIONS[key] : `${branch}${fortuneBranch} 원진.`
            });
        }
    });
    
    return results;
}
