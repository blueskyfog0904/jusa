/**
 * 절입일(節入日) 계산 모듈
 * 24절기 중 '절(節)'이 드는 날짜를 계산합니다.
 * 사주에서 월주(月柱)는 음력이 아닌 절기 기준으로 결정됩니다.
 * 
 * @deprecated 이 모듈은 하드코딩된 데이터를 사용합니다.
 * 1900-2100년 전체를 지원하는 정밀 계산이 필요하면 './solarTermsAstro' 모듈을 사용하세요.
 * 
 * @example
 * // 기존 방식 (deprecated)
 * import { getSolarTermMonth } from './solarTerms';
 * 
 * // 새로운 방식 (권장)
 * import { getSolarTermMonth } from './solarTermsAstro';
 */

// 24절기 (절 12개 + 중 12개)
// 사주에서는 '절(節)'만 월의 시작으로 인정
export const SOLAR_TERMS = {
    // 절(節) - 월의 시작
    입춘: { index: 0, month: 1, avgDay: 4, avgMonth: 2, branch: '인' },   // 寅月
    경칩: { index: 2, month: 2, avgDay: 6, avgMonth: 3, branch: '묘' },   // 卯月
    청명: { index: 4, month: 3, avgDay: 5, avgMonth: 4, branch: '진' },   // 辰月
    입하: { index: 6, month: 4, avgDay: 6, avgMonth: 5, branch: '사' },   // 巳月
    망종: { index: 8, month: 5, avgDay: 6, avgMonth: 6, branch: '오' },   // 午月
    소서: { index: 10, month: 6, avgDay: 7, avgMonth: 7, branch: '미' },  // 未月
    입추: { index: 12, month: 7, avgDay: 8, avgMonth: 8, branch: '신' },  // 申月
    백로: { index: 14, month: 8, avgDay: 8, avgMonth: 9, branch: '유' },  // 酉月
    한로: { index: 16, month: 9, avgDay: 8, avgMonth: 10, branch: '술' }, // 戌月
    입동: { index: 18, month: 10, avgDay: 7, avgMonth: 11, branch: '해' },// 亥月
    대설: { index: 20, month: 11, avgDay: 7, avgMonth: 12, branch: '자' },// 子月
    소한: { index: 22, month: 12, avgDay: 6, avgMonth: 1, branch: '축' }, // 丑月
} as const;

// 절기 이름 배열 (월 순서대로)
export const JEOL_NAMES = ['입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설', '소한'] as const;

// 정밀 절입일 데이터 (2020-2030년)
// 실제 서비스에서는 1900-2100년 전체 데이터가 필요
const PRECISE_SOLAR_TERMS: Record<number, Record<string, { month: number, day: number, hour: number, minute: number }>> = {
    2024: {
        입춘: { month: 2, day: 4, hour: 16, minute: 27 },
        경칩: { month: 3, day: 5, hour: 10, minute: 23 },
        청명: { month: 4, day: 4, hour: 15, minute: 2 },
        입하: { month: 5, day: 5, hour: 8, minute: 10 },
        망종: { month: 6, day: 5, hour: 12, minute: 10 },
        소서: { month: 7, day: 6, hour: 22, minute: 20 },
        입추: { month: 8, day: 7, hour: 8, minute: 9 },
        백로: { month: 9, day: 7, hour: 11, minute: 11 },
        한로: { month: 10, day: 8, hour: 2, minute: 59 },
        입동: { month: 11, day: 7, hour: 6, minute: 20 },
        대설: { month: 12, day: 6, hour: 23, minute: 17 },
        소한: { month: 1, day: 6, hour: 4, minute: 49 },
    },
    2025: {
        입춘: { month: 2, day: 3, hour: 22, minute: 10 },
        경칩: { month: 3, day: 5, hour: 16, minute: 7 },
        청명: { month: 4, day: 4, hour: 20, minute: 48 },
        입하: { month: 5, day: 5, hour: 13, minute: 57 },
        망종: { month: 6, day: 5, hour: 17, minute: 56 },
        소서: { month: 7, day: 7, hour: 4, minute: 5 },
        입추: { month: 8, day: 7, hour: 13, minute: 51 },
        백로: { month: 9, day: 7, hour: 16, minute: 52 },
        한로: { month: 10, day: 8, hour: 8, minute: 41 },
        입동: { month: 11, day: 7, hour: 12, minute: 3 },
        대설: { month: 12, day: 7, hour: 5, minute: 5 },
        소한: { month: 1, day: 5, hour: 10, minute: 33 },
    },
    2026: {
        입춘: { month: 2, day: 4, hour: 4, minute: 2 },
        경칩: { month: 3, day: 5, hour: 21, minute: 59 },
        청명: { month: 4, day: 5, hour: 2, minute: 40 },
        입하: { month: 5, day: 5, hour: 19, minute: 49 },
        망종: { month: 6, day: 5, hour: 23, minute: 48 },
        소서: { month: 7, day: 7, hour: 9, minute: 57 },
        입추: { month: 8, day: 7, hour: 19, minute: 43 },
        백로: { month: 9, day: 7, hour: 22, minute: 41 },
        한로: { month: 10, day: 8, hour: 14, minute: 29 },
        입동: { month: 11, day: 7, hour: 17, minute: 52 },
        대설: { month: 12, day: 7, hour: 10, minute: 52 },
        소한: { month: 1, day: 5, hour: 16, minute: 23 },
    },
};

export interface SolarTermDate {
    name: string;
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    date: Date;
    branch: string;  // 해당 월의 지지
}

/**
 * 특정 연도의 모든 절입일 반환
 */
export function getYearlySolarTerms(year: number): SolarTermDate[] {
    const terms: SolarTermDate[] = [];
    
    for (const name of JEOL_NAMES) {
        const termInfo = SOLAR_TERMS[name];
        const preciseData = PRECISE_SOLAR_TERMS[year]?.[name];
        
        let month: number, day: number, hour: number, minute: number;
        
        if (preciseData) {
            // 정밀 데이터 있음
            month = preciseData.month;
            day = preciseData.day;
            hour = preciseData.hour;
            minute = preciseData.minute;
        } else {
            // 평균치 사용
            month = termInfo.avgMonth;
            day = termInfo.avgDay;
            hour = 12;
            minute = 0;
        }
        
        // 소한은 다음 해 1월이므로 연도 조정
        const actualYear = name === '소한' && month === 1 ? year + 1 : year;
        
        terms.push({
            name,
            year: actualYear,
            month,
            day,
            hour,
            minute,
            date: new Date(actualYear, month - 1, day, hour, minute),
            branch: termInfo.branch
        });
    }
    
    // 날짜순 정렬
    return terms.sort((a, b) => a.date.getTime() - b.date.getTime());
}

/**
 * 특정 날짜가 속한 절기월 반환
 * @param date 확인할 날짜
 * @returns 해당 절기월의 지지와 절입 정보
 */
export function getSolarTermMonth(date: Date): { branch: string; termName: string; termDate: Date } {
    const year = date.getFullYear();
    
    // 해당 연도와 이전 연도의 절입일을 모두 확인
    const currentYearTerms = getYearlySolarTerms(year);
    const prevYearTerms = getYearlySolarTerms(year - 1);
    const allTerms = [...prevYearTerms, ...currentYearTerms].sort((a, b) => a.date.getTime() - b.date.getTime());
    
    // 해당 날짜 직전의 절입일 찾기
    let currentTerm: SolarTermDate | null = null;
    
    for (let i = allTerms.length - 1; i >= 0; i--) {
        if (allTerms[i].date <= date) {
            currentTerm = allTerms[i];
            break;
        }
    }
    
    if (!currentTerm) {
        // 기본값 반환 (가장 이른 절기)
        currentTerm = allTerms[0];
    }
    
    return {
        branch: currentTerm.branch,
        termName: currentTerm.name,
        termDate: currentTerm.date
    };
}

/**
 * 특정 날짜 이후의 다음 절입일 반환
 */
export function getNextSolarTerm(date: Date): SolarTermDate | null {
    const year = date.getFullYear();
    const currentYearTerms = getYearlySolarTerms(year);
    const nextYearTerms = getYearlySolarTerms(year + 1);
    const allTerms = [...currentYearTerms, ...nextYearTerms];
    
    for (const term of allTerms) {
        if (term.date > date) {
            return term;
        }
    }
    
    return null;
}

/**
 * 특정 날짜 이전의 직전 절입일 반환
 */
export function getPrevSolarTerm(date: Date): SolarTermDate | null {
    const year = date.getFullYear();
    const currentYearTerms = getYearlySolarTerms(year);
    const prevYearTerms = getYearlySolarTerms(year - 1);
    const allTerms = [...prevYearTerms, ...currentYearTerms].sort((a, b) => a.date.getTime() - b.date.getTime());
    
    for (let i = allTerms.length - 1; i >= 0; i--) {
        if (allTerms[i].date < date) {
            return allTerms[i];
        }
    }
    
    return null;
}

/**
 * 두 날짜 사이의 일수 계산
 */
export function getDaysBetween(date1: Date, date2: Date): number {
    const msPerDay = 24 * 60 * 60 * 1000;
    return Math.abs(Math.floor((date2.getTime() - date1.getTime()) / msPerDay));
}

/**
 * 대운 시작 나이 정밀 계산
 * @param birthDate 생년월일시
 * @param isForward 순행 여부 (남자양년/여자음년 = 순행)
 * @returns 대운 시작 나이 (소수점 포함)
 */
export function calculateDaewoonStartAge(birthDate: Date, isForward: boolean): { years: number; months: number; startAge: number } {
    let targetTerm: SolarTermDate | null;
    
    if (isForward) {
        // 순행: 생일 → 다음 절입일
        targetTerm = getNextSolarTerm(birthDate);
    } else {
        // 역행: 생일 → 이전 절입일
        targetTerm = getPrevSolarTerm(birthDate);
    }
    
    if (!targetTerm) {
        return { years: 3, months: 0, startAge: 3 }; // 기본값
    }
    
    const days = getDaysBetween(birthDate, targetTerm.date);
    
    // 3일 = 1년, 1일 = 4개월
    const years = Math.floor(days / 3);
    const remainingDays = days % 3;
    const months = remainingDays * 4;
    
    const startAge = Math.max(1, years + (months / 12));
    
    return { years, months, startAge: Math.round(startAge) };
}
