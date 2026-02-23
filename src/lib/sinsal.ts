/**
 * 신살 (神煞) 모듈
 * 
 * 사주에서 특정 조건에 따라 발생하는 길흉 성분
 * 역마살, 도화살, 화개살, 괴강살, 양인살, 귀문관살 등
 */

import { EARTHLY_BRANCHES, Pillar, SajuResult } from './manse';

export interface SinsalResult {
    name: string;           // 신살명
    positions: string[];    // 발견된 위치 (년/월/일/시)
    type: 'positive' | 'negative' | 'neutral';  // 길흉
    description: string;    // 설명
}

// ===== 삼합 기반 신살 테이블 =====

// 삼합별 역마살 (생지의 충)
const YEOKMA_TABLE: Record<string, string> = {
    // 년지/일지 기준 → 역마 해당 지지
    '인': '신', '오': '신', '술': '신',  // 인오술 → 신
    '사': '해', '유': '해', '축': '해',  // 사유축 → 해
    '신': '인', '자': '인', '진': '인',  // 신자진 → 인
    '해': '사', '묘': '사', '미': '사',  // 해묘미 → 사
};

// 삼합별 도화살 (왕지)
const DOHWA_TABLE: Record<string, string> = {
    '인': '묘', '오': '묘', '술': '묘',  // 인오술 → 묘
    '사': '오', '유': '오', '축': '오',  // 사유축 → 오
    '신': '유', '자': '유', '진': '유',  // 신자진 → 유
    '해': '자', '묘': '자', '미': '자',  // 해묘미 → 자
};

// 삼합별 화개살 (고지)
const HWAGAE_TABLE: Record<string, string> = {
    '인': '술', '오': '술', '술': '술',  // 인오술 → 술
    '사': '축', '유': '축', '축': '축',  // 사유축 → 축
    '신': '진', '자': '진', '진': '진',  // 신자진 → 진
    '해': '미', '묘': '미', '미': '미',  // 해묘미 → 미
};

// 괴강살 일주 (6개 확장)
const GOEGANG_PILLARS = ['경진', '경술', '임진', '무술', '무진', '임술'];

// 양인살 (일간 기준)
const YANGIN_TABLE: Record<string, string> = {
    '갑': '묘',  // 갑목 → 묘
    '을': '진',  // 을목 → 진 (일부 학파)
    '병': '오',  // 병화 → 오
    '정': '미',  // 정화 → 미
    '무': '오',  // 무토 → 오
    '기': '미',  // 기토 → 미
    '경': '유',  // 경금 → 유
    '신': '술',  // 신금 → 술
    '임': '자',  // 임수 → 자
    '계': '축',  // 계수 → 축
};

// 귀문관살 조합
const GWIMUNGWAN_PAIRS: [string, string][] = [
    ['진', '해'],
    ['오', '축'],
    ['사', '술'],
    ['묘', '신'],
    ['인', '미'],
    ['자', '유'],
];

// ===== 귀인류 (Noble Stars) =====

// 천을귀인 (天乙貴人) - 일간 기준
const CHEONUL_GWIIN_TABLE: Record<string, string[]> = {
    '갑': ['축', '미'], '을': ['자', '신'], '병': ['해', '유'],
    '정': ['해', '유'], '무': ['축', '미'], '기': ['자', '신'],
    '경': ['축', '미'], '신': ['인', '오'], '임': ['묘', '사'],
    '계': ['묘', '사']
};

// 천덕귀인 (天德貴人) - 월지 기준 → 해당 천간
const CHEONDEOK_GWIIN_TABLE: Record<string, string> = {
    '인': '정', '묘': '신', '진': '임', '사': '신',
    '오': '갑', '미': '계', '신': '임', '유': '병',
    '술': '을', '해': '갑', '자': '계', '축': '경'
};

// 월덕귀인 (月德貴人) - 월지 기준 → 해당 천간
const WOLDEOK_GWIIN_TABLE: Record<string, string> = {
    '인': '병', '묘': '갑', '진': '임', '사': '경',
    '오': '병', '미': '갑', '신': '임', '유': '경',
    '술': '병', '해': '갑', '자': '임', '축': '경'
};

// 문창귀인 (文昌貴人) - 일간 기준
const MUNCHANG_GWIIN_TABLE: Record<string, string> = {
    '갑': '사', '을': '오', '병': '신', '정': '유',
    '무': '신', '기': '유', '경': '해', '신': '자',
    '임': '인', '계': '묘'
};

// 학당귀인 (學堂貴人) - 일간 기준
const HAKDANG_GWIIN_TABLE: Record<string, string> = {
    '갑': '해', '을': '오', '병': '인', '정': '유',
    '무': '인', '기': '유', '경': '사', '신': '자',
    '임': '신', '계': '묘'
};

// 금여록 (金輿祿) - 일간 기준
const GEUMYEO_TABLE: Record<string, string> = {
    '갑': '진', '을': '사', '병': '미', '정': '신',
    '무': '미', '기': '신', '경': '술', '신': '해',
    '임': '축', '계': '인'
};

// 태극귀인 (太極貴人) - 일간 기준
const TAEGEUK_GWIIN_TABLE: Record<string, string[]> = {
    '갑': ['자', '오'], '을': ['자', '오'], '병': ['묘', '유'],
    '정': ['묘', '유'], '무': ['진', '술', '축', '미'],
    '기': ['진', '술', '축', '미'], '경': ['축', '미'],
    '신': ['인', '신'], '임': ['해', '사'], '계': ['해', '사']
};

// 천주귀인 (天廚貴人) - 일간 기준
const CHEONJU_GWIIN_TABLE: Record<string, string> = {
    '갑': '사', '을': '오', '병': '사', '정': '신',
    '무': '사', '기': '오', '경': '신', '신': '유',
    '임': '해', '계': '자'
};

// 관귀학관 (官貴學館) - 일간 기준
// 일간의 정관이 장생하는 지지
const GWANGWI_HAKGWAN_TABLE: Record<string, string> = {
    '갑': '미',  // 갑의 정관 신금 → 미에서 관귀학관
    '을': '신',  // 을의 정관 경금 → 신에서 장생
    '병': '술',  // 병의 정관 계수 → 술에서 관귀학관
    '정': '해',  // 정의 정관 임수 → 해에서 장생
    '무': '축',  // 무의 정관 을목 → 축에서 관귀학관
    '기': '인',  // 기의 정관 갑목 → 인에서 장생
    '경': '진',  // 경의 정관 정화 → 진에서 관귀학관
    '신': '사',  // 신의 정관 병화 → 사에서 장생
    '임': '미',  // 임의 정관 기토 → 미에서 관귀학관
    '계': '신'   // 계의 정관 무토 → 신에서 관귀학관
};

// ===== 특수살 (Power Stars) =====

// 백호대살 (白虎大殺) - 연지 기준
const BAEKHO_TABLE: Record<string, string> = {
    '자': '오', '축': '미', '인': '신', '묘': '유',
    '진': '술', '사': '해', '오': '자', '미': '축',
    '신': '인', '유': '묘', '술': '진', '해': '사'
};

// 현침살 (懸針殺) - 일주 조합
const HYEONCHIM_PILLARS = ['갑신', '을유', '임인', '계묘', '신유'];

// ===== 매력/심리살 =====

// 홍염살 (紅艶殺) - 일간 기준
const HONGYEOM_TABLE: Record<string, string> = {
    '갑': '오', '을': '신', '병': '인', '정': '미',
    '무': '진', '기': '진', '경': '술', '신': '유',
    '임': '자', '계': '신'
};

// 원진살 (怨嗔殺) - 지지 조합
const WONJIN_PAIRS: [string, string][] = [
    ['자', '미'], ['축', '오'], ['인', '사'], ['묘', '진'],
    ['신', '해'], ['유', '술']
];

// ===== 고독/시련살 =====

// 고란살 (孤鸞殺) - 일주 조합 (여성 기준)
const GORAN_PILLARS = ['갑인', '을사', '무신', '정사', '신해', '경진', '임자', '계해'];

// 과숙살 (寡宿殺) - 연지 기준 (여성)
const GWASUK_TABLE: Record<string, string> = {
    '인': '술', '묘': '술', '진': '술',
    '사': '축', '오': '축', '미': '축',
    '신': '진', '유': '진', '술': '진',
    '해': '미', '자': '미', '축': '미'
};

// 고신살 (孤辰殺) - 연지 기준 (남성)
const GOSIN_TABLE: Record<string, string> = {
    '인': '사', '묘': '사', '진': '사',
    '사': '신', '오': '신', '미': '신',
    '신': '해', '유': '해', '술': '해',
    '해': '인', '자': '인', '축': '인'
};

// 천라지망 (天羅地網) - 지지 조합
const CHEONRA_JIMANG_PAIRS: [string, string][] = [
    ['술', '해'],  // 천라
    ['진', '사']   // 지망
];

/**
 * 역마살 검출
 */
function detectYeokma(yearBranch: string, allBranches: string[]): SinsalResult | null {
    const yeokma = YEOKMA_TABLE[yearBranch];
    if (!yeokma) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === yeokma) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '역마살',
        positions,
        type: 'neutral',
        description: '이동, 변화, 활동성 상징. 해외 진출, 여행, 무역에 유리.',
    };
}

/**
 * 도화살 검출
 */
function detectDohwa(yearBranch: string, dayBranch: string, allBranches: string[]): SinsalResult | null {
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    // 년지 기준 도화
    const yearDohwa = DOHWA_TABLE[yearBranch];
    // 일지 기준 도화
    const dayDohwa = DOHWA_TABLE[dayBranch];
    
    allBranches.forEach((branch, i) => {
        if (branch === yearDohwa || branch === dayDohwa) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '도화살',
        positions,
        type: 'neutral',
        description: '매력, 인기, 예술적 재능. 이성 관계에 주의.',
    };
}

/**
 * 화개살 검출
 */
function detectHwagae(yearBranch: string, dayBranch: string, allBranches: string[]): SinsalResult | null {
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    const yearHwagae = HWAGAE_TABLE[yearBranch];
    const dayHwagae = HWAGAE_TABLE[dayBranch];
    
    allBranches.forEach((branch, i) => {
        if (branch === yearHwagae || branch === dayHwagae) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '화개살',
        positions,
        type: 'positive',
        description: '종교성, 예술성, 학문적 재능. 고독을 즐김.',
    };
}

/**
 * 괴강살 검출 (4기둥 모두 체크)
 * 괴강 일주: 경진, 경술, 임진, 무술, 무진, 임술
 */
function detectGoegang(saju: SajuResult): SinsalResult | null {
    const pillars = [
        { ganji: saju.year.gan + saju.year.ji, pos: '년' },
        { ganji: saju.month.gan + saju.month.ji, pos: '월' },
        { ganji: saju.day.gan + saju.day.ji, pos: '일' },
        { ganji: saju.hour.gan + saju.hour.ji, pos: '시' }
    ];
    
    const positions: string[] = [];
    pillars.forEach(p => {
        if (GOEGANG_PILLARS.includes(p.ganji)) {
            positions.push(p.pos);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '괴강살',
        positions,
        type: 'neutral',
        description: '강한 추진력과 결단력. 고집이 세고 리더십이 있음.',
    };
}

/**
 * 양인살 검출
 */
function detectYangin(dayStem: string, allBranches: string[]): SinsalResult | null {
    const yangin = YANGIN_TABLE[dayStem];
    if (!yangin) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === yangin) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '양인살',
        positions,
        type: 'negative',
        description: '용감하고 결단력 있으나 충동적. 외과, 군인, 결단력 필요 직업에 유리.',
    };
}

/**
 * 귀문관살 검출 (년-월-일-시 전체 조합 체크)
 */
function detectGwimungwan(allBranches: string[]): SinsalResult | null {
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    // 인접한 기둥들 간의 조합 체크 (년-월, 월-일, 일-시)
    for (let i = 0; i < allBranches.length - 1; i++) {
        const curr = allBranches[i];
        const next = allBranches[i + 1];
        
        for (const [a, b] of GWIMUNGWAN_PAIRS) {
            if ((curr === a && next === b) || (curr === b && next === a)) {
                positions.push(`${branchNames[i]}-${branchNames[i + 1]}`);
            }
        }
    }
    
    if (positions.length === 0) return null;
    
    return {
        name: '귀문관살',
        positions,
        type: 'negative',
        description: '직관력과 영적 감각. 우울증, 신경쇠약 주의.',
    };
}

// ===== 귀인류 검출 함수 =====

/**
 * 천을귀인 검출 (일간 기준)
 */
function detectCheonulGwiin(dayStem: string, allBranches: string[]): SinsalResult | null {
    const targets = CHEONUL_GWIIN_TABLE[dayStem];
    if (!targets) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (targets.includes(branch)) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '천을귀인',
        positions,
        type: 'positive',
        description: '최고의 길신. 재난을 막아주고 귀인이 돕는다.',
    };
}

/**
 * 천덕귀인 검출 (월지 기준 → 천간 대조)
 */
function detectCheondeokGwiin(monthBranch: string, allStems: string[]): SinsalResult | null {
    const targetStem = CHEONDEOK_GWIIN_TABLE[monthBranch];
    if (!targetStem) return null;
    
    const positions: string[] = [];
    const stemNames = ['년', '월', '일', '시'];
    
    allStems.forEach((stem, i) => {
        if (stem === targetStem) {
            positions.push(stemNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '천덕귀인',
        positions,
        type: 'positive',
        description: '하늘의 덕. 조상의 보살핌을 받는다.',
    };
}

/**
 * 월덕귀인 검출 (월지 기준 → 천간 대조)
 */
function detectWoldeokGwiin(monthBranch: string, allStems: string[]): SinsalResult | null {
    const targetStem = WOLDEOK_GWIIN_TABLE[monthBranch];
    if (!targetStem) return null;
    
    const positions: string[] = [];
    const stemNames = ['년', '월', '일', '시'];
    
    allStems.forEach((stem, i) => {
        if (stem === targetStem) {
            positions.push(stemNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '월덕귀인',
        positions,
        type: 'positive',
        description: '달의 덕. 인복이 있고 흉을 길로 바꾼다.',
    };
}

/**
 * 문창귀인 검출 (일간 기준)
 */
function detectMunchangGwiin(dayStem: string, allBranches: string[]): SinsalResult | null {
    const target = MUNCHANG_GWIIN_TABLE[dayStem];
    if (!target) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === target) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '문창귀인',
        positions,
        type: 'positive',
        description: '학문과 글쓰기에 뛰어남. 창의력이 있다.',
    };
}

/**
 * 학당귀인 검출 (일간 기준)
 */
function detectHakdangGwiin(dayStem: string, allBranches: string[]): SinsalResult | null {
    const target = HAKDANG_GWIIN_TABLE[dayStem];
    if (!target) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === target) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '학당귀인',
        positions,
        type: 'positive',
        description: '교육자적 자질. 학문적 성취가 크다.',
    };
}

/**
 * 암록 검출 (일간의 록과 육합을 이루는 지지가 있을 때)
 * 예: 병(丙) 일간 → 록은 사(巳) → 사와 합하는 지지는 신(申)
 * 사주에 신(申)이 있으면 암록
 */
function detectAmrok(dayStem: string, allBranches: string[]): SinsalResult | null {
    // 록(禄) 테이블
    const rokTable: Record<string, string> = {
        '갑': '인', '을': '묘', '병': '사', '정': '오',
        '무': '사', '기': '오', '경': '신', '신': '유',
        '임': '해', '계': '자'
    };
    
    // 육합 테이블 (각 지지와 합을 이루는 지지)
    const yukhapTable: Record<string, string> = {
        '자': '축', '축': '자', '인': '해', '해': '인',
        '묘': '술', '술': '묘', '진': '유', '유': '진',
        '사': '신', '신': '사', '오': '미', '미': '오'
    };
    
    const rok = rokTable[dayStem];
    if (!rok) return null;
    
    // 록과 육합을 이루는 지지 (이것이 암록의 키)
    const amrokBranch = yukhapTable[rok];
    if (!amrokBranch) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === amrokBranch) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '암록',
        positions,
        type: 'positive',
        description: `보이지 않는 재물운. 록(${rok})의 합(${amrokBranch})으로 금전적 융통이 생긴다.`,
    };
}

/**
 * 금여록 검출 (일간 기준)
 */
function detectGeumyeorok(dayStem: string, allBranches: string[]): SinsalResult | null {
    const target = GEUMYEO_TABLE[dayStem];
    if (!target) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === target) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '금여록',
        positions,
        type: 'positive',
        description: '황금 수레. 배우자복이 있고 안락한 생활.',
    };
}

/**
 * 태극귀인 검출 (일간 기준)
 */
function detectTaegeukGwiin(dayStem: string, allBranches: string[]): SinsalResult | null {
    const targets = TAEGEUK_GWIIN_TABLE[dayStem];
    if (!targets) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (targets.includes(branch)) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '태극귀인',
        positions,
        type: 'positive',
        description: '시작과 끝이 좋음. 늦게 발복하고 타인의 도움.',
    };
}

/**
 * 천주귀인 검출 (일간 기준)
 */
function detectCheonjuGwiin(dayStem: string, allBranches: string[]): SinsalResult | null {
    const target = CHEONJU_GWIIN_TABLE[dayStem];
    if (!target) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === target) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '천주귀인',
        positions,
        type: 'positive',
        description: '하늘의 부엌. 식복(먹을 복)이 있다.',
    };
}

/**
 * 관귀학관 검출 (일간 기준)
 * 일간의 정관이 장생하는 위치에서 발현
 * 관직의 영광, 학문적 성취, 시험 합격을 나타냄
 */
function detectGwangwiHakgwan(dayStem: string, allBranches: string[]): SinsalResult | null {
    const target = GWANGWI_HAKGWAN_TABLE[dayStem];
    if (!target) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === target) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '관귀학관',
        positions,
        type: 'positive',
        description: '관직의 영광과 학문적 성취. 시험운과 승진운이 좋다.',
    };
}

// ===== 특수살 검출 함수 =====

/**
 * 백호대살 검출 (연지 기준)
 */
function detectBaekho(yearBranch: string, allBranches: string[]): SinsalResult | null {
    const target = BAEKHO_TABLE[yearBranch];
    if (!target) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === target) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '백호대살',
        positions,
        type: 'negative',
        description: '호랑이의 기세. 사고수 주의. 의료, 법조계 직업에 유리.',
    };
}

/**
 * 현침살 검출 (4기둥 모두 체크)
 * 현침 일주: 갑신, 을유, 임인, 계몸, 신유
 */
function detectHyeonchim(saju: SajuResult): SinsalResult | null {
    const pillars = [
        { ganji: saju.year.gan + saju.year.ji, pos: '년' },
        { ganji: saju.month.gan + saju.month.ji, pos: '월' },
        { ganji: saju.day.gan + saju.day.ji, pos: '일' },
        { ganji: saju.hour.gan + saju.hour.ji, pos: '시' }
    ];
    
    const positions: string[] = [];
    pillars.forEach(p => {
        if (HYEONCHIM_PILLARS.includes(p.ganji)) {
            positions.push(p.pos);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '현침살',
        positions,
        type: 'neutral',
        description: '뾰족한 바늘. 예민함, 정밀 기술, 의료, 미용, IT에 유리.',
    };
}

// ===== 매력/심리살 검출 함수 =====

/**
 * 홍염살 검출 (일간 기준)
 */
function detectHongyeom(dayStem: string, allBranches: string[]): SinsalResult | null {
    const target = HONGYEOM_TABLE[dayStem];
    if (!target) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === target) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '홍염살',
        positions,
        type: 'neutral',
        description: '붉고 고운 매력. 도화보다 은근한 매력, 인간적 호감.',
    };
}

/**
 * 원진살 검출 (지지 조합)
 */
function detectWonjin(allBranches: string[]): SinsalResult | null {
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    for (let i = 0; i < allBranches.length; i++) {
        for (let j = i + 1; j < allBranches.length; j++) {
            for (const [a, b] of WONJIN_PAIRS) {
                if ((allBranches[i] === a && allBranches[j] === b) ||
                    (allBranches[i] === b && allBranches[j] === a)) {
                    positions.push(`${branchNames[i]}-${branchNames[j]}`);
                }
            }
        }
    }
    
    if (positions.length === 0) return null;
    
    return {
        name: '원진살',
        positions,
        type: 'negative',
        description: '애증의 관계. 이유 없는 미움, 예민함.',
    };
}

/**
 * 효신살 검출 (일지가 편인일 때)
 * 간략화: 일지가 일간의 편인에 해당하면
 */
function detectHyosin(dayStem: string, dayBranch: string): SinsalResult | null {
    // 편인 지지 (일간 기준)
    const pyeoninTable: Record<string, string[]> = {
        '갑': ['신', '유'], '을': ['신', '유'], // 금이 목의 편인
        '병': ['해', '자'], '정': ['해', '자'], // 수가 화의 편인
        '무': ['인', '묘'], '기': ['인', '묘'], // 목이 토의 편인
        '경': ['사', '오'], '신': ['사', '오'], // 화가 금의 편인
        '임': ['진', '술', '축', '미'], '계': ['진', '술', '축', '미'] // 토가 수의 편인
    };
    
    const pyeonin = pyeoninTable[dayStem];
    if (!pyeonin || !pyeonin.includes(dayBranch)) return null;
    
    return {
        name: '효신살',
        positions: ['일'],
        type: 'negative',
        description: '어머니와의 인연 박함. 고부갈등, 이별수 주의.',
    };
}

// ===== 고독/시련살 검출 함수 =====

/**
 * 고란살 검출 (일주 조합, 주로 여성)
 */
function detectGoran(dayPillar: Pillar): SinsalResult | null {
    const dayGanji = dayPillar.gan + dayPillar.ji;
    
    if (!GORAN_PILLARS.includes(dayGanji)) return null;
    
    return {
        name: '고란살',
        positions: ['일'],
        type: 'negative',
        description: '외로운 새. 배우자운 약함, 독수공방 주의.',
    };
}

/**
 * 과숙살 검출 (연지 기준, 여성)
 */
function detectGwasuk(yearBranch: string, allBranches: string[], gender: string): SinsalResult | null {
    if (gender !== 'female') return null;
    
    const target = GWASUK_TABLE[yearBranch];
    if (!target) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === target) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '과숙살',
        positions,
        type: 'negative',
        description: '과부살. 배우자와의 생이별, 외로움 주의.',
    };
}

/**
 * 고신살 검출 (연지 기준, 남성)
 */
function detectGosin(yearBranch: string, allBranches: string[], gender: string): SinsalResult | null {
    if (gender !== 'male') return null;
    
    const target = GOSIN_TABLE[yearBranch];
    if (!target) return null;
    
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === target) {
            positions.push(branchNames[i]);
        }
    });
    
    if (positions.length === 0) return null;
    
    return {
        name: '고신살',
        positions,
        type: 'negative',
        description: '홀아비살. 배우자와의 생이별, 외로움 주의.',
    };
}

/**
 * 천라지망 검출 (지지 조합)
 */
function detectCheonraJimang(allBranches: string[]): SinsalResult | null {
    const positions: string[] = [];
    const branchNames = ['년', '월', '일', '시'];
    
    for (let i = 0; i < allBranches.length; i++) {
        for (let j = i + 1; j < allBranches.length; j++) {
            for (const [a, b] of CHEONRA_JIMANG_PAIRS) {
                if ((allBranches[i] === a && allBranches[j] === b) ||
                    (allBranches[i] === b && allBranches[j] === a)) {
                    positions.push(`${branchNames[i]}-${branchNames[j]}`);
                }
            }
        }
    }
    
    if (positions.length === 0) return null;
    
    return {
        name: '천라지망',
        positions,
        type: 'negative',
        description: '하늘과 땅의 그물. 활인업(남을 돕는 일)을 해야 풀린다.',
    };
}

/**
 * 사주에서 모든 신살 검출 (확장판)
 * @param saju 사주 결과
 * @param gender 성별 (optional, 과숙살/고신살 판별용)
 * @returns 검출된 신살 목록
 */
export function detectAllSinsal(saju: SajuResult, gender?: string): SinsalResult[] {
    const results: SinsalResult[] = [];
    
    const allBranches = [saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji];
    const allStems = [saju.year.gan, saju.month.gan, saju.day.gan, saju.hour.gan];
    
    // ===== 기존 신살 =====
    const yeokma = detectYeokma(saju.year.ji, allBranches);
    if (yeokma) results.push(yeokma);
    
    const dohwa = detectDohwa(saju.year.ji, saju.day.ji, allBranches);
    if (dohwa) results.push(dohwa);
    
    const hwagae = detectHwagae(saju.year.ji, saju.day.ji, allBranches);
    if (hwagae) results.push(hwagae);
    
    const goegang = detectGoegang(saju);
    if (goegang) results.push(goegang);
    
    const yangin = detectYangin(saju.day.gan, allBranches);
    if (yangin) results.push(yangin);
    
    const gwimungwan = detectGwimungwan(allBranches);
    if (gwimungwan) results.push(gwimungwan);
    
    // ===== 귀인류 (9종) =====
    const cheonul = detectCheonulGwiin(saju.day.gan, allBranches);
    if (cheonul) results.push(cheonul);
    
    const cheondeok = detectCheondeokGwiin(saju.month.ji, allStems);
    if (cheondeok) results.push(cheondeok);
    
    const woldeok = detectWoldeokGwiin(saju.month.ji, allStems);
    if (woldeok) results.push(woldeok);
    
    const munchang = detectMunchangGwiin(saju.day.gan, allBranches);
    if (munchang) results.push(munchang);
    
    const hakdang = detectHakdangGwiin(saju.day.gan, allBranches);
    if (hakdang) results.push(hakdang);
    
    const amrok = detectAmrok(saju.day.gan, allBranches);
    if (amrok) results.push(amrok);
    
    const geumyeo = detectGeumyeorok(saju.day.gan, allBranches);
    if (geumyeo) results.push(geumyeo);
    
    const taegeuk = detectTaegeukGwiin(saju.day.gan, allBranches);
    if (taegeuk) results.push(taegeuk);
    
    const cheonju = detectCheonjuGwiin(saju.day.gan, allBranches);
    if (cheonju) results.push(cheonju);
    
    const gwangwi = detectGwangwiHakgwan(saju.day.gan, allBranches);
    if (gwangwi) results.push(gwangwi);
    
    // ===== 특수살 (4종) =====
    const baekho = detectBaekho(saju.year.ji, allBranches);
    if (baekho) results.push(baekho);
    
    const hyeonchim = detectHyeonchim(saju);
    if (hyeonchim) results.push(hyeonchim);
    
    const nakjeong = detectNakjeong(saju.day);
    if (nakjeong) results.push(nakjeong);
    
    const hyeoprok = detectHyeoprok(saju.day.gan, saju.month.ji, saju.hour?.ji || '');
    if (hyeoprok) results.push(hyeoprok);
    
    // ===== 매력/심리살 (3종) =====
    const hongyeom = detectHongyeom(saju.day.gan, allBranches);
    if (hongyeom) results.push(hongyeom);
    
    const wonjin = detectWonjin(allBranches);
    if (wonjin) results.push(wonjin);
    
    const hyosin = detectHyosin(saju.day.gan, saju.day.ji);
    if (hyosin) results.push(hyosin);
    
    // ===== 고독/시련살 (4종) =====
    const goran = detectGoran(saju.day);
    if (goran) results.push(goran);
    
    const gwasuk = detectGwasuk(saju.year.ji, allBranches, gender || '');
    if (gwasuk) results.push(gwasuk);
    
    const gosin = detectGosin(saju.year.ji, allBranches, gender || '');
    if (gosin) results.push(gosin);
    
    const cheonra = detectCheonraJimang(allBranches);
    if (cheonra) results.push(cheonra);
    
    // ===== 특수신살 확장 (60종 고도화) =====
    const hyeonchimExp = detectHyeonchimExpanded(saju);
    if (hyeonchimExp) results.push(hyeonchimExp);
    
    const cheonmun = detectCheonmunseong(allBranches);
    if (cheonmun) results.push(cheonmun);
    
    const cheonui = detectCheonuiseong(saju.month.ji, allBranches);
    if (cheonui) results.push(cheonui);
    
    const gyeokgak = detectGyeokgak(allBranches);
    if (gyeokgak) results.push(gyeokgak);
    
    const gokgak = detectGokgak(saju);
    if (gokgak) results.push(gokgak);
    
    const tanghwa = detectTanghwa(saju.year.ji, saju.day.ji, allBranches);
    if (tanghwa) results.push(tanghwa);
    
    const pasoe = detectPasoe(saju.year.ji, allBranches);
    if (pasoe) results.push(pasoe);
    
    const sangmun = detectSangmun(saju.year.ji, allBranches);
    if (sangmun) results.push(sangmun);
    
    const jogaek = detectJogaek(saju.year.ji, allBranches);
    if (jogaek) results.push(jogaek);
    
    const suok = detectSuok(saju.year.ji, allBranches);
    if (suok) results.push(suok);
    
    const bokseong = detectBokseong(saju.day.gan, allBranches);
    if (bokseong) results.push(bokseong);
    
    return results;
}

// ===== 신규 신살 함수 정의 =====

/**
 * 낙정관살 (落井關殺) 검출
 * 일주가 천간 + 자(子)일 때 우물에 빠지는 기운
 * 물 관련 재액 주의
 */
function detectNakjeong(dayPillar: Pillar): SinsalResult | null {
    const NAKJEONG_PILLARS = ['갑자', '병자', '무자', '경자', '임자'];
    const dayGanji = dayPillar.gan + dayPillar.ji;
    
    if (!NAKJEONG_PILLARS.includes(dayGanji)) return null;
    
    return {
        name: '낙정관살',
        positions: ['일'],
        type: 'negative',
        description: '우물에 빠지는 기운. 물 관련 재액 주의, 침수사고 주의.',
    };
}

/**
 * 협록 (挾祿) 검출
 * 일간의 록(禄)이 월지와 시지 양쪽에 있을 때
 * 귀인의 도움과 재물운이 좋음
 */
function detectHyeoprok(dayStem: string, monthBranch: string, hourBranch: string): SinsalResult | null {
    const ROK_TABLE: Record<string, string> = {
        '갑': '인', '을': '묘', '병': '사', '정': '오',
        '무': '사', '기': '오', '경': '신', '신': '유',
        '임': '해', '계': '자'
    };
    const rok = ROK_TABLE[dayStem];
    if (!rok || !hourBranch) return null;
    
    const hasMonthRok = monthBranch === rok;
    const hasHourRok = hourBranch === rok;
    
    if (hasMonthRok && hasHourRok) {
        return {
            name: '협록',
            positions: ['월', '시'],
            type: 'positive',
            description: '일주 양 옆에 록이 있음. 귀인의 도움과 재물운이 좋다.',
        };
    }
    return null;
}

// ===== 특수신살 확장 (60종 고도화) =====

// 지지 순서 배열 (격각살 등에 필요)
const BRANCHES_ORDER = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

// 뾰족한 형상 글자 (현침살 확장)
const HYEONCHIM_CHARS = ['갑', '신', '묘', '오', '술'];

// 천문성 지지
const CHEONMUN_BRANCHES = ['술', '해', '미', '인'];

// 곡각살 글자
const GOKGAK_CHARS = ['을', '기', '사', '축'];

// 탕화살 테이블 (연지/일지 기준)
const TANGHWA_TABLE: Record<string, string> = {
    '인': '사', '오': '사', '술': '사',
    '신': '해', '자': '해', '진': '해',
    '사': '인', '유': '인', '축': '인',
    '해': '신', '묘': '신', '미': '신'
};

// 파쇄살 테이블 (연지 기준)
const PASOE_TABLE: Record<string, string> = {
    '자': '사', '축': '유', '인': '오', '묘': '미',
    '진': '신', '사': '해', '오': '인', '미': '축',
    '신': '진', '유': '묘', '술': '오', '해': '자'
};

// 상문살 테이블 (연지 기준)
const SANGMUN_TABLE: Record<string, string> = {
    '자': '인', '축': '묘', '인': '진', '묘': '사',
    '진': '오', '사': '미', '오': '신', '미': '유',
    '신': '술', '유': '해', '술': '자', '해': '축'
};

// 조객살 테이블 (연지 기준)
const JOGAEK_TABLE: Record<string, string> = {
    '자': '술', '축': '해', '인': '자', '묘': '축',
    '진': '인', '사': '묘', '오': '진', '미': '사',
    '신': '오', '유': '미', '술': '신', '해': '유'
};

// 수옥살 테이블 (연지 기준)
const SUOK_TABLE: Record<string, string> = {
    '자': '유', '축': '술', '인': '해', '묘': '자',
    '진': '축', '사': '인', '오': '묘', '미': '진',
    '신': '사', '유': '오', '술': '미', '해': '신'
};

// 복성귀인 테이블 (일간 기준)
const BOKSEONG_TABLE: Record<string, string> = {
    '갑': '인', '을': '축', '병': '사', '정': '진',
    '무': '사', '기': '진', '경': '신', '신': '미',
    '임': '해', '계': '술'
};

/**
 * 현침살 확장 검출 (글자 형상 빈도)
 * 사주에 뾰족한 글자 3개 이상 시 발동
 */
export function detectHyeonchimExpanded(saju: SajuResult): SinsalResult | null {
    const allChars = [
        saju.year.gan, saju.year.ji,
        saju.month.gan, saju.month.ji,
        saju.day.gan, saju.day.ji,
        saju.hour?.gan, saju.hour?.ji
    ].filter(Boolean) as string[];
    
    const count = allChars.filter(c => HYEONCHIM_CHARS.includes(c)).length;
    
    if (count >= 3) {
        return {
            name: '현침살(확장)',
            positions: ['전체'],
            type: 'neutral',
            description: `뾰족한 형상 글자 ${count}개 - 날카로운 기질, 비판적 성향, 예리한 통찰력`
        };
    }
    return null;
}

/**
 * 천문성 검출 - 종교/철학/신비학 통찰력
 */
export function detectCheonmunseong(allBranches: string[]): SinsalResult | null {
    const matches = allBranches.filter(b => CHEONMUN_BRANCHES.includes(b));
    
    if (matches.length >= 2) {
        const positions = matches.map(m => {
            const idx = allBranches.indexOf(m);
            return idx === 0 ? '년' : idx === 1 ? '월' : idx === 2 ? '일' : '시';
        });
        return {
            name: '천문성',
            positions,
            type: 'positive',
            description: '종교, 철학, 신비학에 조예. 하늘의 뜻을 읽는 통찰력.'
        };
    }
    return null;
}

/**
 * 천의성 검출 - 의료/상담 적성
 * 월지 바로 앞 지지가 사주에 있으면 발동
 */
export function detectCheonuiseong(monthBranch: string, allBranches: string[]): SinsalResult | null {
    const monthIdx = BRANCHES_ORDER.indexOf(monthBranch);
    const healerBranch = BRANCHES_ORDER[(monthIdx + 11) % 12]; // 바로 앞 지지
    
    if (allBranches.includes(healerBranch)) {
        const pos = allBranches.indexOf(healerBranch);
        return {
            name: '천의성',
            positions: [pos === 0 ? '년' : pos === 1 ? '월' : pos === 2 ? '일' : '시'],
            type: 'positive',
            description: '의료, 상담, 치유 영역에서 적성. 활인업(活人業)의 기운.'
        };
    }
    return null;
}

/**
 * 격각살 검출 - 지지 한 칸 건너뜀 (이동/이별)
 */
export function detectGyeokgak(allBranches: string[]): SinsalResult | null {
    const pairs: string[] = [];
    
    for (let i = 0; i < allBranches.length; i++) {
        for (let j = i + 1; j < allBranches.length; j++) {
            const idx1 = BRANCHES_ORDER.indexOf(allBranches[i]);
            const idx2 = BRANCHES_ORDER.indexOf(allBranches[j]);
            if (idx1 === -1 || idx2 === -1) continue;
            
            const gap = Math.abs(idx2 - idx1);
            // 한 칸 건너뛴 경우 (gap === 2 또는 10)
            if (gap === 2 || gap === 10) {
                pairs.push(`${allBranches[i]}-${allBranches[j]}`);
            }
        }
    }
    
    if (pairs.length > 0) {
        return {
            name: '격각살',
            positions: ['전체'],
            type: 'negative',
            description: `이동수, 이별수 암시(${pairs.join(', ')}). 주거/직장 변동 잦음.`
        };
    }
    return null;
}

/**
 * 곡각살 검출 - 근골격계 취약점
 */
export function detectGokgak(saju: SajuResult): SinsalResult | null {
    const allChars = [
        saju.year.gan, saju.year.ji,
        saju.month.gan, saju.month.ji,
        saju.day.gan, saju.day.ji,
        saju.hour?.gan, saju.hour?.ji
    ].filter(Boolean) as string[];
    
    const count = allChars.filter(c => GOKGAK_CHARS.includes(c)).length;
    
    if (count >= 2) {
        return {
            name: '곡각살',
            positions: ['전체'],
            type: 'negative',
            description: `근골격계 취약(을/기/사/축 ${count}개). 허리, 관절 건강 주의.`
        };
    }
    return null;
}

/**
 * 탕화살 검출 - 화상/화재 주의
 */
export function detectTanghwa(yearBranch: string, dayBranch: string, allBranches: string[]): SinsalResult | null {
    const targets = [TANGHWA_TABLE[yearBranch], TANGHWA_TABLE[dayBranch]].filter(Boolean);
    const matches = allBranches.filter(b => targets.includes(b));
    
    if (matches.length > 0) {
        const positions = matches.map(m => {
            const idx = allBranches.indexOf(m);
            return idx === 0 ? '년' : idx === 1 ? '월' : idx === 2 ? '일' : '시';
        });
        return {
            name: '탕화살',
            positions,
            type: 'negative',
            description: '화상, 화재, 열성 질환 주의. 급성 사고 경계.'
        };
    }
    return null;
}

/**
 * 파쇄살 검출 - 파손/손실
 */
export function detectPasoe(yearBranch: string, allBranches: string[]): SinsalResult | null {
    const target = PASOE_TABLE[yearBranch];
    if (target && allBranches.includes(target)) {
        const idx = allBranches.indexOf(target);
        return {
            name: '파쇄살',
            positions: [idx === 0 ? '년' : idx === 1 ? '월' : idx === 2 ? '일' : '시'],
            type: 'negative',
            description: '물건 파손, 재물 손실, 계획 좌절 주의.'
        };
    }
    return null;
}

/**
 * 상문살 검출 - 상복/슬픈 일
 */
export function detectSangmun(yearBranch: string, allBranches: string[]): SinsalResult | null {
    const target = SANGMUN_TABLE[yearBranch];
    if (target && allBranches.includes(target)) {
        const idx = allBranches.indexOf(target);
        return {
            name: '상문살',
            positions: [idx === 0 ? '년' : idx === 1 ? '월' : idx === 2 ? '일' : '시'],
            type: 'negative',
            description: '가족/친지 관련 슬픈 일, 상복 가능성 암시.'
        };
    }
    return null;
}

/**
 * 조객살 검출 - 조문/우울
 */
export function detectJogaek(yearBranch: string, allBranches: string[]): SinsalResult | null {
    const target = JOGAEK_TABLE[yearBranch];
    if (target && allBranches.includes(target)) {
        const idx = allBranches.indexOf(target);
        return {
            name: '조객살',
            positions: [idx === 0 ? '년' : idx === 1 ? '월' : idx === 2 ? '일' : '시'],
            type: 'negative',
            description: '조문 가거나 슬픈 소식 접할 운. 우울감 주의.'
        };
    }
    return null;
}

/**
 * 수옥살 검출 - 관재/송사
 */
export function detectSuok(yearBranch: string, allBranches: string[]): SinsalResult | null {
    const target = SUOK_TABLE[yearBranch];
    if (target && allBranches.includes(target)) {
        const idx = allBranches.indexOf(target);
        return {
            name: '수옥살',
            positions: [idx === 0 ? '년' : idx === 1 ? '월' : idx === 2 ? '일' : '시'],
            type: 'negative',
            description: '관재, 송사, 법적 분쟁 주의. 신중한 처신 필요.'
        };
    }
    return null;
}

/**
 * 복성귀인 검출 - 평생 복록
 */
export function detectBokseong(dayStem: string, allBranches: string[]): SinsalResult | null {
    const target = BOKSEONG_TABLE[dayStem];
    if (target && allBranches.includes(target)) {
        const idx = allBranches.indexOf(target);
        return {
            name: '복성귀인',
            positions: [idx === 0 ? '년' : idx === 1 ? '월' : idx === 2 ? '일' : '시'],
            type: 'positive',
            description: '평생 복록, 유종의 미. 말년 복이 있음.'
        };
    }
    return null;
}
