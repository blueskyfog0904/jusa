/**
 * 귀인 (貴人) 모듈
 * 
 * 사주에서 도움을 주는 길한 기운들
 * 천을귀인, 천덕귀인, 월덕귀인, 문창귀인, 태극귀인, 암록
 */

import { SajuResult, HEAVENLY_STEMS } from './manse';

// ============================================
// 타입 정의
// ============================================

export interface NobleResult {
    name: string;
    type: 'major' | 'minor';  // major = 천을귀인, minor = 기타
    positions: string[];       // 발견된 위치
    branches: string[];        // 해당 지지
    description: string;
}

// ============================================
// 천을귀인 (天乙貴人) - 가장 중요한 귀인
// ============================================

const CHEONUL_TABLE: Record<string, string[]> = {
    '갑': ['축', '미'],
    '을': ['자', '신'],
    '병': ['해', '유'],
    '정': ['해', '유'],
    '무': ['축', '미'],
    '기': ['자', '신'],
    '경': ['축', '미'],
    '신': ['인', '오'],
    '임': ['묘', '사'],
    '계': ['묘', '사'],
};

export function findCheonulGwiin(dayStem: string, allBranches: string[]): NobleResult | null {
    const nobles = CHEONUL_TABLE[dayStem];
    if (!nobles) return null;
    
    const positions: string[] = [];
    const positionNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (nobles.includes(branch)) {
            positions.push(positionNames[i]);
        }
    });
    
    return {
        name: '천을귀인',
        type: 'major',
        positions,
        branches: nobles,
        description: positions.length > 0 
            ? `최고의 귀인성. ${positions.join(',')}에 천을귀인 있음. 위기를 기회로, 액땜.`
            : `천을귀인 지지: ${nobles.join(',')}. 사주에는 없으나 운에서 만날 수 있음.`,
    };
}

// ============================================
// 천덕귀인 (天德貴人) - 월지 기준, 천간 체크
// ============================================

const CHEONDUK_TABLE: Record<string, string> = {
    '인': '정',  // 인월 → 정
    '묘': '신',  // 묘월 → 신
    '진': '임',  // 진월 → 임
    '사': '신',  // 사월 → 신
    '오': '해',  // 오월 → 해 (지지)
    '미': '갑',  // 미월 → 갑
    '신': '임',  // 신월 → 임
    '유': '경',  // 유월 → 경
    '술': '병',  // 술월 → 병
    '해': '을',  // 해월 → 을
    '자': '기',  // 자월 → 기
    '축': '경',  // 축월 → 경
};

export function findCheondukGwiin(monthBranch: string, allStems: string[]): NobleResult | null {
    const noble = CHEONDUK_TABLE[monthBranch];
    if (!noble) return null;
    
    const positions: string[] = [];
    const positionNames = ['년', '월', '일', '시'];
    
    allStems.forEach((stem, i) => {
        if (stem === noble) {
            positions.push(positionNames[i]);
        }
    });
    
    return {
        name: '천덕귀인',
        type: 'minor',
        positions,
        branches: [noble],
        description: positions.length > 0
            ? `조상의 덕, 하늘의 보살핌. ${positions.join(',')}에 있음.`
            : `천덕귀인: ${noble}. 사주에는 없음.`,
    };
}

// ============================================
// 월덕귀인 (月德貴人) - 월지 기준, 천간 체크
// ============================================

const WOLDUK_TABLE: Record<string, string> = {
    '인': '병',
    '묘': '갑',
    '진': '임',
    '사': '경',
    '오': '병',
    '미': '갑',
    '신': '임',
    '유': '경',
    '술': '병',
    '해': '갑',
    '자': '임',
    '축': '경',
};

export function findWoldukGwiin(monthBranch: string, allStems: string[]): NobleResult | null {
    const noble = WOLDUK_TABLE[monthBranch];
    if (!noble) return null;
    
    const positions: string[] = [];
    const positionNames = ['년', '월', '일', '시'];
    
    allStems.forEach((stem, i) => {
        if (stem === noble) {
            positions.push(positionNames[i]);
        }
    });
    
    return {
        name: '월덕귀인',
        type: 'minor',
        positions,
        branches: [noble],
        description: positions.length > 0
            ? `인덕, 어머니의 덕. ${positions.join(',')}에 있음.`
            : `월덕귀인: ${noble}. 사주에는 없음.`,
    };
}

// ============================================
// 문창귀인 (文昌貴人) - 일간 기준, 지지 체크
// ============================================

const MUNCHANG_TABLE: Record<string, string> = {
    '갑': '사',
    '을': '오',
    '병': '신',
    '정': '유',
    '무': '신',
    '기': '유',
    '경': '해',
    '신': '자',
    '임': '인',
    '계': '묘',
};

export function findMunchangGwiin(dayStem: string, allBranches: string[]): NobleResult | null {
    const noble = MUNCHANG_TABLE[dayStem];
    if (!noble) return null;
    
    const positions: string[] = [];
    const positionNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === noble) {
            positions.push(positionNames[i]);
        }
    });
    
    return {
        name: '문창귀인',
        type: 'minor',
        positions,
        branches: [noble],
        description: positions.length > 0
            ? `학문, 글쓰기, 총명함. ${positions.join(',')}에 있음. 공부/시험 유리.`
            : `문창귀인: ${noble}. 사주에는 없음.`,
    };
}

// ============================================
// 태극귀인 (太極貴人) - 일간 기준, 지지 체크
// ============================================

const TAEGUK_TABLE: Record<string, string[]> = {
    '갑': ['자', '오'],
    '을': ['자', '오'],
    '병': ['묘', '유'],
    '정': ['묘', '유'],
    '무': ['묘', '유'],
    '기': ['묘', '유'],
    '경': ['축', '미'],
    '신': ['축', '미'],
    '임': ['인', '신'],
    '계': ['인', '신'],
};

export function findTaegukGwiin(dayStem: string, allBranches: string[]): NobleResult | null {
    const nobles = TAEGUK_TABLE[dayStem];
    if (!nobles) return null;
    
    const positions: string[] = [];
    const positionNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (nobles.includes(branch)) {
            positions.push(positionNames[i]);
        }
    });
    
    return {
        name: '태극귀인',
        type: 'minor',
        positions,
        branches: nobles,
        description: positions.length > 0
            ? `시작과 끝이 좋음, 자수성가. ${positions.join(',')}에 있음.`
            : `태극귀인: ${nobles.join(',')}. 사주에는 없음.`,
    };
}

// ============================================
// 암록 (暗祿) - 일간 기준, 록(祿)의 암합 지지
// ============================================

// 일간별 록(祿) 지지
const ROK_TABLE: Record<string, string> = {
    '갑': '인', '을': '묘',
    '병': '사', '정': '오',
    '무': '사', '기': '오',
    '경': '신', '신': '유',
    '임': '해', '계': '자',
};

// 지지 암합 쌍
const BRANCH_DARK_COMBINE: Record<string, string> = {
    '인': '축', '축': '인',
    '자': '축', '해': '인',
    '묘': '신', '신': '묘',
    '사': '신', '오': '미',
    '미': '오', '유': '진',
    '진': '유', '술': '묘',
};

export function findAmrok(dayStem: string, allBranches: string[]): NobleResult | null {
    const rok = ROK_TABLE[dayStem];
    if (!rok) return null;
    
    const darkRok = BRANCH_DARK_COMBINE[rok];
    if (!darkRok) return null;
    
    const positions: string[] = [];
    const positionNames = ['년', '월', '일', '시'];
    
    allBranches.forEach((branch, i) => {
        if (branch === darkRok) {
            positions.push(positionNames[i]);
        }
    });
    
    return {
        name: '암록',
        type: 'minor',
        positions,
        branches: [darkRok],
        description: positions.length > 0
            ? `보이지 않는 도움, 숨겨진 금전운. ${positions.join(',')}에 있음.`
            : `암록: ${darkRok}. 사주에는 없음.`,
    };
}

// ============================================
// 전체 귀인 분석
// ============================================

export function analyzeAllNobles(saju: SajuResult): NobleResult[] {
    const allBranches = [saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji];
    const allStems = [saju.year.gan, saju.month.gan, saju.day.gan, saju.hour.gan];
    const dayStem = saju.day.gan;
    const monthBranch = saju.month.ji;
    
    const results: NobleResult[] = [];
    
    // 천을귀인 (가장 중요)
    const cheonul = findCheonulGwiin(dayStem, allBranches);
    if (cheonul) results.push(cheonul);
    
    // 천덕귀인
    const cheonduk = findCheondukGwiin(monthBranch, allStems);
    if (cheonduk && cheonduk.positions.length > 0) results.push(cheonduk);
    
    // 월덕귀인
    const wolduk = findWoldukGwiin(monthBranch, allStems);
    if (wolduk && wolduk.positions.length > 0) results.push(wolduk);
    
    // 문창귀인
    const munchang = findMunchangGwiin(dayStem, allBranches);
    if (munchang && munchang.positions.length > 0) results.push(munchang);
    
    // 태극귀인
    const taeguk = findTaegukGwiin(dayStem, allBranches);
    if (taeguk && taeguk.positions.length > 0) results.push(taeguk);
    
    // 암록
    const amrok = findAmrok(dayStem, allBranches);
    if (amrok && amrok.positions.length > 0) results.push(amrok);
    
    return results;
}
