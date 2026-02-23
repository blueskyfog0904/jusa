import { NextRequest, NextResponse } from 'next/server';
import { ManseManager, STEM_INFO, BRANCH_INFO } from '@/lib/manse';
import { geminiModel } from '@/lib/gemini';
import { parseBirthDate, isValidDate } from '@/lib/dateUtils';
import { getPrompt, DEFAULT_PROMPTS } from '@/lib/adminSettings';

// 기본 직업운 프롬프트 (폴백)
const DEFAULT_CAREER_PROMPT = `사주 원국을 바탕으로 적합한 직업 분야와 성공 전략을 분석해주세요.

분석 포인트:
1. 일간 오행에 맞는 직업군
2. 관성(정관/편관)의 유무와 관직운
3. 재성(정재/편재)의 유무와 사업운
4. 식상(식신/상관)의 유무와 창작/기술직 적합성
5. 대운 흐름에 따른 커리어 황금기

구체적인 직업 예시와 함께 제시해주세요.`;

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

        // Get ten gods for career analysis
        const tenGods = [
            sajuResult.year.tenGod,
            sajuResult.month.tenGod,
            sajuResult.hour.tenGod,
            sajuResult.year.jiTenGod,
            sajuResult.month.jiTenGod,
            sajuResult.day.jiTenGod,
            sajuResult.hour.jiTenGod
        ].filter(Boolean);

        // Count career-related ten gods
        const careerGods = {
            편관: tenGods.filter(g => g === '편관').length,
            정관: tenGods.filter(g => g === '정관').length,
            편인: tenGods.filter(g => g === '편인').length,
            정인: tenGods.filter(g => g === '정인').length,
            식신: tenGods.filter(g => g === '식신').length,
            상관: tenGods.filter(g => g === '상관').length
        };

        // Determine day master element
        const dayMasterInfo = STEM_INFO[sajuResult.day.gan];

        // DB에서 프롬프트 조회
        const systemPrompt = await getPrompt('prompt_system', DEFAULT_PROMPTS.system);
        const careerPrompt = await getPrompt('prompt_career', DEFAULT_CAREER_PROMPT);

        // 사주 데이터 포함한 프롬프트 생성
        const dataPrompt = `
사주 정보:
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji}
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji}
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji}
- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji}
- 일간 오행: ${dayMasterInfo?.element || 'Unknown'}
- 성별: ${gender === 'male' ? '남성' : '여성'}

직업 관련 십성:
- 편관(偏官): ${careerGods.편관}개 - 권력, 도전, 무관
- 정관(正官): ${careerGods.정관}개 - 안정, 공무원, 관리직
- 편인(偏印): ${careerGods.편인}개 - 학문, 기술, 전문직
- 정인(正印): ${careerGods.정인}개 - 교육, 연구, 명예
- 식신(食神): ${careerGods.식신}개 - 예술, 요리, 서비스
- 상관(傷官): ${careerGods.상관}개 - 창의, 기획, 프리랜서`;

        const fullPrompt = `${systemPrompt}\n\n${careerPrompt}\n\n${dataPrompt}`;

        const result = await geminiModel.generateContent(fullPrompt);
        const analysis = result.response.text();

        return NextResponse.json({
            success: true,
            data: {
                saju: sajuResult,
                careerGods,
                dayMasterElement: dayMasterInfo?.element,
                analysis
            }
        });

    } catch (error) {
        console.error('Career API Error:', error);
        return NextResponse.json(
            { error: 'Failed to analyze career fortune', details: String(error) },
            { status: 500 }
        );
    }
}

