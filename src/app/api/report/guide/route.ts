import { NextRequest, NextResponse } from 'next/server';
import { ManseManager, STEM_INFO, BRANCH_INFO } from '@/lib/manse';
import { geminiModel } from '@/lib/gemini';
import { parseBirthDate, isValidDate } from '@/lib/dateUtils';

// 오행별 개운 정보
const ELEMENT_FORTUNE_GUIDE: Record<string, {
    color: string[];
    direction: string;
    number: number[];
    material: string;
    food: string[];
}> = {
    Wood: {
        color: ['초록', '청록', '에메랄드'],
        direction: '동쪽',
        number: [3, 8],
        material: '나무',
        food: ['채소', '신 맛', '녹차']
    },
    Fire: {
        color: ['빨강', '주황', '보라'],
        direction: '남쪽',
        number: [2, 7],
        material: '플라스틱, 전자기기',
        food: ['쓴 맛', '커피', '초콜릿']
    },
    Earth: {
        color: ['노랑', '갈색', '베이지'],
        direction: '중앙',
        number: [5, 10],
        material: '흙, 도자기',
        food: ['단 맛', '곡물', '꿀']
    },
    Metal: {
        color: ['흰색', '은색', '금색'],
        direction: '서쪽',
        number: [4, 9],
        material: '금속, 보석',
        food: ['매운 맛', '생강', '마늘']
    },
    Water: {
        color: ['검정', '파랑', '남색'],
        direction: '북쪽',
        number: [1, 6],
        material: '유리, 크리스탈',
        food: ['짠 맛', '해산물', '검은콩']
    }
};

const ELEMENT_KO: Record<string, string> = {
    Wood: '목(木)',
    Fire: '화(火)',
    Earth: '토(土)',
    Metal: '금(金)',
    Water: '수(水)'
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

        // 오행 분포 계산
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

        // 가장 부족한 오행 찾기
        const sortedElements = Object.entries(elements).sort((a, b) => a[1] - b[1]);
        const weakestElement = sortedElements[0][0];
        const secondWeakest = sortedElements[1][0];
        
        // 가장 강한 오행
        const strongestElement = sortedElements[sortedElements.length - 1][0];

        // 일간 오행
        const dayMasterInfo = STEM_INFO[sajuResult.day.gan];
        const dayMasterElement = dayMasterInfo?.element || 'Earth';

        // 용신(用神) 추정 - 간단한 로직
        // 신강하면 설기/극하는 오행, 신약하면 생조하는 오행
        const totalCount = Object.values(elements).reduce((a, b) => a + b, 0);
        const dayMasterCount = elements[dayMasterElement];
        const isStrong = dayMasterCount >= 3;

        // 개운 오행 결정
        let fortuneElement = weakestElement;
        if (isStrong) {
            // 신강: 식상, 재성, 관성
            const exhaustElements = ['Fire', 'Earth', 'Metal', 'Water', 'Wood'];
            const idx = exhaustElements.indexOf(dayMasterElement);
            fortuneElement = exhaustElements[(idx + 1) % 5]; // 식상
        }

        const fortuneGuide = ELEMENT_FORTUNE_GUIDE[fortuneElement];

        const guideInfo = {
            weakestElement: {
                element: weakestElement,
                koName: ELEMENT_KO[weakestElement],
                count: sortedElements[0][1]
            },
            fortuneElement: {
                element: fortuneElement,
                koName: ELEMENT_KO[fortuneElement],
                guide: fortuneGuide
            },
            dayMaster: {
                element: dayMasterElement,
                koName: ELEMENT_KO[dayMasterElement],
                isStrong
            }
        };

        const prompt = `당신은 사주 기반 개운법(開運法) 전문가입니다.

사주 정보:
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji}
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji}
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji}
- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji}
- 일간 오행: ${ELEMENT_KO[dayMasterElement]}
- 성별: ${gender === 'male' ? '남성' : '여성'}

오행 분포:
- 목(木): ${elements.Wood}개
- 화(火): ${elements.Fire}개
- 토(土): ${elements.Earth}개
- 금(金): ${elements.Metal}개
- 수(水): ${elements.Water}개

분석:
- 가장 부족한 오행: ${ELEMENT_KO[weakestElement]}
- 일간 강약: ${isStrong ? '신강(身强)' : '신약(身弱)'}
- 개운 오행: ${ELEMENT_KO[fortuneElement]}
- 개운 색상: ${fortuneGuide.color.join(', ')}
- 개운 방향: ${fortuneGuide.direction}
- 개운 숫자: ${fortuneGuide.number.join(', ')}

다음 형식으로 개운 가이드를 작성해주세요:

## 나의 개운 포인트
(오행 분포를 바탕으로 한 핵심 개운 방향 3-4문장)

## 행운의 색상
(개운 색상을 어떻게 활용할지 구체적 조언 - 옷, 소품, 인테리어 등)

## 행운의 방향과 장소
(개운 방향 활용법 - 이사, 여행, 침대 방향 등)

## 행운의 숫자
(개운 숫자 활용법 - 비밀번호, 전화번호, 층수 등)

## 행운을 부르는 음식과 취미
(개운 오행에 맞는 음식과 활동)

## 피해야 할 것들
(과다한 오행으로 인해 피해야 할 색상, 방향, 활동)

## 개운 실천 플랜
(일상에서 쉽게 실천할 수 있는 개운 팁 5가지)`;

        const result = await geminiModel.generateContent(prompt);
        const analysis = result.response.text();

        return NextResponse.json({
            success: true,
            data: {
                saju: sajuResult,
                elements,
                guideInfo,
                analysis
            }
        });

    } catch (error) {
        console.error('Guide API Error:', error);
        return NextResponse.json(
            { error: 'Failed to generate fortune guide', details: String(error) },
            { status: 500 }
        );
    }
}
