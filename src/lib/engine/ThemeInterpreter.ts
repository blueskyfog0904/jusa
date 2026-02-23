import { ThemeAnalysis, GyeokInfo, YongShinInfo } from './types';

// 건강 분석 데이터 (오행별 장기)
const HEALTH_MAP: Record<string, { organs: string[]; reason: string }> = {
    'Wood': { organs: ['간', '담', '신경계', '관절'], reason: '목(Wood) 기운의 불균형' },
    'Fire': { organs: ['심장', '소장', '혈액순환', '눈'], reason: '화(Fire) 기운의 불균형' },
    'Earth': { organs: ['위장', '비장', '피부', '복부'], reason: '토(Earth) 기운의 불균형' },
    'Metal': { organs: ['폐', '대장', '호흡기', '뼈'], reason: '금(Metal) 기운의 불균형' },
    'Water': { organs: ['신장', '방광', '생식기', '귀'], reason: '수(Water) 기운의 불균형' }
};

// 직업 적성 데이터 (격국별/십성별)
const CAREER_MAP: Record<string, { talent: string; keywords: string[]; jobs: string[] }> = {
    '비견': { talent: '독립/자율', keywords: ['주체성', '경쟁', '프리랜서'], jobs: ['개인사업', '운동선수', '전문직', '프리랜서'] },
    '겁재': { talent: '승부/투쟁', keywords: ['도전', '리더십', '전략'], jobs: ['투자가', '정치인', '엔터테인먼트', '스포츠'] },
    '식신': { talent: '연구/창의', keywords: ['탐구', '표현', '기획'], jobs: ['연구원', '요리사', '예술가', '개발자'] },
    '상관': { talent: '언변/예술', keywords: ['순발력', '비판', '개혁'], jobs: ['언론인', '변호사', '강사', '디자이너'] },
    '편재': { talent: '사업/유통', keywords: ['공간지각', '확장', '관리'], jobs: ['무역', '유통업', '부동산업', '경영자'] },
    '정재': { talent: '관리/재무', keywords: ['성실', '정확', '신용'], jobs: ['은행원', '회계사', '공무원', '재무관리'] },
    '편관': { talent: '권력/특수', keywords: ['책임', '봉사', '결단'], jobs: ['군인', '경찰', '의사', '정치인'] },
    '정관': { talent: '행정/조직', keywords: ['명예', '원칙', '안정'], jobs: ['공무원', '행정가', '교사', '대기업'] },
    '편인': { talent: '신비/철학', keywords: ['직관', '아이디어', '기술'], jobs: ['철학자', '종교인', '작가', '특수기술직'] },
    '정인': { talent: '학문/교육', keywords: ['지혜', '문서', '후원'], jobs: ['교수', '교사', '학자', '작가'] }
};

export class ThemeInterpreter {

    public analyze(
        elementsCounts: Record<string, number>, // { Wood: 2, Fire: 0, ... }
        gyeok: GyeokInfo
    ): ThemeAnalysis {
        return {
            health: this.analyzeHealth(elementsCounts),
            career: this.analyzeCareer(gyeok)
        };
    }

    private analyzeHealth(counts: Record<string, number>) {
        const vulnerable: any[] = [];
        const excessive: any[] = [];

        Object.entries(counts).forEach(([element, count]) => {
            const info = HEALTH_MAP[element];
            if (!info) return;

            if (count === 0) { // 고립/결핍
                vulnerable.push({
                    element,
                    organs: info.organs,
                    reason: `${element} 기운이 너무 약하거나 고립되어 해당 장기의 기능이 저하될 수 있음`
                });
            } else if (count >= 3) { // 과다 (월지 포함 여부에 따라 다르지만 단순화)
                excessive.push({
                    element,
                    organs: info.organs,
                    reason: `${element} 기운이 너무 강하여 해당 장기에 부담을 주거나 관련 질환 주의`
                });
            }
        });

        // 억부적 관점: 과다한 오행이 극하는 오행도 취약할 수 있음 (토극수: 토가 많으면 수가 다침)
        // 로직 복잡해지니 일단 단순 갯수로만 처리.
        
        return { vulnerable, excessive };
    }

    private analyzeCareer(gyeok: GyeokInfo) {
        // 격국(Gyeok)의 Key(십성)를 기반으로 추천
        const key = gyeok.key; // e.g., "편관"
        const info = CAREER_MAP[key] || CAREER_MAP['정관']; // 기본값

        return {
            talent_type: info.talent,
            keywords: info.keywords,
            recommendations: info.jobs
        };
    }
}
