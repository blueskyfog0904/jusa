import { NextRequest, NextResponse } from 'next/server';
import { ManseManager, STEM_INFO, BRANCH_INFO } from '@/lib/manse';
import { geminiModel } from '@/lib/gemini';
import { parseBirthDate, isValidDate } from '@/lib/dateUtils';

export async function POST(req: NextRequest) {
    try {
        const { birthDate, birthTime, gender } = await req.json();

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

        const manseManager = new ManseManager();
        const sajuResult = manseManager.calculate(birthDateTime, gender);

        // 대운 계산
        const daewoon = manseManager.calculateDaewoon(
            birthDateTime,
            gender,
            sajuResult.month,
            sajuResult.day.gan,
            sajuResult.year.gan
        );

        // 현재 나이 계산
        const currentYear = new Date().getFullYear();
        const birthYear = birthDateTime.getFullYear();
        const currentAge = currentYear - birthYear + 1;

        // 현재 대운 찾기
        const currentDaewoon = manseManager.getCurrentDaewoon(daewoon, currentAge);

        // 주요 인생 시기 분석 (10개 대운)
        const significantPeriods = daewoon.pillars.map((pillar, index) => {
            const ganInfo = STEM_INFO[pillar.gan];
            const jiInfo = BRANCH_INFO[pillar.ji];
            
            // 일간과의 관계 분석
            const tenGod = pillar.tenGod;
            
            // 길흉 판단
            let rating: 'excellent' | 'good' | 'neutral' | 'challenging' | 'difficult';
            const excellentGods = ['정관', '정인', '정재'];
            const goodGods = ['식신', '편인'];
            const neutralGods = ['비견', '편재'];
            const challengingGods = ['상관', '겁재'];
            const difficultGods = ['편관'];

            if (excellentGods.includes(tenGod)) rating = 'excellent';
            else if (goodGods.includes(tenGod)) rating = 'good';
            else if (challengingGods.includes(tenGod)) rating = 'challenging';
            else if (difficultGods.includes(tenGod)) rating = 'difficult';
            else rating = 'neutral';

            return {
                ...pillar,
                ganElement: ganInfo?.element,
                jiElement: jiInfo?.element,
                isCurrent: currentDaewoon?.startAge === pillar.startAge,
                rating,
                period: `${pillar.startAge}~${pillar.endAge}세`
            };
        });

        // 황금기 찾기 (가장 좋은 대운)
        const goldenPeriods = significantPeriods.filter(p => p.rating === 'excellent' || p.rating === 'good');
        
        // 주의 시기 찾기
        const challengingPeriods = significantPeriods.filter(p => p.rating === 'challenging' || p.rating === 'difficult');

        const prompt = `당신은 사주 대운(大運) 분석 전문가입니다. 10년 단위 인생 주기를 분석해주세요.

사주 정보:
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji}
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji}
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji}
- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji}
- 일간: ${sajuResult.day.gan}
- 성별: ${gender === 'male' ? '남성' : '여성'}
- 현재 나이: ${currentAge}세

대운 흐름:
${significantPeriods.map(p => 
    `${p.period}: ${p.gan}${p.ji} (${p.tenGod}) - ${p.rating}${p.isCurrent ? ' [현재]' : ''}`
).join('\n')}

대운 시작 나이: ${daewoon.startAge}세
대운 진행 방향: ${daewoon.direction}

황금기: ${goldenPeriods.map(p => p.period).join(', ') || '없음'}
주의 시기: ${challengingPeriods.map(p => p.period).join(', ') || '없음'}

다음 형식으로 10년 대운 상세 분석을 작성해주세요:

## 대운 개요
(전체 대운 흐름의 특징과 인생 테마)

## 현재 대운 분석 (${currentDaewoon?.startAge || 0}~${currentDaewoon?.endAge || 0}세)
(현재 운의 특징, 기회, 주의점을 상세히)

## 10년 대운 상세 분석

${significantPeriods.map(p => `### ${p.period} ${p.gan}${p.ji} 대운
(이 시기의 운세, 주요 테마, 조언을 3-4문장으로)
`).join('\n')}

## 인생의 황금기
(가장 좋은 시기와 그때 무엇을 해야 하는지)

## 주의해야 할 시기
(어려운 시기와 극복 방법)

## 대운 활용 전략
(대운 흐름에 맞춘 인생 설계 조언)`;

        const result = await geminiModel.generateContent(prompt);
        const analysis = result.response.text();

        return NextResponse.json({
            success: true,
            data: {
                saju: sajuResult,
                daewoon: {
                    ...daewoon,
                    currentCycle: currentDaewoon,
                    currentAge,
                    significantPeriods,
                    goldenPeriods,
                    challengingPeriods
                },
                analysis
            }
        });

    } catch (error) {
        console.error('Decade API Error:', error);
        return NextResponse.json(
            { error: 'Failed to analyze decade fortune', details: String(error) },
            { status: 500 }
        );
    }
}
