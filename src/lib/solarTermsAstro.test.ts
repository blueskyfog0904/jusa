/**
 * solarTermsAstro 모듈 테스트
 * 
 * 사용법: npx tsx src/lib/solarTermsAstro.test.ts
 */

import {
    calculateYearlySolarTerms,
    getSolarTermMonth,
    getNextSolarTerm,
    getPrevSolarTerm,
    calculateDaewoonStartAge,
    JEOL_NAMES,
} from './solarTermsAstro';

// KASI 공식 데이터 (2024년, KST)
const KASI_2024 = {
    '입춘': { month: 2, day: 4, hour: 16, minute: 27 },
    '경칩': { month: 3, day: 5, hour: 10, minute: 23 },
    '청명': { month: 4, day: 4, hour: 15, minute: 2 },
    '입하': { month: 5, day: 5, hour: 8, minute: 10 },
    '망종': { month: 6, day: 5, hour: 12, minute: 10 },
    '소서': { month: 7, day: 6, hour: 22, minute: 20 },
    '입추': { month: 8, day: 7, hour: 8, minute: 9 },
    '백로': { month: 9, day: 7, hour: 11, minute: 11 },
    '한로': { month: 10, day: 8, hour: 2, minute: 59 },
    '입동': { month: 11, day: 7, hour: 6, minute: 20 },
    '대설': { month: 12, day: 6, hour: 23, minute: 17 },
};

console.log('=================================================');
console.log('🧪 solarTermsAstro 모듈 테스트');
console.log('=================================================\n');

// 테스트 1: 2024년 절입일 계산
console.log('📌 테스트 1: 2024년 절입일 계산\n');
const terms2024 = calculateYearlySolarTerms(2024);

console.log('| 절기 | 계산 결과 (KST) | KASI 공식 | 날짜 일치 |');
console.log('|------|-----------------|-----------|-----------|');

let dateMatchCount = 0;
for (const term of terms2024) {
    const kst = term.dateKST;
    const kstStr = `${kst.getUTCMonth()+1}/${kst.getUTCDate()} ${kst.getUTCHours().toString().padStart(2,'0')}:${kst.getUTCMinutes().toString().padStart(2,'0')}`;
    
    const kasi = KASI_2024[term.name as keyof typeof KASI_2024];
    if (kasi) {
        const kasiStr = `${kasi.month}/${kasi.day} ${kasi.hour.toString().padStart(2,'0')}:${kasi.minute.toString().padStart(2,'0')}`;
        const dateMatch = kst.getUTCMonth()+1 === kasi.month && kst.getUTCDate() === kasi.day;
        if (dateMatch) dateMatchCount++;
        console.log(`| ${term.name.padEnd(4)} | ${kstStr.padEnd(15)} | ${kasiStr.padEnd(9)} | ${dateMatch ? '✅' : '❌'} |`);
    } else {
        console.log(`| ${term.name.padEnd(4)} | ${kstStr.padEnd(15)} | (2025년)  | - |`);
    }
}
console.log(`\n날짜 일치율: ${dateMatchCount}/11 (${(dateMatchCount/11*100).toFixed(0)}%)\n`);

// 테스트 2: getSolarTermMonth
console.log('📌 테스트 2: getSolarTermMonth (월주 판단)\n');

const testDates = [
    { date: new Date(2024, 1, 3, 12, 0), expected: '축', desc: '2024-02-03 (입춘 전)' },
    { date: new Date(2024, 1, 4, 20, 0), expected: '인', desc: '2024-02-04 20:00 (입춘 후)' },
    { date: new Date(2024, 5, 15, 12, 0), expected: '오', desc: '2024-06-15 (망종 후, 소서 전)' },
    { date: new Date(2024, 11, 7, 12, 0), expected: '자', desc: '2024-12-07 12:00 (대설 후)' },
];

for (const test of testDates) {
    const result = getSolarTermMonth(test.date);
    const passed = result.branch === test.expected;
    console.log(`${passed ? '✅' : '❌'} ${test.desc}`);
    console.log(`   기대: ${test.expected}월, 결과: ${result.branch}월 (${result.termName})`);
}

// 테스트 3: 대운 시작 나이 계산
console.log('\n📌 테스트 3: 대운 시작 나이 계산\n');

// 1985년 9월 4일 10:30 출생 남자 (양년 남자 = 순행)
const birthDate1 = new Date(1985, 8, 4, 10, 30);
const result1 = calculateDaewoonStartAge(birthDate1, true); // 순행
console.log(`1985-09-04 10:30 남자(양년, 순행): 대운 시작 ${result1.startAge}세`);

// 테스트 4: getNextSolarTerm / getPrevSolarTerm
console.log('\n📌 테스트 4: 다음/이전 절입일\n');

const testDate = new Date(2024, 5, 15); // 2024-06-15
const next = getNextSolarTerm(testDate);
const prev = getPrevSolarTerm(testDate);

console.log(`기준 날짜: 2024-06-15`);
console.log(`이전 절기: ${prev?.name} (${prev?.dateKST.getUTCMonth()+1}/${prev?.dateKST.getUTCDate()})`);
console.log(`다음 절기: ${next?.name} (${next?.dateKST.getUTCMonth()+1}/${next?.dateKST.getUTCDate()})`);

console.log('\n=================================================');
console.log('✅ 테스트 완료');
console.log('=================================================');
