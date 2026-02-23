/**
 * solarTermsAstro.ts - Astronomia 기반 정밀 절입일 계산 모듈
 * 
 * VSOP87 천문 알고리즘을 사용하여 24절기의 정확한 시각을 계산합니다.
 * 기존 solarTerms.ts를 대체하여 1900~2100년 전체에서 ±1시간 정밀도를 제공합니다.
 * 
 * @module solarTermsAstro
 */

// @ts-ignore - astronomia 라이브러리에 타입 정의 없음
import * as solar from 'astronomia/solar';
// @ts-ignore
import * as julian from 'astronomia/julian';
// @ts-ignore
import { Planet } from 'astronomia/planetposition';
// @ts-ignore
import vsop87Bearth from 'astronomia/data/vsop87Bearth';

// ===== 지구 VSOP87 행성 객체 (싱글톤) =====
const earth = new Planet(vsop87Bearth);

// ===== 상수 =====
const D2R = Math.PI / 180;

/**
 * 24절기 중 12절(節) 정보
 * 사주에서 월주(月柱)는 이 12절 기준으로 변경됨
 */
export const SOLAR_TERMS: Record<string, { 
    longitude: number;  // 태양 황경 (도)
    avgMonth: number;   // 대략적인 양력 월
    branch: string;     // 해당 월의 지지
    sajuMonth: number;  // 사주 월 (1=인월, 2=묘월, ...)
}> = {
    '입춘': { longitude: 315, avgMonth: 2, branch: '인', sajuMonth: 1 },   // 寅月 시작
    '경칩': { longitude: 345, avgMonth: 3, branch: '묘', sajuMonth: 2 },   // 卯月 시작
    '청명': { longitude: 15, avgMonth: 4, branch: '진', sajuMonth: 3 },    // 辰月 시작
    '입하': { longitude: 45, avgMonth: 5, branch: '사', sajuMonth: 4 },    // 巳月 시작
    '망종': { longitude: 75, avgMonth: 6, branch: '오', sajuMonth: 5 },    // 午月 시작
    '소서': { longitude: 105, avgMonth: 7, branch: '미', sajuMonth: 6 },   // 未月 시작
    '입추': { longitude: 135, avgMonth: 8, branch: '신', sajuMonth: 7 },   // 申月 시작
    '백로': { longitude: 165, avgMonth: 9, branch: '유', sajuMonth: 8 },   // 酉月 시작
    '한로': { longitude: 195, avgMonth: 10, branch: '술', sajuMonth: 9 },  // 戌月 시작
    '입동': { longitude: 225, avgMonth: 11, branch: '해', sajuMonth: 10 }, // 亥月 시작
    '대설': { longitude: 255, avgMonth: 12, branch: '자', sajuMonth: 11 }, // 子月 시작
    '소한': { longitude: 285, avgMonth: 1, branch: '축', sajuMonth: 12 },  // 丑月 시작
};

// 절기 이름 배열 (절입일 순서: 입춘부터 시작)
export const JEOL_NAMES = [
    '입춘', '경칩', '청명', '입하', '망종', '소서',
    '입추', '백로', '한로', '입동', '대설', '소한'
] as const;

/**
 * 절입일 계산 결과 인터페이스
 */
export interface SolarTermResult {
    name: string;           // 절기명
    year: number;           // 연도
    date: Date;             // 절입 시각 (UTC)
    dateKST: Date;          // 절입 시각 (KST)
    solarLongitude: number; // 태양 황경 (도)
    branch: string;         // 해당 월의 지지
    sajuMonth: number;      // 사주 월 (1-12)
}

// ===== 내부 유틸리티 함수 =====

/**
 * Date 객체를 Julian Date로 변환 (UTC 기준)
 */
function dateToJD(date: Date): number {
    return julian.CalendarGregorianToJD(
        date.getUTCFullYear(),
        date.getUTCMonth() + 1,
        date.getUTCDate() + 
            date.getUTCHours() / 24 + 
            date.getUTCMinutes() / 1440 + 
            date.getUTCSeconds() / 86400
    );
}

/**
 * Julian Date를 Date 객체로 변환 (UTC)
 */
function jdToDateUTC(jd: number): Date {
    const cal = julian.JDToCalendar(jd);
    const y = Math.floor(cal.year);
    const m = Math.floor(cal.month) - 1;
    const dayFrac = cal.day;
    const d = Math.floor(dayFrac);
    const hourFrac = (dayFrac - d) * 24;
    const h = Math.floor(hourFrac);
    const minFrac = (hourFrac - h) * 60;
    const min = Math.floor(minFrac);
    const sec = Math.floor((minFrac - min) * 60);
    
    return new Date(Date.UTC(y, m, d, h, min, sec));
}

/**
 * VSOP87을 사용하여 태양 황경 계산 (도 단위, 0-360)
 */
function getSolarLongitudeVSOP87(jd: number): number {
    const result = solar.apparentVSOP87(earth, jd);
    let lonDeg = result.lon * 180 / Math.PI;
    lonDeg = ((lonDeg % 360) + 360) % 360;
    return lonDeg;
}

/**
 * 이분법으로 태양 황경이 목표 각도가 되는 JD 찾기
 * @param year 연도
 * @param month 대략적인 월 (탐색 범위 결정용)
 * @param targetLongitude 목표 태양 황경 (도)
 * @returns Julian Date
 */
function findSolarTermJD(year: number, month: number, targetLongitude: number): number {
    // 탐색 범위: 해당 월 1일 ~ 다음 달 15일
    let startDate: Date;
    let endDate: Date;
    
    if (month === 1) {
        // 1월 절기(소한)는 해당 연도 1월
        startDate = new Date(Date.UTC(year, 0, 1));
        endDate = new Date(Date.UTC(year, 1, 15));
    } else {
        startDate = new Date(Date.UTC(year, month - 1, 1));
        endDate = new Date(Date.UTC(year, month, 15));
    }
    
    let jd1 = dateToJD(startDate);
    let jd2 = dateToJD(endDate);
    
    // 이분법 (정밀도: 0.1분 = 0.1/1440일 ≈ 6초)
    const precision = 0.1 / 1440;
    
    while (jd2 - jd1 > precision) {
        const jdMid = (jd1 + jd2) / 2;
        const lonMid = getSolarLongitudeVSOP87(jdMid);
        
        // 황경 차이 계산 (360° 경계 고려)
        let diff = lonMid - targetLongitude;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        
        if (diff < 0) {
            jd1 = jdMid;
        } else {
            jd2 = jdMid;
        }
    }
    
    return (jd1 + jd2) / 2;
}

// ===== 공개 API =====

/**
 * 특정 연도의 모든 절입일 계산
 * @param year 연도 (1900-2100)
 * @returns 12개 절입일 정보 배열 (입춘부터 소한까지)
 */
export function calculateYearlySolarTerms(year: number): SolarTermResult[] {
    const results: SolarTermResult[] = [];
    
    for (const name of JEOL_NAMES) {
        const termInfo = SOLAR_TERMS[name];
        
        // 소한은 다음 해 1월이므로 연도 조정
        const targetYear = (name === '소한') ? year + 1 : year;
        
        const jd = findSolarTermJD(targetYear, termInfo.avgMonth, termInfo.longitude);
        const dateUTC = jdToDateUTC(jd);
        const dateKST = new Date(dateUTC.getTime() + 9 * 60 * 60 * 1000);
        
        results.push({
            name,
            year: targetYear,
            date: dateUTC,
            dateKST,
            solarLongitude: termInfo.longitude,
            branch: termInfo.branch,
            sajuMonth: termInfo.sajuMonth,
        });
    }
    
    return results;
}

/**
 * 특정 날짜가 속한 절기월 반환
 * @param date 확인할 날짜
 * @returns 해당 절기월의 정보
 */
export function getSolarTermMonth(date: Date): {
    branch: string;
    termName: string;
    termDate: Date;
    sajuMonth: number;
} {
    const year = date.getFullYear();
    
    // 해당 연도와 이전 연도의 절입일을 모두 확인
    const currentYearTerms = calculateYearlySolarTerms(year);
    const prevYearTerms = calculateYearlySolarTerms(year - 1);
    const allTerms = [...prevYearTerms, ...currentYearTerms].sort(
        (a, b) => a.date.getTime() - b.date.getTime()
    );
    
    // 해당 날짜 직전의 절입일 찾기
    let currentTerm: SolarTermResult | null = null;
    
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
        termDate: currentTerm.date,
        sajuMonth: currentTerm.sajuMonth,
    };
}

/**
 * 다음 절입일 반환
 * @param date 기준 날짜
 * @returns 다음 절입일 정보 또는 null
 */
export function getNextSolarTerm(date: Date): SolarTermResult | null {
    const year = date.getFullYear();
    const currentYearTerms = calculateYearlySolarTerms(year);
    const nextYearTerms = calculateYearlySolarTerms(year + 1);
    const allTerms = [...currentYearTerms, ...nextYearTerms];
    
    for (const term of allTerms) {
        if (term.date > date) {
            return term;
        }
    }
    
    return null;
}

/**
 * 이전 절입일 반환
 * @param date 기준 날짜
 * @returns 이전 절입일 정보 또는 null
 */
export function getPrevSolarTerm(date: Date): SolarTermResult | null {
    const year = date.getFullYear();
    const currentYearTerms = calculateYearlySolarTerms(year);
    const prevYearTerms = calculateYearlySolarTerms(year - 1);
    const allTerms = [...prevYearTerms, ...currentYearTerms].sort(
        (a, b) => a.date.getTime() - b.date.getTime()
    );
    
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
 * 정밀 대운수 계산 결과 인터페이스
 */
export interface PrecisionDaewoonAge {
    years: number;              // 정수 년
    months: number;             // 나머지 개월
    startAge: number;           // 반올림된 시작 나이
    precisionAge: number;       // 소수점 정밀 대운수 (예: 9.2)
    transitionDate: string;     // 첫 대운 교체 날짜 (YYYY-MM-DD)
    isTransitionPeriod: boolean; // 현재 교운기 여부 (대운 교체 전후 1년)
    daysToPrevTerm: number;     // 이전 절입일까지 일수
    daysToNextTerm: number;     // 다음 절입일까지 일수
}

/**
 * 대운 시작 나이 정밀 계산
 * @param birthDate 생년월일시
 * @param isForward 순행 여부 (남자양년/여자음년 = 순행)
 * @returns 대운 시작 나이 정보 (정밀 버전)
 */
export function calculateDaewoonStartAge(
    birthDate: Date, 
    isForward: boolean
): PrecisionDaewoonAge {
    const nextTerm = getNextSolarTerm(birthDate);
    const prevTerm = getPrevSolarTerm(birthDate);
    
    let targetTerm: SolarTermResult | null;
    
    if (isForward) {
        targetTerm = nextTerm;
    } else {
        targetTerm = prevTerm;
    }
    
    if (!targetTerm) {
        return { 
            years: 3, 
            months: 0, 
            startAge: 3,
            precisionAge: 3.0,
            transitionDate: '',
            isTransitionPeriod: false,
            daysToPrevTerm: 0,
            daysToNextTerm: 0
        };
    }
    
    const days = getDaysBetween(birthDate, targetTerm.date);
    
    // 3일 = 1년, 1일 = 4개월
    const years = Math.floor(days / 3);
    const remainingDays = days % 3;
    const months = remainingDays * 4;
    
    // 소수점 정밀 대운수: days / 3 (소수점 첫째자리까지)
    const precisionAge = Math.round((days / 3) * 10) / 10;
    const startAge = Math.max(1, Math.round(precisionAge));
    
    // 첫 대운 교체 날짜 계산: 생일 + (startAge * 1년)
    // 실제로는 생년월일 기준으로 대운 시작 나이에 해당하는 날짜
    const transitionDate = new Date(birthDate);
    transitionDate.setFullYear(transitionDate.getFullYear() + startAge);
    const transitionDateStr = transitionDate.toISOString().split('T')[0];
    
    // 교운기 감지: 현재 날짜가 대운 교체 날짜 전후 1년인지
    const now = new Date();
    const oneYearBefore = new Date(transitionDate);
    oneYearBefore.setFullYear(oneYearBefore.getFullYear() - 1);
    const oneYearAfter = new Date(transitionDate);
    oneYearAfter.setFullYear(oneYearAfter.getFullYear() + 1);
    
    const isTransitionPeriod = now >= oneYearBefore && now <= oneYearAfter;
    
    // 절입일까지 일수
    const daysToPrevTerm = prevTerm ? getDaysBetween(birthDate, prevTerm.date) : 0;
    const daysToNextTerm = nextTerm ? getDaysBetween(birthDate, nextTerm.date) : 0;
    
    return { 
        years, 
        months, 
        startAge,
        precisionAge,
        transitionDate: transitionDateStr,
        isTransitionPeriod,
        daysToPrevTerm,
        daysToNextTerm
    };
}

/**
 * 모든 대운 교체 날짜 계산
 * @param birthDate 생년월일
 * @param startAge 대운 시작 나이
 * @param count 대운 개수 (기본 10개)
 * @returns 대운 교체 날짜 배열
 */
export function calculateDaewoonTransitionDates(
    birthDate: Date,
    startAge: number,
    count: number = 10
): { age: number; transitionDate: string; isTransitionPeriod: boolean }[] {
    const results = [];
    const now = new Date();
    
    for (let i = 0; i < count; i++) {
        const age = startAge + (i * 10);
        const transitionDate = new Date(birthDate);
        transitionDate.setFullYear(transitionDate.getFullYear() + age);
        
        // 교운기 체크 (전후 1년)
        const oneYearBefore = new Date(transitionDate);
        oneYearBefore.setFullYear(oneYearBefore.getFullYear() - 1);
        const oneYearAfter = new Date(transitionDate);
        oneYearAfter.setFullYear(oneYearAfter.getFullYear() + 1);
        
        results.push({
            age,
            transitionDate: transitionDate.toISOString().split('T')[0],
            isTransitionPeriod: now >= oneYearBefore && now <= oneYearAfter
        });
    }
    
    return results;
}

