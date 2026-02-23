/**
 * advancedAnalysis.test.ts - 고급 분석 모듈 테스트
 * 
 * npx ts-node src/lib/advancedAnalysis.test.ts
 */

import { analyzeRelations, getRelationsSummary } from './relations';
import { analyzeElements, getElementSummary } from './elements';
import { analyzeNapeum, getNapeum } from './napeum';

// 테스트 사주 데이터
const testSaju = {
    year: { gan: '갑', ji: '자' },
    month: { gan: '을', ji: '축' },
    day: { gan: '병', ji: '인' },
    hour: { gan: '정', ji: '묘' },
};

console.log('='.repeat(60));
console.log('고급 분석 모듈 테스트');
console.log('='.repeat(60));
console.log(`테스트 사주: ${testSaju.year.gan}${testSaju.year.ji} ${testSaju.month.gan}${testSaju.month.ji} ${testSaju.day.gan}${testSaju.day.ji} ${testSaju.hour.gan}${testSaju.hour.ji}`);
console.log('');

// 1. 합충형파해 테스트
console.log('1. 합충형파해 + 천간합 분석');
console.log('-'.repeat(40));
const relations = analyzeRelations(testSaju);
console.log('육합:', relations.yukHap.map(r => r.description).join(', ') || '없음');
console.log('삼합:', relations.samHap.map(r => r.description).join(', ') || '없음');
console.log('반합:', relations.banHap.map(r => r.description).join(', ') || '없음');
console.log('방합:', relations.bangHap.map(r => r.description).join(', ') || '없음');
console.log('육충:', relations.yukChung.map(r => r.description).join(', ') || '없음');
console.log('삼형:', relations.samHyung.map(r => r.description).join(', ') || '없음');
console.log('자형:', relations.jaHyung.map(r => r.description).join(', ') || '없음');
console.log('파:', relations.pa.map(r => r.description).join(', ') || '없음');
console.log('해:', relations.hae.map(r => r.description).join(', ') || '없음');
console.log('천간합:', relations.stemCombine.map(s => `${s.stems.join('')}합${s.element}`).join(', ') || '없음');
console.log('');
console.log('요약:', getRelationsSummary(relations).join(', ') || '관계 없음');
console.log('');

// 2. 오행 분포 테스트
console.log('2. 오행 분포 분석');
console.log('-'.repeat(40));
const elements = analyzeElements(testSaju);
console.log('분포:', `목${elements.distributionKorean.목} 화${elements.distributionKorean.화} 토${elements.distributionKorean.토} 금${elements.distributionKorean.금} 수${elements.distributionKorean.수}`);
console.log('총합:', elements.total, '개 (천간4 + 지지4 + 지장간본기4)');
console.log('부족:', elements.missing.join(', ') || '없음');
console.log('약함:', elements.weak.join(', ') || '없음');
console.log('강함:', elements.strong.join(', ') || '없음');
console.log('과다:', elements.excessive.join(', ') || '없음');
console.log('균형점수:', elements.balanceScore, '/ 100');
console.log('가장 강한 오행:', elements.strongestElement);
console.log('가장 약한 오행:', elements.weakestElement);
console.log('');
console.log('요약:', getElementSummary(elements));
console.log('');

// 3. 납음오행 테스트
console.log('3. 납음오행 분석');
console.log('-'.repeat(40));
const napeum = analyzeNapeum(testSaju);
console.log('년주 납음:', napeum.yearNapeum?.name || '없음', `(${napeum.yearNapeum?.element || ''})`);
console.log('월주 납음:', napeum.monthNapeum?.name || '없음', `(${napeum.monthNapeum?.element || ''})`);
console.log('일주 납음:', napeum.dayNapeum?.name || '없음', `(${napeum.dayNapeum?.element || ''})`, '-', napeum.dayNapeum?.description);
console.log('시주 납음:', napeum.hourNapeum?.name || '없음', `(${napeum.hourNapeum?.element || ''})`);
console.log('');
console.log('요약:', napeum.summary);
console.log('');

// 4. 특수 케이스 테스트 - 삼합/반합
console.log('4. 특수 케이스 테스트');
console.log('-'.repeat(40));

// 삼합 테스트: 신자진 (수국)
const samHapTestSaju = {
    year: { gan: '경', ji: '신' },
    month: { gan: '임', ji: '자' },
    day: { gan: '갑', ji: '진' },
    hour: { gan: '병', ji: '오' },
};
console.log('삼합 테스트 (신자진): ', analyzeRelations(samHapTestSaju).samHap.map(r => r.description).join(', ') || '없음');

// 반합 테스트: 신자 (수국 반합)
const banHapTestSaju = {
    year: { gan: '경', ji: '신' },
    month: { gan: '임', ji: '자' },
    day: { gan: '갑', ji: '인' },
    hour: { gan: '병', ji: '오' },
};
console.log('반합 테스트 (신자): ', analyzeRelations(banHapTestSaju).banHap.map(r => r.description).join(', ') || '없음');

// 육충 테스트: 자오충
console.log('육충 테스트 (자오): ', analyzeRelations(banHapTestSaju).yukChung.map(r => r.description).join(', ') || '없음');

// 자형 테스트: 오오
const jaHyungTestSaju = {
    year: { gan: '경', ji: '오' },
    month: { gan: '임', ji: '오' },
    day: { gan: '갑', ji: '인' },
    hour: { gan: '병', ji: '묘' },
};
console.log('자형 테스트 (오오): ', analyzeRelations(jaHyungTestSaju).jaHyung.map(r => r.description).join(', ') || '없음');

console.log('');
console.log('='.repeat(60));
console.log('테스트 완료!');
console.log('='.repeat(60));
