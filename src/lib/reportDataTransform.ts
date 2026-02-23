/**
 * 사주분석 보고서 데이터 변환 유틸리티
 * SajuResult를 각 보고서 컴포넌트의 Props 형식으로 변환
 */

import { SajuResult, STEM_INFO, BRANCH_INFO } from './manse';
import { analyzeElements } from './elements';
import { getFullLuckStars, TwelveLuckStar } from './twelveLuckStars';
import { analyzeFullShinsal, FullShinsalAnalysis } from './sinsalEngine';
import type { 
    SajuReportProps, 
    SajuPillar, 
    FiveElementData 
} from '@/components/SajuReport';
import type { EnergyBalanceProps, YinYangData, ElementData } from '@/components/EnergyBalance';
import type { TenGodsDistributionProps, TenGodItem } from '@/components/TenGodsDistribution';

// --- 십성 → 십성 그룹 매핑 ---
const TEN_GOD_TO_CATEGORY: Record<string, 'BiGyeop' | 'SikSang' | 'JaeSung' | 'GwanSung' | 'InSung'> = {
    '비견': 'BiGyeop',
    '겁재': 'BiGyeop',
    '식신': 'SikSang',
    '상관': 'SikSang',
    '편재': 'JaeSung',
    '정재': 'JaeSung',
    '편관': 'GwanSung',
    '정관': 'GwanSung',
    '편인': 'InSung',
    '정인': 'InSung',
};

// --- 한자 매핑 ---
const STEM_HANJA: Record<string, string> = {
    '갑': '甲', '을': '乙', '병': '丙', '정': '丁', '무': '戊',
    '기': '己', '경': '庚', '신': '辛', '임': '壬', '계': '癸',
};

const BRANCH_HANJA: Record<string, string> = {
    '자': '子', '축': '丑', '인': '寅', '묘': '卯', '진': '辰', '사': '巳',
    '오': '午', '미': '未', '신': '申', '유': '酉', '술': '戌', '해': '亥',
};

// --- 오행 영문 → 컴포넌트 영문 매핑 ---
type ElementType = 'Wood' | 'Fire' | 'Earth' | 'Metal' | 'Water';
const toElementType = (element?: string): ElementType => {
    if (element === 'Wood' || element === 'Fire' || element === 'Earth' || element === 'Metal' || element === 'Water') {
        return element;
    }
    return 'Earth'; // default fallback
};

/**
 * 기둥 단위로 오행 개수 계산 (천간 4개 + 지지 4개 = 8개 별도 카운트)
 * 퍼센트는 4개 기준으로 계산 (100% 초과 가능)
 */
function countElementsByPillar(saju: SajuResult): {
    wood: number;
    fire: number;
    earth: number;
    metal: number;
    water: number;
} {
    const stems = [saju.year.gan, saju.month.gan, saju.day.gan, saju.hour.gan];
    const branches = [saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji];
    
    const counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    
    // 천간 4개 카운트
    for (const stem of stems) {
        const element = STEM_INFO[stem]?.element?.toLowerCase();
        if (element === 'wood') counts.wood++;
        else if (element === 'fire') counts.fire++;
        else if (element === 'earth') counts.earth++;
        else if (element === 'metal') counts.metal++;
        else if (element === 'water') counts.water++;
    }
    
    // 지지 4개 카운트
    for (const branch of branches) {
        const element = BRANCH_INFO[branch]?.element?.toLowerCase();
        if (element === 'wood') counts.wood++;
        else if (element === 'fire') counts.fire++;
        else if (element === 'earth') counts.earth++;
        else if (element === 'metal') counts.metal++;
        else if (element === 'water') counts.water++;
    }
    
    return counts;
}

/**
 * SajuResult → SajuReportProps 변환
 */
export function toSajuReportProps(
    saju: SajuResult, 
    userName?: string
): SajuReportProps {
    // 시간 미상 여부 확인
    const isTimeUnknown = saju.timeUnknown === true;
    
    // 날짜 포맷
    const birthDateObj = new Date(saju.birthDate);
    const formattedDate = `${birthDateObj.getFullYear()}. ${String(birthDateObj.getMonth() + 1).padStart(2, '0')}. ${String(birthDateObj.getDate()).padStart(2, '0')}`;
    const formattedTime = isTimeUnknown ? '모름' : `${String(birthDateObj.getHours()).padStart(2, '0')}:${String(birthDateObj.getMinutes()).padStart(2, '0')}`;

    // 오행 분석 (기둥 단위로 계산, 최대 4개 = 100%)
    const pillarElements = countElementsByPillar(saju);
    const MAX_PILLARS = 4;

    const fiveElements: FiveElementData[] = [
        { element: 'Wood', name: '목(Wood)', percentage: Math.round((pillarElements.wood / MAX_PILLARS) * 100), count: pillarElements.wood },
        { element: 'Fire', name: '화(Fire)', percentage: Math.round((pillarElements.fire / MAX_PILLARS) * 100), count: pillarElements.fire },
        { element: 'Earth', name: '토(Earth)', percentage: Math.round((pillarElements.earth / MAX_PILLARS) * 100), count: pillarElements.earth },
        { element: 'Metal', name: '금(Metal)', percentage: Math.round((pillarElements.metal / MAX_PILLARS) * 100), count: pillarElements.metal },
        { element: 'Water', name: '수(Water)', percentage: Math.round((pillarElements.water / MAX_PILLARS) * 100), count: pillarElements.water },
    ];

    // 12운성 계산
    const luckStars = getFullLuckStars(saju);
    
    // 신살 분석
    const shinsalAnalysis = analyzeFullShinsal(saju);
    const pillarShinsals = getPillarShinsals(shinsalAnalysis);

    return {
        userInfo: {
            name: userName || '사용자',
            birthDate: formattedDate,
            birthTime: formattedTime,
            gender: saju.gender === 'male' ? 'Male' : 'Female',
        },
        pillars: {
            year: transformPillarWithExtras(saju.year, luckStars.year, pillarShinsals.year),
            month: transformPillarWithExtras(saju.month, luckStars.month, pillarShinsals.month),
            day: transformPillarWithExtras(saju.day, luckStars.day, pillarShinsals.day),
            time: isTimeUnknown ? null : transformPillarWithExtras(saju.hour, luckStars.hour, pillarShinsals.hour),
        },
        timeUnknown: isTimeUnknown,
        fiveElements,
        details: [], // Will be populated by AI
        fortuneFlow: [], // Will be populated separately
    };
}

/**
 * 신살 분석 결과에서 각 기둥별 신살 추출
 */
function getPillarShinsals(analysis: FullShinsalAnalysis): {
    year: string[];
    month: string[];
    day: string[];
    hour: string[];
} {
    const result = { year: [] as string[], month: [] as string[], day: [] as string[], hour: [] as string[] };
    
    // 포지션 매칭 헬퍼
    const matchYear = (pos: string) => pos === '년' || pos === '년지' || pos === '년주';
    const matchMonth = (pos: string) => pos === '월' || pos === '월지' || pos === '월주';
    const matchDay = (pos: string) => pos === '일' || pos === '일지' || pos === '일주';
    const matchHour = (pos: string) => pos === '시' || pos === '시지' || pos === '시주';
    
    // 12신살
    for (const s of analysis.twelveShinsal) {
        for (const pos of s.positions) {
            if (matchYear(pos) && !result.year.includes(s.name)) result.year.push(s.name);
            else if (matchMonth(pos) && !result.month.includes(s.name)) result.month.push(s.name);
            else if (matchDay(pos) && !result.day.includes(s.name)) result.day.push(s.name);
            else if (matchHour(pos) && !result.hour.includes(s.name)) result.hour.push(s.name);
        }
    }
    
    // 주요 신살
    for (const s of analysis.majorShinsal) {
        for (const pos of s.positions) {
            if (matchYear(pos) && !result.year.includes(s.name)) result.year.push(s.name);
            else if (matchMonth(pos) && !result.month.includes(s.name)) result.month.push(s.name);
            else if (matchDay(pos) && !result.day.includes(s.name)) result.day.push(s.name);
            else if (matchHour(pos) && !result.hour.includes(s.name)) result.hour.push(s.name);
        }
    }
    
    // 귀인
    for (const s of analysis.nobles) {
        for (const pos of s.positions) {
            if (matchYear(pos) && !result.year.includes(s.name)) result.year.push(s.name);
            else if (matchMonth(pos) && !result.month.includes(s.name)) result.month.push(s.name);
            else if (matchDay(pos) && !result.day.includes(s.name)) result.day.push(s.name);
            else if (matchHour(pos) && !result.hour.includes(s.name)) result.hour.push(s.name);
        }
    }
    
    return result;
}

function transformPillarWithExtras(
    pillar: { gan: string; ji: string; tenGod?: string; jiTenGod?: string },
    twelveStar: TwelveLuckStar,
    shinsals: string[]
): SajuPillar {
    const stemInfo = STEM_INFO[pillar.gan];
    const branchInfo = BRANCH_INFO[pillar.ji];

    return {
        gan: STEM_HANJA[pillar.gan] || pillar.gan,
        ji: BRANCH_HANJA[pillar.ji] || pillar.ji,
        ganKo: pillar.gan,
        jiKo: pillar.ji,
        ganElement: toElementType(stemInfo?.element),
        jiElement: toElementType(branchInfo?.element),
        tenGod: pillar.tenGod || '',
        jiTenGod: pillar.jiTenGod || '',
        twelveStar: twelveStar,
        shinsal: shinsals,
    };
}

/**
 * SajuResult → EnergyBalanceProps 변환
 */
export function toEnergyBalanceProps(saju: SajuResult): EnergyBalanceProps {
    // 음양 계산 (천간 4개 + 지지 4개 = 8개)
    let yangCount = 0;
    let yinCount = 0;

    const stems = [saju.year.gan, saju.month.gan, saju.day.gan, saju.hour.gan];
    const branches = [saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji];

    for (const stem of stems) {
        const info = STEM_INFO[stem];
        if (info?.yinYang === '+') yangCount++;
        else yinCount++;
    }

    for (const branch of branches) {
        const info = BRANCH_INFO[branch];
        if (info?.yinYang === '+') yangCount++;
        else yinCount++;
    }

    const yinYang: YinYangData = { yang: yangCount, yin: yinCount };

    // 오행 분포
    const analysis = analyzeElements(saju);
    const total = analysis.total;

    const elements: ElementData[] = [
        { 
            element: 'Wood', 
            count: analysis.distribution.wood, 
            percentage: total > 0 ? Math.round((analysis.distribution.wood / total) * 100) : 0 
        },
        { 
            element: 'Fire', 
            count: analysis.distribution.fire, 
            percentage: total > 0 ? Math.round((analysis.distribution.fire / total) * 100) : 0 
        },
        { 
            element: 'Earth', 
            count: analysis.distribution.earth, 
            percentage: total > 0 ? Math.round((analysis.distribution.earth / total) * 100) : 0 
        },
        { 
            element: 'Metal', 
            count: analysis.distribution.metal, 
            percentage: total > 0 ? Math.round((analysis.distribution.metal / total) * 100) : 0 
        },
        { 
            element: 'Water', 
            count: analysis.distribution.water, 
            percentage: total > 0 ? Math.round((analysis.distribution.water / total) * 100) : 0 
        },
    ];

    return { yinYang, elements };
}

/**
 * SajuResult → TenGodsDistributionProps 변환
 */
export function toTenGodsDistributionProps(saju: SajuResult): TenGodsDistributionProps {
    // 천간 십신 4개 (일간 제외 = 3개) + 지지 십신 4개 = 7개
    const tenGodCounts: Record<string, number> = {
        BiGyeop: 0,
        SikSang: 0,
        JaeSung: 0,
        GwanSung: 0,
        InSung: 0,
    };

    // 천간 십신 (일간 제외)
    const tenGods = [
        saju.year.tenGod,
        saju.month.tenGod,
        saju.hour.tenGod,
    ];

    // 지지 십신
    const jiTenGods = [
        saju.year.jiTenGod,
        saju.month.jiTenGod,
        saju.day.jiTenGod,
        saju.hour.jiTenGod,
    ];

    for (const tg of [...tenGods, ...jiTenGods]) {
        if (tg && TEN_GOD_TO_CATEGORY[tg]) {
            tenGodCounts[TEN_GOD_TO_CATEGORY[tg]]++;
        }
    }

    const items: TenGodItem[] = [
        { category: 'BiGyeop', count: tenGodCounts.BiGyeop },
        { category: 'SikSang', count: tenGodCounts.SikSang },
        { category: 'JaeSung', count: tenGodCounts.JaeSung },
        { category: 'GwanSung', count: tenGodCounts.GwanSung },
        { category: 'InSung', count: tenGodCounts.InSung },
    ];

    return { items };
}
