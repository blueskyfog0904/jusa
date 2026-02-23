/**
 * Astronomia 라이브러리 테스트 스크립트 v3
 * 
 * 목적: solar.apparentVSOP87() + 이분법으로 정밀 절입일 계산
 * 검증 기준: 한국천문연구원(KASI) 공식 절입일 데이터
 * 
 * 사용법: npx tsx astronomia_test.ts
 */

// @ts-nocheck
import * as solar from 'astronomia/solar';
import * as julian from 'astronomia/julian';
import * as base from 'astronomia/base';
import { Planet } from 'astronomia/planetposition';
import vsop87Bearth from 'astronomia/data/vsop87Bearth';

// ===== 지구 VSOP87 행성 객체 생성 =====
const earth = new Planet(vsop87Bearth);

const D2R = Math.PI / 180;

// ===== 24절기 태양 황경 정의 (도, 0-360) =====
const SOLAR_TERM_LONGITUDES: Record<string, { longitude: number; avgMonth: number; branch: string }> = {
    '입춘': { longitude: 315, avgMonth: 2, branch: '인' },   // 寅月 시작
    '경칩': { longitude: 345, avgMonth: 3, branch: '묘' },   // 卯月 시작
    '청명': { longitude: 15, avgMonth: 4, branch: '진' },    // 辰月 시작
    '입하': { longitude: 45, avgMonth: 5, branch: '사' },    // 巳月 시작
    '망종': { longitude: 75, avgMonth: 6, branch: '오' },    // 午月 시작
    '소서': { longitude: 105, avgMonth: 7, branch: '미' },   // 未月 시작
    '입추': { longitude: 135, avgMonth: 8, branch: '신' },   // 申月 시작
    '백로': { longitude: 165, avgMonth: 9, branch: '유' },   // 酉月 시작
    '한로': { longitude: 195, avgMonth: 10, branch: '술' },  // 戌月 시작
    '입동': { longitude: 225, avgMonth: 11, branch: '해' },  // 亥月 시작
    '대설': { longitude: 255, avgMonth: 12, branch: '자' },  // 子月 시작
    '소한': { longitude: 285, avgMonth: 1, branch: '축' },   // 丑月 시작 (다음해 1월)
};

// ===== KASI 공식 절입일 데이터 (검증용, KST) =====
const KASI_SOLAR_TERMS_2024: Record<string, { year: number; month: number; day: number; hour: number; minute: number }> = {
    '입춘': { year: 2024, month: 2, day: 4, hour: 16, minute: 27 },
    '경칩': { year: 2024, month: 3, day: 5, hour: 10, minute: 23 },
    '청명': { year: 2024, month: 4, day: 4, hour: 15, minute: 2 },
    '입하': { year: 2024, month: 5, day: 5, hour: 8, minute: 10 },
    '망종': { year: 2024, month: 6, day: 5, hour: 12, minute: 10 },
    '소서': { year: 2024, month: 7, day: 6, hour: 22, minute: 20 },
    '입추': { year: 2024, month: 8, day: 7, hour: 8, minute: 9 },
    '백로': { year: 2024, month: 9, day: 7, hour: 11, minute: 11 },
    '한로': { year: 2024, month: 10, day: 8, hour: 2, minute: 59 },
    '입동': { year: 2024, month: 11, day: 7, hour: 6, minute: 20 },
    '대설': { year: 2024, month: 12, day: 6, hour: 23, minute: 17 },
    '소한': { year: 2025, month: 1, day: 5, hour: 10, minute: 33 },  // 2025년!
};

// ===== 유틸리티 함수 =====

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
    // result.lon은 라디안
    let lonDeg = result.lon * 180 / Math.PI;
    lonDeg = ((lonDeg % 360) + 360) % 360;
    return lonDeg;
}

/**
 * 이분법으로 태양 황경이 목표 각도가 되는 JD 찾기
 */
function findSolarTermJD(year: number, month: number, targetLongitude: number): number {
    // 탐색 범위: 해당 월 1일 ~ 다음 달 15일
    let startDate: Date;
    let endDate: Date;
    
    if (month === 1) {
        // 1월 절기(소한)는 다음 해 1월
        startDate = new Date(Date.UTC(year, 0, 1));
        endDate = new Date(Date.UTC(year, 1, 15));
    } else {
        startDate = new Date(Date.UTC(year, month - 1, 1));
        endDate = new Date(Date.UTC(year, month, 15));
    }
    
    let jd1 = dateToJD(startDate);
    let jd2 = dateToJD(endDate);
    
    // 이분법 (정밀도: 0.1분 = 0.1/1440일)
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

// ===== 메인 테스트 =====

console.log('=================================================');
console.log('🔬 Astronomia VSOP87 + 이분법 정밀 절입일 계산');
console.log('=================================================\n');

// 1. 기본 테스트: 2024년 입춘 시점의 태양 황경
console.log('📌 테스트 0: 2024년 입춘 공식 시각의 태양 황경');
// KASI 입춘: 2024-02-04 16:27 KST = 07:27 UTC
const ipchun2024UTC = new Date(Date.UTC(2024, 1, 4, 7, 27, 0));
const jdIpchun = dateToJD(ipchun2024UTC);
const lonIpchun = getSolarLongitudeVSOP87(jdIpchun);
console.log(`   KASI 공식 시각: 2024-02-04 16:27 KST`);
console.log(`   계산된 태양 황경: ${lonIpchun.toFixed(4)}° (목표: 315°)`);
console.log(`   오차: ${(lonIpchun - 315).toFixed(4)}°`);
console.log(`   결과: ${Math.abs(lonIpchun - 315) < 0.01 ? '✅ 통과 (0.01° 이내)' : '⚠️ 오차 확인 필요'}\n`);

// 2. 정밀 절입일 계산 테스트
console.log('📌 테스트 1: 2024년 절입일 계산 vs KASI 공식 데이터\n');
console.log('| 절기 | KASI 공식 (KST) | 계산 결과 (KST) | 오차(분) | 결과 |');
console.log('|------|-----------------|-----------------|----------|------|');

let allPassed = true;
let totalError = 0;
let count = 0;

for (const [name, info] of Object.entries(SOLAR_TERM_LONGITUDES)) {
    const kasiData = KASI_SOLAR_TERMS_2024[name];
    if (!kasiData) continue;
    
    // 정밀 JD 계산
    const jd = findSolarTermJD(kasiData.year, kasiData.month, info.longitude);
    const calculatedUTC = jdToDateUTC(jd);
    
    // KASI 데이터 (KST → UTC로 변환해서 비교)
    const kasiDateUTC = new Date(Date.UTC(
        kasiData.year, 
        kasiData.month - 1, 
        kasiData.day, 
        kasiData.hour - 9,  // KST → UTC
        kasiData.minute
    ));
    
    // 오차 계산 (분) - 둘 다 UTC로 비교
    const diffMinutes = (calculatedUTC.getTime() - kasiDateUTC.getTime()) / 60000;  // 부호 유지
    const passed = Math.abs(diffMinutes) <= 2;  // ±2분 허용
    
    if (!passed) allPassed = false;
    totalError += Math.abs(diffMinutes);
    count++;
    
    // UTC 직접 표시 (디버그용)
    const kasiStrUTC = `${kasiDateUTC.getUTCMonth()+1}/${kasiDateUTC.getUTCDate()} ${kasiDateUTC.getUTCHours().toString().padStart(2,'0')}:${kasiDateUTC.getUTCMinutes().toString().padStart(2,'0')} UTC`;
    const calcStrUTC = `${calculatedUTC.getUTCMonth()+1}/${calculatedUTC.getUTCDate()} ${calculatedUTC.getUTCHours().toString().padStart(2,'0')}:${calculatedUTC.getUTCMinutes().toString().padStart(2,'0')} UTC`;
    
    // KST 표시: UTC + 9시간 후 getUTC* 메서드 사용
    const calculatedKST = new Date(calculatedUTC.getTime() + 9 * 60 * 60 * 1000);
    const kasiStr = `${kasiData.month}/${kasiData.day} ${kasiData.hour.toString().padStart(2, '0')}:${kasiData.minute.toString().padStart(2, '0')}`;
    const calcStr = `${calculatedKST.getUTCMonth() + 1}/${calculatedKST.getUTCDate()} ${calculatedKST.getUTCHours().toString().padStart(2, '0')}:${calculatedKST.getUTCMinutes().toString().padStart(2, '0')}`;
    
    console.log(`| ${name.padEnd(4)} | ${kasiStr.padEnd(15)} | ${calcStr.padEnd(15)} | ${diffMinutes.toFixed(1).padStart(8)} | ${passed ? '✅' : '❌'} |`);
    // 디버그: UTC 비교
    if (name === '입춘') {
        console.log(`  [DEBUG] KASI UTC: ${kasiStrUTC}`);
        console.log(`  [DEBUG] Calc UTC: ${calcStrUTC}`);
        console.log(`  [DEBUG] JD: ${jd.toFixed(6)}`);
    }
}

console.log('\n-------------------------------------------------');
console.log(`평균 오차: ${(totalError / count).toFixed(2)}분`);
console.log('=================================================');
console.log(allPassed ? '✅ 모든 테스트 통과! 정밀 계산 사용 가능' : '⚠️ 일부 테스트 실패. 추가 검토 필요');
console.log('=================================================');
