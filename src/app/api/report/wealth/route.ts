import { NextRequest, NextResponse } from 'next/server';
import { ManseManager, STEM_INFO, BRANCH_INFO } from '@/lib/manse';
import { geminiModel } from '@/lib/gemini';
import { parseBirthDate, isValidDate } from '@/lib/dateUtils';
import { getPrompt, DEFAULT_PROMPTS } from '@/lib/adminSettings';

// 기본 재물운 프롬프트 (폴백)
const DEFAULT_WEALTH_PROMPT = `사주 원국을 바탕으로 재물운과 재테크 전략을 분석해주세요.

분석 포인트:
1. 정재/편재의 유무와 강약
2. 재성을 생해주는 식상의 유무
3. 재성을 극하는 비겁의 영향
4. 돈을 버는 스타일 (근로소득 vs 투자/사업소득)
5. 재물운이 좋은 시기 (대운/세운)

실질적인 재테크 조언과 함께 제시해주세요.`;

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

        // Get ten gods for wealth analysis
        const tenGods = [
            sajuResult.year.tenGod,
            sajuResult.month.tenGod,
            sajuResult.hour.tenGod,
            sajuResult.year.jiTenGod,
            sajuResult.month.jiTenGod,
            sajuResult.day.jiTenGod,
            sajuResult.hour.jiTenGod
        ].filter(Boolean);

        // Count wealth-related ten gods
        const wealthGods = {
            편재: tenGods.filter(g => g === '편재').length,
            정재: tenGods.filter(g => g === '정재').length,
            식신: tenGods.filter(g => g === '식신').length,
            상관: tenGods.filter(g => g === '상관').length
        };

        // DB에서 프롬프트 조회
        const systemPrompt = await getPrompt('prompt_system', DEFAULT_PROMPTS.system);
        const wealthPrompt = await getPrompt('prompt_wealth', DEFAULT_WEALTH_PROMPT);

        // 사주 데이터 포함한 프롬프트 생성
        const dataPrompt = `
사주 정보:
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji}
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji}
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji}
- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji}
- 성별: ${gender === 'male' ? '남성' : '여성'}

재물 관련 십성:
- 편재(偏財): ${wealthGods.편재}개 - 큰 재물, 투자, 도박운
- 정재(正財): ${wealthGods.정재}개 - 안정적 수입, 저축
- 식신(食神): ${wealthGods.식신}개 - 재물 생성
- 상관(傷官): ${wealthGods.상관}개 - 창의적 수입`;

        const fullPrompt = `${systemPrompt}\n\n${wealthPrompt}\n\n${dataPrompt}`;

        const result = await geminiModel.generateContent(fullPrompt);
        const analysis = result.response.text();

        return NextResponse.json({
            success: true,
            data: {
                saju: sajuResult,
                wealthGods,
                analysis
            }
        });

    } catch (error) {
        console.error('Wealth API Error:', error);
        return NextResponse.json(
            { error: 'Failed to analyze wealth fortune', details: String(error) },
            { status: 500 }
        );
    }
}
