import { NextRequest, NextResponse } from 'next/server';
import { ManseManager, STEM_INFO, BRANCH_INFO } from '@/lib/manse';
import { geminiModel } from '@/lib/gemini';
import { parseBirthDate, isValidDate } from '@/lib/dateUtils';

// 천을귀인 (天乙貴人) 테이블 - 일간별 귀인 지지
const CHEONUL_GUIIN: Record<string, string[]> = {
    '갑': ['축', '미'],
    '을': ['자', '신'],
    '병': ['해', '유'],
    '정': ['해', '유'],
    '무': ['축', '미'],
    '기': ['자', '신'],
    '경': ['축', '미'],
    '신': ['인', '오'],
    '임': ['묘', '사'],
    '계': ['묘', '사']
};

// 문창귀인 (文昌貴人) 테이블 - 일간별
const MUNCHANG_GUIIN: Record<string, string> = {
    '갑': '사', '을': '오', '병': '신', '정': '유',
    '무': '신', '기': '유', '경': '해', '신': '자',
    '임': '인', '계': '묘'
};

// 역마 (驛馬) 테이블 - 년지/일지 기준
const YEOKMA: Record<string, string> = {
    '인': '신', '오': '신', '술': '신',  // 인오술 → 신
    '신': '인', '자': '인', '진': '인',  // 신자진 → 인
    '사': '해', '유': '해', '축': '해',  // 사유축 → 해
    '해': '사', '묘': '사', '미': '사'   // 해묘미 → 사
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

        // 일간 기반 귀인 분석
        const dayGan = sajuResult.day.gan;
        const branches = [sajuResult.year.ji, sajuResult.month.ji, sajuResult.day.ji, sajuResult.hour.ji];

        // 천을귀인 찾기
        const cheonulGuiinBranches = CHEONUL_GUIIN[dayGan] || [];
        const hasCheonulGuiin = branches.some(b => cheonulGuiinBranches.includes(b));
        const cheonulGuiinPositions = branches
            .map((b, i) => cheonulGuiinBranches.includes(b) ? ['년지', '월지', '일지', '시지'][i] : null)
            .filter(Boolean);

        // 문창귀인 찾기
        const munchangGuiinBranch = MUNCHANG_GUIIN[dayGan];
        const hasMunchangGuiin = branches.includes(munchangGuiinBranch);

        // 역마 찾기
        const yearBranch = sajuResult.year.ji;
        const yeokmaTarget = YEOKMA[yearBranch];
        const hasYeokma = branches.includes(yeokmaTarget);

        const guiinInfo = {
            천을귀인: {
                has: hasCheonulGuiin,
                branches: cheonulGuiinBranches,
                positions: cheonulGuiinPositions,
                meaning: '가장 높은 귀인. 위기 시 도움을 주는 귀인이 나타남'
            },
            문창귀인: {
                has: hasMunchangGuiin,
                branch: munchangGuiinBranch,
                meaning: '학문과 문서에 관한 귀인. 시험, 자격증, 계약에 유리'
            },
            역마: {
                has: hasYeokma,
                branch: yeokmaTarget,
                meaning: '이동운과 활동력. 해외, 이사, 출장에 길함'
            }
        };

        const prompt = `당신은 사주팔자에서 귀인(貴人)을 전문으로 분석하는 전문가입니다.

사주 정보:
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji}
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji}
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji}
- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji}
- 일간: ${dayGan}
- 성별: ${gender === 'male' ? '남성' : '여성'}

귀인 분석 결과:
- 천을귀인(天乙貴人): ${hasCheonulGuiin ? `있음 (${cheonulGuiinPositions.join(', ')})` : '없음'}
- 문창귀인(文昌貴人): ${hasMunchangGuiin ? '있음' : '없음'}
- 역마(驛馬): ${hasYeokma ? '있음' : '없음'}

다음 형식으로 분석해주세요:

## 나의 귀인 운
(전체적인 귀인 운세 개요 3-4문장)

## 천을귀인 분석
(천을귀인의 유무에 따른 해석. 있으면 어떤 도움을 받을 수 있는지, 없으면 어떻게 보완할지)

## 문창귀인 분석
(학업, 시험, 문서 관련 운세 분석)

## 역마 분석
(이동운, 해외운, 활동력 분석)

## 귀인을 만나는 방법
(어떤 사람이 나의 귀인이 될 수 있는지, 귀인을 만나기 좋은 시기)

## 귀인 활용 조언
(귀인 운을 극대화하기 위한 구체적인 조언)`;

        const result = await geminiModel.generateContent(prompt);
        const analysis = result.response.text();

        return NextResponse.json({
            success: true,
            data: {
                saju: sajuResult,
                guiinInfo,
                analysis
            }
        });

    } catch (error) {
        console.error('Benefactor API Error:', error);
        return NextResponse.json(
            { error: 'Failed to analyze benefactor fortune', details: String(error) },
            { status: 500 }
        );
    }
}
