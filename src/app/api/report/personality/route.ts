import { NextRequest, NextResponse } from 'next/server';
import { ManseManager, STEM_INFO, BRANCH_INFO } from '@/lib/manse';
import { geminiModel } from '@/lib/gemini';
import { parseBirthDate, isValidDate } from '@/lib/dateUtils';
import { getPrompt, DEFAULT_PROMPTS } from '@/lib/adminSettings';

// 기본 성격 분석 프롬프트 (폴백)
const DEFAULT_PERSONALITY_PROMPT = `일주(일간+일지)를 중심으로 사용자의 핵심 성격과 기질을 분석해주세요.

분석 포인트:
1. 일간의 오행 특성과 성격
2. 일지와의 조합에서 오는 독특한 성향
3. 년/월/시주의 십성이 성격에 미치는 영향
4. 오행 분포에 따른 균형/불균형

마크다운 형식으로 작성하고, 긍정적/부정적 측면 모두 다루되 개선 방향도 제시해주세요.`;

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

        // Analyze elements distribution
        const elements = { Wood: 0, Fire: 0, Earth: 0, Metal: 0, Water: 0 };
        const stems = [sajuResult.year.gan, sajuResult.month.gan, sajuResult.day.gan, sajuResult.hour.gan];
        const branches = [sajuResult.year.ji, sajuResult.month.ji, sajuResult.day.ji, sajuResult.hour.ji];

        stems.forEach(stem => {
            const info = STEM_INFO[stem];
            if (info) elements[info.element as keyof typeof elements]++;
        });

        branches.forEach(branch => {
            const info = BRANCH_INFO[branch];
            if (info) elements[info.element as keyof typeof elements]++;
        });

        // DB에서 프롬프트 조회
        const systemPrompt = await getPrompt('prompt_system', DEFAULT_PROMPTS.system);
        const personalityPrompt = await getPrompt('prompt_personality', DEFAULT_PERSONALITY_PROMPT);

        // 사주 데이터 포함한 프롬프트 생성
        const dataPrompt = `
사주 정보:
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji} (${sajuResult.year.tenGod})
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji} (${sajuResult.month.tenGod})
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji}
- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji} (${sajuResult.hour.tenGod})
- 성별: ${gender === 'male' ? '남성' : '여성'}

오행 분포:
- 목(木): ${elements.Wood}개
- 화(火): ${elements.Fire}개
- 토(土): ${elements.Earth}개
- 금(金): ${elements.Metal}개
- 수(水): ${elements.Water}개

일간 ${sajuResult.day.gan}을 중심으로 성격을 분석해주세요.`;

        const fullPrompt = `${systemPrompt}\n\n${personalityPrompt}\n\n${dataPrompt}`;

        const result = await geminiModel.generateContent(fullPrompt);
        const analysis = result.response.text();

        return NextResponse.json({
            success: true,
            data: {
                saju: sajuResult,
                elements,
                analysis
            }
        });

    } catch (error) {
        console.error('Personality API Error:', error);
        return NextResponse.json(
            { error: 'Failed to analyze personality', details: String(error) },
            { status: 500 }
        );
    }
}

