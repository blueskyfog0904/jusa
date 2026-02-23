/**
 * 12운성 (十二運星) 모듈
 * 
 * 천간(일간)이 지지를 만났을 때 에너지의 강약을 12단계로 표현
 * 장생 → 목욕 → 관대 → 건록 → 제왕 → 쇠 → 병 → 사 → 묘 → 절 → 태 → 양
 */

import { HEAVENLY_STEMS, EARTHLY_BRANCHES, Pillar, SajuResult } from './manse';

// 12운성 이름 (순서대로)
export const TWELVE_STAGES = [
    '장생', '목욕', '관대', '건록', '제왕', '쇠', 
    '병', '사', '묘', '절', '태', '양'
] as const;

export type TwelveLuckStar = typeof TWELVE_STAGES[number];

// 양간(+) 천간의 장생 위치 (지지 인덱스)
// 음간(-)은 역순 적용
const YANG_STEM_BIRTH_POSITIONS: Record<string, number> = {
    '갑': 11,  // 해(亥)에서 장생
    '병': 2,   // 인(寅)에서 장생
    '무': 2,   // 인(寅)에서 장생 (화토동법)
    '경': 5,   // 사(巳)에서 장생
    '임': 8,   // 신(申)에서 장생
};

const YIN_STEM_BIRTH_POSITIONS: Record<string, number> = {
    '을': 6,   // 오(午)에서 장생
    '정': 9,   // 유(酉)에서 장생
    '기': 9,   // 유(酉)에서 장생 (화토동법)
    '신': 0,   // 자(子)에서 장생
    '계': 3,   // 묘(卯)에서 장생
};

/**
 * 천간과 지지의 12운성 계산
 * @param stem 천간 (갑, 을, 병, ...)
 * @param branch 지지 (자, 축, 인, ...)
 * @returns 12운성 (장생, 목욕, ...)
 */
export function getTwelveLuckStar(stem: string, branch: string): TwelveLuckStar {
    const branchIndex = EARTHLY_BRANCHES.indexOf(branch);
    if (branchIndex === -1) {
        throw new Error(`Invalid branch: ${branch}`);
    }
    
    const isYangStem = ['갑', '병', '무', '경', '임'].includes(stem);
    const birthPositions = isYangStem ? YANG_STEM_BIRTH_POSITIONS : YIN_STEM_BIRTH_POSITIONS;
    const birthPosition = birthPositions[stem];
    
    if (birthPosition === undefined) {
        throw new Error(`Invalid stem: ${stem}`);
    }
    
    let stageIndex: number;
    
    if (isYangStem) {
        // 양간: 순행 (장생 위치에서 시작하여 순방향)
        stageIndex = (branchIndex - birthPosition + 12) % 12;
    } else {
        // 음간: 역행 (장생 위치에서 시작하여 역방향)
        stageIndex = (birthPosition - branchIndex + 12) % 12;
    }
    
    return TWELVE_STAGES[stageIndex];
}

/**
 * 사주 전체의 12운성 계산
 * @param saju 사주 결과
 * @returns 각 기둥별 12운성
 */
export function getFullLuckStars(saju: SajuResult): {
    year: TwelveLuckStar;
    month: TwelveLuckStar;
    day: TwelveLuckStar;
    hour: TwelveLuckStar;
} {
    const dayStem = saju.day.gan;  // 일간 기준
    
    return {
        year: getTwelveLuckStar(dayStem, saju.year.ji),
        month: getTwelveLuckStar(dayStem, saju.month.ji),
        day: getTwelveLuckStar(dayStem, saju.day.ji),
        hour: getTwelveLuckStar(dayStem, saju.hour.ji),
    };
}

/**
 * 12운성 에너지 레벨 (1-10)
 * 높을수록 에너지가 강함
 */
export const LUCK_STAR_ENERGY: Record<TwelveLuckStar, number> = {
    '장생': 7,   // 태어남, 성장 시작
    '목욕': 5,   // 목욕, 불안정
    '관대': 8,   // 성인, 성장
    '건록': 9,   // 왕성
    '제왕': 10,  // 최고조
    '쇠': 6,     // 쇠퇴 시작
    '병': 4,     // 쇠약
    '사': 2,     // 죽음
    '묘': 1,     // 무덤
    '절': 1,     // 끊김
    '태': 3,     // 잉태
    '양': 5,     // 양육
};

/**
 * 12운성 설명
 */
export const LUCK_STAR_DESCRIPTIONS: Record<TwelveLuckStar, string> = {
    '장생': '새로운 시작, 출발, 성장의 기운',
    '목욕': '정화와 변화, 다소 불안정',
    '관대': '성인이 되어 관을 쓰는 모습, 성장기',
    '건록': '녹을 받는 시기, 왕성한 활동',
    '제왕': '최고조에 달한 에너지, 권위',
    '쇠': '에너지 감소 시작, 황혼기',
    '병': '힘이 빠지고 쇠약해지는 상태',
    '사': '활동 정지, 고요함',
    '묘': '창고에 저장됨, 잠재력',
    '절': '단절과 끊김, 새 시작 직전',
    '태': '잉태, 새 생명의 씨앗',
    '양': '양육, 보호받는 상태',
};
