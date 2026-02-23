/**
 * 고급 사주 분석 기능 통합 테스트
 * 
 * 김광현 (1985-09-04 20:00) 사주로 12운성, 공망, 신살 검증
 */

import { ManseManager } from './manse';
import { getTwelveLuckStar, getFullLuckStars, LUCK_STAR_DESCRIPTIONS } from './twelveLuckStars';
import { calculateGongmang, analyzeGongmang } from './gongmang';
import { detectAllSinsal } from './sinsal';
import { isInSummerTime, correctBirthTime, getTimeCorrectionInfo } from './timeCorrection';

console.log('=================================================');
console.log('🧪 고급 사주 분석 기능 통합 테스트');
console.log('=================================================\n');

// 김광현 사주
const birthDate = new Date(1985, 8, 4, 20, 0);
const manager = new ManseManager();
const saju = manager.calculate(birthDate, 'male');

console.log(`📋 기본 정보: 1985-09-04 20:00 남자`);
console.log(`사주: ${saju.year.gan}${saju.year.ji} ${saju.month.gan}${saju.month.ji} ${saju.day.gan}${saju.day.ji} ${saju.hour.gan}${saju.hour.ji}\n`);

// ===== 1. 12운성 테스트 =====
console.log('📌 1. 12운성 (일간 병화 기준)\n');

const luckStars = getFullLuckStars(saju);
console.log(`년지(축): ${luckStars.year} - ${LUCK_STAR_DESCRIPTIONS[luckStars.year]}`);
console.log(`월지(신): ${luckStars.month} - ${LUCK_STAR_DESCRIPTIONS[luckStars.month]}`);
console.log(`일지(오): ${luckStars.day} - ${LUCK_STAR_DESCRIPTIONS[luckStars.day]}`);
console.log(`시지(술): ${luckStars.hour} - ${LUCK_STAR_DESCRIPTIONS[luckStars.hour]}`);

// 참조앱 데이터와 비교
// 병화 기준: 인-장생, 묘-목욕, 진-관대, 사-건록, 오-제왕, 미-쇠, 신-병, 유-사, 술-묘, 해-절, 자-태, 축-양
const expected12 = { year: '양', month: '병', day: '제왕', hour: '묘' };
console.log('\n[참조 비교]');
console.log(`년지: 계산=${luckStars.year}, 예상=${expected12.year} → ${luckStars.year === expected12.year ? '✅' : '❌'}`);
console.log(`월지: 계산=${luckStars.month}, 예상=${expected12.month} → ${luckStars.month === expected12.month ? '✅' : '❌'}`);
console.log(`일지: 계산=${luckStars.day}, 예상=${expected12.day} → ${luckStars.day === expected12.day ? '✅' : '❌'}`);
console.log(`시지: 계산=${luckStars.hour}, 예상=${expected12.hour} → ${luckStars.hour === expected12.hour ? '✅' : '❌'}`);

// ===== 2. 공망 테스트 =====
console.log('\n📌 2. 공망 (일주 병오 기준)\n');

const gongmang = analyzeGongmang(saju.day, saju.year.ji, saju.month.ji, saju.hour.ji);
console.log(`공망 지지: ${gongmang.branches.join(', ')}`);
console.log(`년지 공망: ${gongmang.yearGongmang ? '예' : '아니오'}`);
console.log(`월지 공망: ${gongmang.monthGongmang ? '예' : '아니오'}`);
console.log(`시지 공망: ${gongmang.hourGongmang ? '예' : '아니오'}`);

// 병(2)+오(6) = 8, 갑자순에서 8번째 = 갑자~계유 범위 (0-9), 공망=술,해
// 아니, 60갑자에서 병오는 인덱스 42 (갑자=0부터 세면)
// 42 / 10 = 4 → 갑진순(인덱스4) → 공망 = 인, 묘
const expectedGongmang = ['인', '묘'];
console.log(`\n[참조 비교]`);
console.log(`계산: ${gongmang.branches.join(', ')}, 예상: ${expectedGongmang.join(', ')} → ${gongmang.branches.join() === expectedGongmang.join() ? '✅' : '❌'}`);

// ===== 3. 신살 테스트 =====
console.log('\n📌 3. 신살 검출\n');

const sinsals = detectAllSinsal(saju);

if (sinsals.length === 0) {
    console.log('검출된 신살 없음');
} else {
    for (const sal of sinsals) {
        console.log(`${sal.name}: ${sal.positions.join(', ')}에서 발견`);
        console.log(`   → ${sal.description}`);
    }
}

// 참조앱 데이터
// 화개살: 축→술 (년지 축은 사유축 삼합, 화개=축) - 년지 자체가 화개? 아니, 축띠→축이 화개
// 괴강살: 무술일주가 괴강 (김광현은 병오일주이므로 괴강 아님)
console.log('\n[참조앱 신살 목록]');
console.log('예상: 화개살(년지), 해중금(?)');
console.log('참고: 괴강살은 경진/경술/임진/무술 일주만 해당');

// ===== 4. 시간 보정 테스트 =====
console.log('\n📌 4. 시간 보정 기능\n');

// 썸머타임 테스트 (1988년 6월 출생자)
const summerBirth = new Date(1988, 5, 15, 10, 0);
console.log(`1988-06-15 10:00 썸머타임 해당: ${isInSummerTime(summerBirth) ? '예 ✅' : '아니오'}`);

// 보정 적용
const corrected = correctBirthTime(summerBirth, { summerTimeCorrection: true });
console.log(`썸머타임 보정 후: ${corrected.getHours()}:00 (원래: 10:00, 보정: 09:00 예상)`);

// 야자시 테스트
console.log('\n야자시 안내:');
const nightBirth = new Date(1985, 8, 4, 23, 30);
const infos = getTimeCorrectionInfo(nightBirth, { nightRatHour: 'yajashi' });
infos.forEach(info => console.log(`   ${info}`));

// ===== 최종 요약 =====
console.log('\n=================================================');
console.log('📊 테스트 요약');
console.log('=================================================');
console.log('12운성: 4개 위치 계산 완료');
console.log('공망: 지지 2개 계산 완료');
console.log(`신살: ${sinsals.length}개 검출`);
console.log('시간 보정: 썸머타임/야자시 기능 확인');
console.log('=================================================');
