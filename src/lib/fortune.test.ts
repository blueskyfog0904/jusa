/**
 * 세운/월운 테스트
 */

import { calculateYearlyFortunes, calculateMonthlyFortunes, getYearGanji, getMonthGanji } from './fortune';

console.log('=================================================');
console.log('🧪 세운/월운 테스트');
console.log('=================================================\n');

// 김광현 (1985년생, 일간=병)
const birthYear = 1985;
const dayStem = '병';
const currentYear = 2024;

// ===== 1. 연도별 간지 테스트 =====
console.log('📌 1. 연도별 간지 검증\n');

const testYears = [1984, 2024, 2025, 2026];
for (const year of testYears) {
    const { gan, ji } = getYearGanji(year);
    console.log(`${year}년: ${gan}${ji}`);
}

// 2024년 = 갑진년 확인
const y2024 = getYearGanji(2024);
console.log(`\n2024년 검증: ${y2024.gan}${y2024.ji} (갑진 예상) → ${y2024.gan === '갑' && y2024.ji === '진' ? '✅' : '❌'}`);

// ===== 2. 월간 계산 테스트 (연두법) =====
console.log('\n📌 2. 월간 계산 (2024년 갑년)\n');

const yearGan = '갑';  // 2024년 = 갑진년
console.log('2024년(갑년) 월간: 갑/기년 → 병인월 시작');
for (let month = 1; month <= 12; month++) {
    const { gan, ji } = getMonthGanji(yearGan, month);
    console.log(`${month}월: ${gan}${ji}`);
}

// ===== 3. 세운 (10년) =====
console.log('\n📌 3. 세운 (2024년부터 10년)\n');

const yearlyFortunes = calculateYearlyFortunes(birthYear, dayStem, currentYear, 10);
console.log('| 연도 | 나이 | 간지 | 천간십성 | 지지십성 | 12운성 |');
console.log('|------|------|------|----------|----------|--------|');
for (const f of yearlyFortunes) {
    console.log(`| ${f.year} | ${f.koreanAge}세 | ${f.gan}${f.ji} | ${f.tenGod || '-'} | ${f.jiTenGod || '-'} | ${f.luckStar} |`);
}

// ===== 4. 월운 (2024년 12개월) =====
console.log('\n📌 4. 월운 (2024년 12개월)\n');

const monthlyFortunes = calculateMonthlyFortunes(2024, dayStem);
console.log('| 월 | 간지 | 천간십성 | 지지십성 | 12운성 |');
console.log('|----|------|----------|----------|--------|');
for (const f of monthlyFortunes) {
    console.log(`| ${f.month}월 | ${f.gan}${f.ji} | ${f.tenGod || '-'} | ${f.jiTenGod || '-'} | ${f.luckStar} |`);
}

console.log('\n=================================================');
console.log('✅ 세운/월운 테스트 완료');
console.log('=================================================');
