import SajuReport, { SajuReportProps } from '@/components/SajuReport';

export default function SajuReportDemo() {
    const mockData: SajuReportProps = {
        userInfo: {
            name: "홍길동",
            birthDate: "1988. 03. 15",
            birthTime: "14:30",
            gender: "Male"
        },
        pillars: {
            year: {
                gan: "戊", ji: "辰", ganKo: "무", jiKo: "진",
                ganElement: "Earth", jiElement: "Earth",
                tenGod: "비견", jiTenGod: "비견",
                twelveStar: "관대",
                shinsal: ["홍염살", "백호살"]
            },
            month: {
                gan: "乙", ji: "卯", ganKo: "을", jiKo: "묘",
                ganElement: "Wood", jiElement: "Wood",
                tenGod: "정관", jiTenGod: "정관",
                twelveStar: "제왕",
                shinsal: ["도화살"]
            },
            day: {
                gan: "甲", ji: "寅", ganKo: "갑", jiKo: "인",
                ganElement: "Wood", jiElement: "Wood",
                tenGod: "본원", jiTenGod: "비견",
                twelveStar: "건록",
                shinsal: ["망신살"]
            },
            time: {
                gan: "辛", ji: "未", ganKo: "신", jiKo: "미",
                ganElement: "Metal", jiElement: "Earth",
                tenGod: "정관", jiTenGod: "정재",
                twelveStar: "묘",
                shinsal: ["천을귀인"]
            }
        },
        fiveElements: [
            { element: "Wood", name: "목(Wood)", percentage: 45, count: 4 },
            { element: "Fire", name: "화(Fire)", percentage: 10, count: 1 },
            { element: "Earth", name: "토(Earth)", percentage: 35, count: 3 },
            { element: "Metal", name: "금(Metal)", percentage: 10, count: 1 },
            { element: "Water", name: "수(Water)", percentage: 0, count: 0 }
        ],
        details: [
            {
                category: "Personality",
                title: "성격과 기질",
                summary: "강한 추진력과 곧은 성품을 지닌 리더형 인재입니다.",
                content: [
                    "목(Wood)의 기운이 강하여 성장이 빠르고 진취적입니다.",
                    "자존심이 강하고 명예를 중요시하는 정관격의 특성을 보입니다.",
                    "한번 시작한 일은 끝을 보는 끈기가 있습니다."
                ]
            },
            {
                category: "Wealth",
                title: "재물운 분석",
                summary: "꾸준한 소득을 통해 자산을 축적하는 안정적인 흐름입니다.",
                content: [
                    "투기보다는 안정적인 저축과 투자가 적합합니다.",
                    "30대 중반부터 재물운이 크게 상승하는 흐름입니다.",
                    "토(Earth) 기운의 도움으로 부동산 관련 운이 좋습니다."
                ]
            },
            {
                category: "Career",
                title: "직업 적성",
                summary: "조직 생활이나 공직, 교육 분야에서 두각을 나타냅니다.",
                content: [
                    "체계적인 시스템이 갖춰진 대기업이나 공무원이 적합합니다.",
                    "남을 가르치거나 이끄는 교육/지도자 분야도 길합니다.",
                    "명예를 추구하는 직업에서 큰 성취를 이룹니다."
                ]
            },
             {
                category: "General",
                title: "종합 총평",
                summary: "초년보다는 중년 이후가 더욱 빛나는 대기만성형 사주입니다.",
                content: [
                    "전체적으로 목과 토의 균형이 조화롭습니다.",
                    "부족한 수(Water) 기운을 보완하기 위해 유연한 사고가 필요합니다.",
                    "인내심을 가지고 꾸준히 노력하면 반드시 결실을 맺습니다."
                ]
            }
        ],
        fortuneFlow: [
            { age: 10, year: 1998, gan: "丙", ji: "辰", tenGod: "식신", description: "학업운이 상승하고 새로운 재능을 발견하는 시기" },
            { age: 20, year: 2008, gan: "丁", ji: "巳", tenGod: "상관", description: "활동력이 왕성해지고 여러 경험을 쌓는 시기" },
            { age: 30, year: 2018, gan: "戊", ji: "午", tenGod: "편재", description: "사회적 활동이 활발해지고 재물의 기틀을 마련" },
            { age: 40, year: 2028, gan: "己", ji: "未", tenGod: "정재", description: "안정적인 기반 위에 자산이 늘어나는 황금기" },
            { age: 50, year: 2038, gan: "庚", ji: "申", tenGod: "편관", description: "명예가 드높아지고 사회적 지위가 상승함" }
        ]
    };

    return <SajuReport {...mockData} />;
}
