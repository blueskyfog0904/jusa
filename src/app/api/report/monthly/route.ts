import { NextRequest, NextResponse } from 'next/server';
import { ManseManager, STEM_INFO, BRANCH_INFO, STEMS, BRANCHES } from '@/lib/manse';
import { geminiModel } from '@/lib/gemini';
import { parseBirthDate, isValidDate } from '@/lib/dateUtils';

// 월별 지지
const MONTHLY_BRANCHES = ['인', '묘', '진', '사', '오', '미', '신', '유', '술', '해', '자', '축'];

// 십성 한글 이름
const TEN_GOD_NAMES: Record<string, string> = {
    '비견': '동료, 경쟁',
    '겁재': '형제, 경쟁자',
    '식신': '재능, 창작',
    '상관': '표현, 예술',
    '편재': '큰 재물, 투자',
    '정재': '안정 수입, 저축',
    '편관': '권력, 도전',
    '정관': '명예, 직장',
    '편인': '창의력, 비정통',
    '정인': '학문, 문서'
};

export async function POST(req: NextRequest) {
    try {
        const { birthDate, birthTime, gender, year } = await req.json();

        if (!birthDate || !gender) {
            return NextResponse.json(
                { error: 'Birth date and gender are required' },
                { status: 400 }
            );
        }

        const birthDateTime = parseBirthDate(birthDate, birthTime);
        
        if (!isValidDate(birthDateTime)) {
            return NextResponse.json(
                { error: 'Invalid birth date format' },
                { status: 400 }
            );
        }

        const targetYear = year || new Date().getFullYear();
        const manseManager = new ManseManager();
        const sajuResult = manseManager.calculate(birthDateTime, gender);

        // 연간지 계산
        const yearlyFortune = manseManager.calculateYearlyFortune(targetYear, sajuResult.day.gan);

        // 월별 운세 계산
        const monthlyFortunes = [];
        
        for (let month = 1; month <= 12; month++) {
            const monthBranch = MONTHLY_BRANCHES[(month + 1) % 12]; // 인월(1월) 시작
            
            // 월간 계산 (간단한 로직)
            const yearGanIndex = STEMS.indexOf(yearlyFortune.gan);
            const monthGanOffset = (yearGanIndex % 5) * 2 + month - 1;
            const monthGan = STEMS[monthGanOffset % 10];
            
            // 일간과 월간의 십성 관계
            const monthTenGod = manseManager.calculateTenGod(sajuResult.day.gan, monthGan);
            const monthBranchTenGod = manseManager.calculateTenGod(sajuResult.day.gan, STEM_INFO[monthGan]?.element === BRANCH_INFO[monthBranch]?.element ? monthGan : sajuResult.day.gan);
            
            // 길흉 판단 (간단한 로직)
            const luckyGods = ['식신', '정재', '정관', '정인'];
            const neutralGods = ['비견', '편재', '편인'];
            const challengingGods = ['겁재', '상관', '편관'];
            
            let fortune = 'neutral';
            if (luckyGods.includes(monthTenGod)) fortune = 'lucky';
            else if (challengingGods.includes(monthTenGod)) fortune = 'challenging';
            
            monthlyFortunes.push({
                month,
                gan: monthGan,
                ji: monthBranch,
                tenGod: monthTenGod,
                tenGodMeaning: TEN_GOD_NAMES[monthTenGod] || '',
                fortune,
                rating: fortune === 'lucky' ? 4 : fortune === 'challenging' ? 2 : 3
            });
        }

        // 좋은 달, 주의할 달 추출
        const luckyMonths = monthlyFortunes.filter(m => m.fortune === 'lucky').map(m => m.month);
        const challengingMonths = monthlyFortunes.filter(m => m.fortune === 'challenging').map(m => m.month);

        const prompt = `당신은 사주 기반 월별 운세 전문가입니다.

사주 정보:
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji}
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji}
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji}
- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji}
- 일간: ${sajuResult.day.gan}
- 성별: ${gender === 'male' ? '남성' : '여성'}

${targetYear}년 운세:
- 년간지: ${yearlyFortune.gan}${yearlyFortune.ji}
- 년간 십성: ${yearlyFortune.tenGod}

월별 운세 요약:
${monthlyFortunes.map(m => `${m.month}월: ${m.gan}${m.ji} (${m.tenGod} - ${m.fortune})`).join('\n')}

좋은 달: ${luckyMonths.length > 0 ? luckyMonths.join(', ') + '월' : '없음'}
주의할 달: ${challengingMonths.length > 0 ? challengingMonths.join(', ') + '월' : '없음'}

다음 형식으로 ${targetYear}년 월별 운세를 작성해주세요:

## ${targetYear}년 전체 운세 개요
(올해 전체적인 흐름과 테마 요약)

## 상반기 운세 (1~6월)
(상반기 전반적 흐름과 주요 이벤트)

## 하반기 운세 (7~12월)  
(하반기 전반적 흐름과 주요 이벤트)

## 월별 핵심 포인트
각 월마다 2-3줄로 핵심 포인트만 요약해주세요.

### 1월
(1월 핵심 운세)

### 2월
(2월 핵심 운세)

### 3월
(3월 핵심 운세)

### 4월
(4월 핵심 운세)

### 5월
(5월 핵심 운세)

### 6월
(6월 핵심 운세)

### 7월
(7월 핵심 운세)

### 8월
(8월 핵심 운세)

### 9월
(9월 핵심 운세)

### 10월
(10월 핵심 운세)

### 11월
(11월 핵심 운세)

### 12월
(12월 핵심 운세)

## 올해의 행운 월 TOP 3
(가장 좋은 달 3개와 그 이유)

## 올해 주의할 월
(조심해야 할 달과 대처법)`;

        const result = await geminiModel.generateContent(prompt);
        const analysis = result.response.text();

        return NextResponse.json({
            success: true,
            data: {
                saju: sajuResult,
                year: targetYear,
                yearlyFortune,
                monthlyFortunes,
                luckyMonths,
                challengingMonths,
                analysis
            }
        });

    } catch (error) {
        console.error('Monthly API Error:', error);
        return NextResponse.json(
            { error: 'Failed to analyze monthly fortune', details: String(error) },
            { status: 500 }
        );
    }
}
