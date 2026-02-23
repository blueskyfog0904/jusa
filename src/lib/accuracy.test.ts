/**
 * 만세력 정확도 검증 테스트
 * 
 * 기준 데이터: 김광현 (1985년 09월 04일 양력 20:00)
 * 비교 대상: 다른 만세력 앱의 결과
 */

import { ManseManager, STEM_INFO, BRANCH_INFO } from './manse';
import { getSolarTermMonth, getNextSolarTerm, getPrevSolarTerm, calculateDaewoonStartAge } from './solarTermsAstro';
import { getJijanggan, JIJANGGAN_TABLE } from './jijanggan';

console.log('=================================================');
console.log('🔍 만세력 정확도 검증: 김광현 (1985-09-04 20:00)');
console.log('=================================================\n');

// 생년월일시
const birthDate = new Date(1985, 8, 4, 20, 0);  // 1985년 9월 4일 20시
const gender = 'male';

const manager = new ManseManager();
const saju = manager.calculate(birthDate, gender);
const daewoon = manager.calculateDaewoon(birthDate, gender, saju.month, saju.day.gan, saju.year.gan);

// ===== 1. 기본 명조 (원국 8글자) =====
console.log('📌 1. 사주 원국 8글자\n');

console.log('              년주      월주      일주      시주');
console.log('              ----      ----      ----      ----');
console.log(`천간(상)      ${saju.year.gan}        ${saju.month.gan}        ${saju.day.gan}        ${saju.hour.gan}`);
console.log(`지지(하)      ${saju.year.ji}        ${saju.month.ji}        ${saju.day.ji}        ${saju.hour.ji}`);

// 참조앱 데이터와 비교
const refData = {
    year: { gan: '을', ji: '축' },
    month: { gan: '갑', ji: '신' },
    day: { gan: '병', ji: '오' },
    hour: { gan: '무', ji: '술' }
};

console.log('\n[비교 검증]');
const yearMatch = saju.year.gan === refData.year.gan && saju.year.ji === refData.year.ji;
const monthMatch = saju.month.gan === refData.month.gan && saju.month.ji === refData.month.ji;
const dayMatch = saju.day.gan === refData.day.gan && saju.day.ji === refData.day.ji;
const hourMatch = saju.hour.gan === refData.hour.gan && saju.hour.ji === refData.hour.ji;

console.log(`년주: 우리=${saju.year.gan}${saju.year.ji}, 참조=${refData.year.gan}${refData.year.ji} → ${yearMatch ? '✅ 일치' : '❌ 불일치'}`);
console.log(`월주: 우리=${saju.month.gan}${saju.month.ji}, 참조=${refData.month.gan}${refData.month.ji} → ${monthMatch ? '✅ 일치' : '❌ 불일치'}`);
console.log(`일주: 우리=${saju.day.gan}${saju.day.ji}, 참조=${refData.day.gan}${refData.day.ji} → ${dayMatch ? '✅ 일치' : '❌ 불일치'}`);
console.log(`시주: 우리=${saju.hour.gan}${saju.hour.ji}, 참조=${refData.hour.gan}${refData.hour.ji} → ${hourMatch ? '✅ 일치' : '❌ 불일치'}`);

// ===== 2. 십신(육친) 표기 =====
console.log('\n📌 2. 십신(육친) - 일간 기준');
console.log(`년간 십신: ${saju.year.tenGod}`);
console.log(`월간 십신: ${saju.month.tenGod}`);
console.log(`시간 십신: ${saju.hour.tenGod}`);

// 참조앱: 년-정인, 월-편인, 일-(일간), 시-식신
const refTenGod = {
    year: '정인',
    month: '편인',
    hour: '식신'
};

console.log('\n[참조앱 십신 비교]');
console.log(`년간: 우리=${saju.year.tenGod}, 참조=${refTenGod.year} → ${saju.year.tenGod === refTenGod.year ? '✅' : '❌'}`);
console.log(`월간: 우리=${saju.month.tenGod}, 참조=${refTenGod.month} → ${saju.month.tenGod === refTenGod.month ? '✅' : '❌'}`);
console.log(`시간: 우리=${saju.hour.tenGod}, 참조=${refTenGod.hour} → ${saju.hour.tenGod === refTenGod.hour ? '✅' : '❌'}`);

// ===== 3. 지장간 =====
console.log('\n📌 3. 지장간(支藏干)\n');

const branches = [saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji];
const branchNames = ['년지', '월지', '일지', '시지'];

for (let i = 0; i < branches.length; i++) {
    const jijanggan = getJijanggan(branches[i]);
    const jjgStems = jijanggan.all.join(', ');
    console.log(`${branchNames[i]}(${branches[i]}): ${jjgStems}`);
}

// 참조앱 지장간 데이터
console.log('\n[참조앱 지장간 비교]');
const refJijanggan: Record<string, string[]> = {
    '축': ['기', '계', '신'],  // 년지 (본기-중기-여기)
    '신': ['경', '임', '무'],  // 월지
    '오': ['정', '기'],        // 일지
    '술': ['무', '신', '정']   // 시지
};

for (let i = 0; i < branches.length; i++) {
    const jijanggan = getJijanggan(branches[i]);
    const ourStems = jijanggan.all;
    const refStems = refJijanggan[branches[i]];
    const match = JSON.stringify(ourStems.sort()) === JSON.stringify(refStems?.sort());
    console.log(`${branches[i]}: 우리=${ourStems.join('/')}, 참조=${refStems?.join('/')} → ${match ? '✅' : '⚠️ 확인필요'}`);
}

// ===== 4. 대운 =====
console.log('\n📌 4. 대운(大運)\n');
console.log(`시작 나이: ${daewoon.startAge}세`);
console.log(`방향: ${daewoon.direction}`);
console.log('\n대운 목록:');

// 참조앱 대운 (역행, 9세 시작)
const refDaewoon = {
    startAge: 9,
    direction: '역행',
    pillars: ['계미', '임오', '신사', '경진', '기묘', '무인', '정축', '병자', '을해', '갑술']
};

console.log(`참조앱: ${refDaewoon.direction}, ${refDaewoon.startAge}세 시작`);
console.log(`우리: ${daewoon.direction}, ${daewoon.startAge}세 시작`);

const dirMatch = daewoon.direction === refDaewoon.direction;
const ageMatch = daewoon.startAge === refDaewoon.startAge;
console.log(`방향 일치: ${dirMatch ? '✅' : '❌'}`);
console.log(`시작나이 일치: ${ageMatch ? '✅' : '❌'}`);

console.log('\n대운 기둥 비교:');
for (let i = 0; i < Math.min(daewoon.pillars.length, refDaewoon.pillars.length); i++) {
    const our = `${daewoon.pillars[i].gan}${daewoon.pillars[i].ji}`;
    const ref = refDaewoon.pillars[i];
    const match = our === ref;
    console.log(`${i+1}대운: 우리=${our}, 참조=${ref} → ${match ? '✅' : '❌'}`);
}

// ===== 5. 오행 분석 =====
console.log('\n📌 5. 오행 분석\n');

const elements: Record<string, number> = { Wood: 0, Fire: 0, Earth: 0, Metal: 0, Water: 0 };

// 천간 오행
[saju.year.gan, saju.month.gan, saju.day.gan, saju.hour.gan].forEach(gan => {
    const info = STEM_INFO[gan];
    if (info) elements[info.element]++;
});

// 지지 오행
[saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji].forEach(ji => {
    const info = BRANCH_INFO[ji];
    if (info) elements[info.element]++;
});

console.log(`목(木): ${elements.Wood}`);
console.log(`화(火): ${elements.Fire}`);
console.log(`토(土): ${elements.Earth}`);
console.log(`금(金): ${elements.Metal}`);
console.log(`수(水): ${elements.Water}`);

// 참조앱: 목2, 화2, 토3, 금1, 수0
const refElements = { Wood: 2, Fire: 2, Earth: 3, Metal: 1, Water: 0 };
console.log('\n[참조앱 비교]');
console.log(`목: 우리=${elements.Wood}, 참조=${refElements.Wood} → ${elements.Wood === refElements.Wood ? '✅' : '❌'}`);
console.log(`화: 우리=${elements.Fire}, 참조=${refElements.Fire} → ${elements.Fire === refElements.Fire ? '✅' : '❌'}`);
console.log(`토: 우리=${elements.Earth}, 참조=${refElements.Earth} → ${elements.Earth === refElements.Earth ? '✅' : '❌'}`);
console.log(`금: 우리=${elements.Metal}, 참조=${refElements.Metal} → ${elements.Metal === refElements.Metal ? '✅' : '❌'}`);
console.log(`수: 우리=${elements.Water}, 참조=${refElements.Water} → ${elements.Water === refElements.Water ? '✅' : '❌'}`);

// ===== 최종 요약 =====
console.log('\n=================================================');
console.log('📊 검증 요약');
console.log('=================================================');

const allPillarMatch = yearMatch && monthMatch && dayMatch && hourMatch;
console.log(`사주 8글자: ${allPillarMatch ? '✅ 모두 일치' : '❌ 불일치 있음'}`);
console.log(`대운 방향: ${dirMatch ? '✅ 일치' : '❌ 불일치'}`);
console.log(`대운 시작나이: ${ageMatch ? '✅ 일치' : '❌ 불일치'}`);

const elementsMatch = Object.keys(elements).every(k => elements[k] === refElements[k as keyof typeof refElements]);
console.log(`오행 분포: ${elementsMatch ? '✅ 일치' : '❌ 불일치'}`);
console.log('=================================================');
