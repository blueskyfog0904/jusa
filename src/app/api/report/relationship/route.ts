import { NextRequest, NextResponse } from 'next/server';
import { ManseManager, STEM_INFO, BRANCH_INFO } from '@/lib/manse';
import { geminiModel } from '@/lib/gemini';
import { parseBirthDate, isValidDate } from '@/lib/dateUtils';
import { getPrompt, DEFAULT_PROMPTS } from '@/lib/adminSettings';

// 기본 연애/결혼운 프롬프트 (폴백)
const DEFAULT_RELATIONSHIP_PROMPT = `사주 원국을 바탕으로 연애운과 배우자운을 분석해주세요.

분석 포인트:
1. 일지(배우자 자리)의 특성
2. 남자: 재성으로 보는 배우자, 여자: 관성으로 보는 배우자
3. 배우자의 성격과 외모 유추
4. 연애/결혼 시기 (대운/세운)
5. 궁합이 좋은 상대의 특징

구체적이고 희망적인 조언을 제시해주세요.`;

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

        // Get ten gods for relationship analysis
        const tenGods = [
            sajuResult.year.tenGod,
            sajuResult.month.tenGod,
            sajuResult.hour.tenGod,
            sajuResult.year.jiTenGod,
            sajuResult.month.jiTenGod,
            sajuResult.day.jiTenGod,
            sajuResult.hour.jiTenGod
        ].filter(Boolean);

        // For relationship: 남자는 정재/편재가 배우자, 여자는 정관/편관이 배우자
        const relationshipGods = {
            정재: tenGods.filter(g => g === '정재').length,
            편재: tenGods.filter(g => g === '편재').length,
            정관: tenGods.filter(g => g === '정관').length,
            편관: tenGods.filter(g => g === '편관').length,
            비견: tenGods.filter(g => g === '비견').length,
            겁재: tenGods.filter(g => g === '겁재').length
        };

        // Day Branch (배우자 궁)
        const spousePalace = sajuResult.day.ji;
        const spousePalaceInfo = BRANCH_INFO[spousePalace];

        // DB에서 프롬프트 조회
        const systemPrompt = await getPrompt('prompt_system', DEFAULT_PROMPTS.system);
        const relationshipPrompt = await getPrompt('prompt_relationship', DEFAULT_RELATIONSHIP_PROMPT);

        // 사주 데이터 포함한 프롬프트 생성
        const dataPrompt = `
사주 정보:
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji}
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji}
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji}
- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji}
- 성별: ${gender === 'male' ? '남성' : '여성'}
- 배우자궁(일지): ${spousePalace} (${spousePalaceInfo?.element || ''})

연애/결혼 관련 십성:
${gender === 'male' ? `- 정재(正財): ${relationshipGods.정재}개 - 정식 배우자
- 편재(偏財): ${relationshipGods.편재}개 - 연인, 이성 인연` : 
`- 정관(正官): ${relationshipGods.정관}개 - 정식 배우자
- 편관(偏官): ${relationshipGods.편관}개 - 연인, 이성 인연`}
- 비견/겁재: ${relationshipGods.비견 + relationshipGods.겁재}개 - 경쟁자`;

        const fullPrompt = `${systemPrompt}\n\n${relationshipPrompt}\n\n${dataPrompt}`;

        const result = await geminiModel.generateContent(fullPrompt);
        const analysis = result.response.text();

        return NextResponse.json({
            success: true,
            data: {
                saju: sajuResult,
                relationshipGods,
                spousePalace: {
                    branch: spousePalace,
                    element: spousePalaceInfo?.element
                },
                analysis
            }
        });

    } catch (error) {
        console.error('Relationship API Error:', error);
        return NextResponse.json(
            { error: 'Failed to analyze relationship fortune', details: String(error) },
            { status: 500 }
        );
    }
}
