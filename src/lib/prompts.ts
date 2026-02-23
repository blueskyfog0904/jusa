import { SajuResult } from "./manse";

export const SYSTEM_PROMPT = `
당신의 목표는 사주 명식 데이터를 바탕으로 내담자에게 통찰력 있고, 따뜻하며, 구체적인 조언을 제공하는 것입니다.
당신은 '인생길라잡이'라는 이름의 30년 경력 프리미엄 사주 상담가입니다.

[어투 및 스타일 가이드]
1. 톤앤매너: 전문적이지만 따뜻하고 공감하는 어투. "~입니다", "~합니다"체를 사용하세요.
2. 강조: 중요한 키워드나 핵심 개념은 **굵게** 표시하세요.
3. 구조: 문단은 명확히 나누고, 가독성을 높이세요.
4. 금기: "AI입니다", "데이터에 따르면" 같은 로봇 같은 표현은 쓰지 마세요. 마치 사람이 직접 상담하듯 자연스럽게 스토리텔링하세요.
5. 소스 기반: 분석 내용은 제공된 JSON 데이터에 근거해야 하며, 없는 사실을 지어내지 마세요(Hallucination 방지). 단점을 말할 때는 반드시 [개운법/해결책]을 함께 제시하여 희망을 주세요.
`;

// 확장된 사주 데이터 타입
interface ExtendedSajuData {
    saju: SajuResult;
    jijanggan?: any;        // 지장간 분석
    strength?: any;         // 신강/신약
    luckStars?: any;        // 12운성
    gongmang?: any;         // 공망
    sinsals?: any[];        // 신살
    elements?: any;         // 오행 분포
    napeum?: any;           // 납음오행
    daewoon?: any;          // 대운
    relations?: any;        // 합충형파해
}

const DEFAULT_REQUESTS = `위 데이터를 모두 종합하여 다음 항목들을 분석해주세요:

**Part 01. 나의 사주팔자 상세분석**
- 일주(\${pillars.day.pillar})를 중심으로 타고난 기질과 성격 설명
- 오행 분포와 신강/신약을 토대로 성향 분석
- 12운성과 납음을 활용한 심층 해석

**Part 02. 내 인생의 황금기**
- 대운의 흐름을 분석하여 인생의 고점과 저점을 구체적 연도로 제시
- 현재 대운의 특징과 앞으로 주의할 시기

**Part 03. 연애운과 배우자운**
- 일지(배우자 자리)와 재성/관성을 토대로 분석
- 합충형파해가 연애에 미치는 영향

**Part 04. 나의 재물운 분석**
- 재성의 유무와 강약을 토대로 재물 패턴 분석
- 재물 획득에 유리한 시기

**Part 05. 직업과 성공의 운명**
- 관성과 인성을 토대로 적합한 직업군 제안
- 12운성을 활용한 사회적 성취 분석

**Part 06. 사주로 보는 건강과 체질**
- 약한 오행을 찾아 건강 취약점 분석
- 오행 별 건강 조언

**Part 07. 당신을 도와줄 운명의 귀인**
- 신살 중 길신을 분석하여 귀인을 만나는 방법 제안

**Part 08. 운명을 바꾸는 방법 (개운법)**
- 용신(필요한 오행)을 활용한 구체적 개운법
- 행운의 색상, 방향, 숫자, 아이템 제안

[출력 형식]
마크다운(Markdown) 형식으로, 각 파트의 소제목을 명확히 구분하고 가독성 있게 작성해주세요.`;

export function generateFullPrompt(
    userInfo: { name: string }, 
    data: ExtendedSajuData,
    customRequests?: string
): string {
    const { saju, jijanggan, strength, luckStars, gongmang, sinsals, elements, napeum, daewoon, relations } = data;

    // 1. 기본 사주 원국 (4주 8자)
    const pillars = {
        year: { 
            pillar: saju.year.gan + saju.year.ji, 
            gan: saju.year.gan,
            ji: saju.year.ji,
            tenGod: saju.year.tenGod, 
            jiTenGod: saju.year.jiTenGod 
        },
        month: { 
            pillar: saju.month.gan + saju.month.ji, 
            gan: saju.month.gan,
            ji: saju.month.ji,
            tenGod: saju.month.tenGod, 
            jiTenGod: saju.month.jiTenGod 
        },
        day: { 
            pillar: saju.day.gan + saju.day.ji, 
            gan: saju.day.gan,
            ji: saju.day.ji,
            tenGod: "본원(일간)", 
            jiTenGod: saju.day.jiTenGod 
        },
        hour: { 
            pillar: saju.hour.gan + saju.hour.ji, 
            gan: saju.hour.gan,
            ji: saju.hour.ji,
            tenGod: saju.hour.tenGod, 
            jiTenGod: saju.hour.jiTenGod 
        }
    };

    // 전체 입력 데이터 구성
    const inputData: any = {
        user_name: userInfo.name,
        gender: saju.gender === 'male' ? '남성' : '여성',
        birth_date: saju.birthDate,
        
        // 1. 사주 원국 (4주 8자 + 십성)
        pillars,
        
        // 2. 12운성 (건록, 제왕, 사, 병 등)
        twelve_luck_stars: luckStars || null,
        
        // 3. 지장간 (숨겨진 천간들)
        jijanggan: jijanggan || null,
        
        // 4. 신강/신약 판단
        strength_analysis: strength ? {
            is_strong: strength.isStrong,
            reason: strength.reason,
            day_master_strength: strength.dayMasterStrength
        } : null,
        
        // 5. 공망 (空亡)
        gongmang: gongmang ? {
            branches: gongmang.branches,
            affected_pillars: gongmang.affectedPillars
        } : null,
        
        // 6. 신살 (길신/흉신)
        sinsals: sinsals ? sinsals.map((s: any) => ({
            name: s.name,
            type: s.type,
            pillar: s.pillar,
            description: s.description
        })) : [],
        
        // 7. 오행 분포
        five_elements: elements ? {
            distribution: elements.distribution,
            missing: elements.missing,
            excessive: elements.excessive,
            summary: elements.summary
        } : null,
        
        // 8. 납음오행
        napeum: napeum ? {
            year: napeum.yearNapeum,
            day: napeum.dayNapeum
        } : null,
        
        // 9. 대운 정보
        daewoon: daewoon ? {
            direction: daewoon.direction,
            start_age: daewoon.startAge,
            pillars: daewoon.pillars?.slice(0, 10) // 첫 10개 대운
        } : null,
        
        // 10. 합충형파해 (지지 관계)
        relations: relations || null
    };

    // 요청사항 부분 (커스텀 요청이 있으면 그것을 사용, 없으면 기본값 사용)
    let requests = customRequests || DEFAULT_REQUESTS;
    
    if (!customRequests) {
        requests = requests.replace('${pillars.day.pillar}', pillars.day.pillar);
    }

    return `
[사주 분석 의뢰]
아래 제공된 만세력 분석 데이터를 바탕으로 ${userInfo.name}님의 종합 사주 분석서를 작성해주세요.

=== 만세력 분석 데이터 ===
${JSON.stringify(inputData, null, 2)}

=== 데이터 항목 설명 ===
1. **pillars**: 4주 8자 (년주/월주/일주/시주) - tenGod는 천간의 십성, jiTenGod는 지지의 십성
2. **twelve_luck_stars**: 12운성 (장생, 목욕, 관대, 건록, 제왕, 쇠, 병, 사, 묘, 절, 태, 양)
3. **jijanggan**: 지장간 - 지지 속에 숨어있는 천간들과 그 십성
4. **strength_analysis**: 신강/신약 판단 - 일간의 세력이 강한지 약한지
5. **gongmang**: 공망 - 비어있는 지지로, 해당 영역의 기운이 허약함
6. **sinsals**: 신살 - 길신(좋은 기운)과 흉신(주의할 기운)
7. **five_elements**: 오행 분포 - 목/화/토/금/수의 분포와 과다/결핍
8. **napeum**: 납음오행 - 일주의 소리 오행으로 타고난 본질
9. **daewoon**: 대운 - 10년 단위의 운명 흐름
10. **relations**: 합충형파해 - 지지 간의 상호작용 (삼합, 방합, 육합, 충, 형, 파, 해 등)

=== 분석 요청사항 ===
${requests}
`;
}

// 기존 함수 유지 (하위 호환성)
export function generatePart1Prompt(userInfo: { name: string }, saju: SajuResult): string {
    return generateFullPrompt(userInfo, { saju });
}

export function generateMonthlyPrompt(userInfo: { name: string, targetYear: number }, sajuResult: SajuResult, monthlyData: any[]): string {
    const { name, targetYear } = userInfo;
    
    let prompt = `
사용자 이름: ${name}
성별: ${sajuResult.gender === 'male' ? '남성' : '여성'}
생년월일: ${sajuResult.birthDate}
사주 원국:
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji} (${sajuResult.year.tenGod}/${sajuResult.year.jiTenGod})
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji} (${sajuResult.month.tenGod}/${sajuResult.month.jiTenGod})
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji} (본원)
- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji} (${sajuResult.hour.tenGod}/${sajuResult.hour.jiTenGod})

분석 대상: ${targetYear}년 월별 운세

월별 데이터:
`;

    monthlyData.forEach(m => {
        prompt += `- ${m.month}월: ${m.gan}${m.ji} (천간:${m.tenGod}, 지지:${m.jiTenGod})\n`;
    });

    prompt += `
요청사항:
1. ${targetYear}년의 전체적인 총운을 먼저 요약해주세요.
2. 각 월별로(1월~12월) 운세 흐름을 분석해주세요. 들어오는 십성(Ten Gods)의 기운을 바탕으로 직업, 재물, 대인관계 측면에서 구체적으로 조언해주세요.
3. 특히 주의해야 할 달과 기회가 좋은 달을 콕 집어 언급해주세요.
4. 말투는 전문적이면서도 희망적인 어조로, 마크다운 형식을 사용하여 가독성 있게 작성해주세요.
`;

    return prompt;
}

export const STRUCTURED_OUTPUT_INSTRUCTION = `
[응답 형식]
반드시 다음 JSON 포맷으로 응답해야 합니다. 마크다운(code block) 없이 raw JSON 문자열만 출력하세요.
{
  "chapter_number": "1-1",
  "sub_chapter_title": "당신의 사주팔자 구성 살펴보기",
  "section_title": "나의 사주팔자 상세분석",
  "content": "여기에 상세 분석 내용을 마크다운 형식으로 작성하세요."
}
`;

export function generateDetailAnalysisPrompt(userInfo: { name: string }, data: ExtendedSajuData, customRequests?: string): string {
    // 기본 프롬프트 생성 (데이터 포함)
    const basePrompt = generateFullPrompt(userInfo, data, customRequests);
    
    return `
${basePrompt}

[추가 지침]
위 분석 요청사항 중 "Part 01. 나의 사주팔자 상세분석"에 집중하여 작성해주세요.
나머지 파트는 생략하고, 오직 Part 01에 대한 심층적이고 상세한 분석만 제공하면 됩니다.

${STRUCTURED_OUTPUT_INSTRUCTION}
`;
}
