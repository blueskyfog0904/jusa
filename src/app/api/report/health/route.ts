import { NextRequest, NextResponse } from 'next/server';
import { ManseManager, STEM_INFO, BRANCH_INFO } from '@/lib/manse';
import { geminiModel } from '@/lib/gemini';
import { parseBirthDate, isValidDate } from '@/lib/dateUtils';
import { getPrompt, DEFAULT_PROMPTS } from '@/lib/adminSettings';

// 기본 건강운 프롬프트 (폴백)
const DEFAULT_HEALTH_PROMPT = `사주 원국의 오행 분포를 바탕으로 건강과 체질을 분석해주세요.

분석 포인트:
1. 과다한 오행에 해당하는 장기 주의점
2. 부족한 오행에 해당하는 장기 관리법
3. 체질에 맞는 음식과 피해야 할 음식
4. 건강 주의 시기
5. 생활습관 개선 조언

한의학적 관점을 참고하여 실용적인 조언을 제시해주세요.`;

// 오행과 신체 부위 매핑
const ELEMENT_BODY_PARTS: Record<string, string[]> = {
    Wood: ['간', '담', '눈', '근육', '손발톱'],
    Fire: ['심장', '소장', '혀', '혈액', '얼굴'],
    Earth: ['비장', '위', '입', '살', '피부'],
    Metal: ['폐', '대장', '코', '피부', '털'],
    Water: ['신장', '방광', '귀', '뼈', '머리카락']
};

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
        const elements: Record<string, number> = { Wood: 0, Fire: 0, Earth: 0, Metal: 0, Water: 0 };
        const stems = [sajuResult.year.gan, sajuResult.month.gan, sajuResult.day.gan, sajuResult.hour.gan];
        const branches = [sajuResult.year.ji, sajuResult.month.ji, sajuResult.day.ji, sajuResult.hour.ji];

        stems.forEach(stem => {
            const info = STEM_INFO[stem];
            if (info) elements[info.element]++;
        });

        branches.forEach(branch => {
            const info = BRANCH_INFO[branch];
            if (info) elements[info.element]++;
        });

        // Find strongest and weakest elements
        const sortedElements = Object.entries(elements).sort((a, b) => b[1] - a[1]);
        const strongestElement = sortedElements[0][0];
        const weakestElement = sortedElements[sortedElements.length - 1][0];

        // Map to body parts
        const weakBodyParts = ELEMENT_BODY_PARTS[weakestElement] || [];
        const strongBodyParts = ELEMENT_BODY_PARTS[strongestElement] || [];

        // DB에서 프롬프트 조회
        const systemPrompt = await getPrompt('prompt_system', DEFAULT_PROMPTS.system);
        const healthPrompt = await getPrompt('prompt_health', DEFAULT_HEALTH_PROMPT);

        // 사주 데이터 포함한 프롬프트 생성
        const dataPrompt = `
사주 정보:
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji}
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji}
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji}
- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji}
- 성별: ${gender === 'male' ? '남성' : '여성'}

오행 분포:
- 목(木): ${elements.Wood}개 - 관련 장기: 간, 담, 눈
- 화(火): ${elements.Fire}개 - 관련 장기: 심장, 소장, 혀
- 토(土): ${elements.Earth}개 - 관련 장기: 비장, 위, 입
- 금(金): ${elements.Metal}개 - 관련 장기: 폐, 대장, 코
- 수(水): ${elements.Water}개 - 관련 장기: 신장, 방광, 귀

가장 강한 오행: ${strongestElement} (${sortedElements[0][1]}개)
가장 약한 오행: ${weakestElement} (${sortedElements[sortedElements.length - 1][1]}개)
취약한 장기: ${weakBodyParts.join(', ')}`;

        const fullPrompt = `${systemPrompt}\n\n${healthPrompt}\n\n${dataPrompt}`;

        const result = await geminiModel.generateContent(fullPrompt);
        const analysis = result.response.text();

        return NextResponse.json({
            success: true,
            data: {
                saju: sajuResult,
                elements,
                healthAnalysis: {
                    strongestElement,
                    weakestElement,
                    strongBodyParts,
                    weakBodyParts
                },
                analysis
            }
        });

    } catch (error) {
        console.error('Health API Error:', error);
        return NextResponse.json(
            { error: 'Failed to analyze health fortune', details: String(error) },
            { status: 500 }
        );
    }
}
