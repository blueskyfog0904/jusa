import { YongShinInfo, JohuInfo } from './types';
import { STEM_INFO, BRANCH_INFO } from '../manse';
import { getWollyeongInfo } from '../jijanggan';

const ELEMENTS = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
const KOREAN_ELEMENTS: Record<string, string> = {
    'Wood': '목', 'Fire': '화', 'Earth': '토', 'Metal': '금', 'Water': '수'
};

export class YongShinInterpreter {
    
    public analyze(
        sajuCharacters: { gan: string; ji: string }[], // 4주 [Year, Month, Day, Hour]
        dayStem: string
    ): { yongShin: YongShinInfo; johu: JohuInfo } {
        const dayElement = STEM_INFO[dayStem].element;
        const monthBranch = sajuCharacters[1].ji; // 월지
        
        // 1. 오행 분포 및 세력 계산 (가중치 적용)
        const scores = this.calculateStrengthScores(sajuCharacters, dayElement, monthBranch);
        const { isStrong, strengthType, explanation: strengthExpl } = scores;

        // 2. 조후 분석 (계절)
        const johu = this.analyzeJohu(monthBranch, scores.totalCounts);
        
        // 3. 용신 선정
        // 기본 억부 용신
        let primary = '';
        let secondary = '';
        let worst = '';
        let logicType = '억부용신';
        let explanation = '';

        if (isStrong) {
            // 신강: 식상(설기), 재성(소모), 관성(억제) 중 하나를 씀
            // 관성이 있으면 억제(Control) 우선, 없으면 식상(Drain)
            // 식재관 중 세력이 너무 미약하지 않은 것을 선택
            
            // 단순화: 식재관(Drain, Control, Wealth) 중 점수가 있는 것 찾기
            // 우선순위: 관(Metal/Water/.. 극하는 오행) > 식(생하는 오행) > 재(극 당하는 오행)
            
            const controlElem = this.getControllingElement(dayElement); // 관성
            const drainElem = this.getDrainingElement(dayElement); // 식상
            const wealthElem = this.getWealthElement(dayElement); // 재성

            if (scores.elementScores[controlElem] > 0) {
                primary = controlElem;
                secondary = wealthElem; // 재생관
                explanation = `일간(${KOREAN_ELEMENTS[dayElement]})의 세력이 강하여 나를 제어하는 ${KOREAN_ELEMENTS[controlElem]} 기운을 용신으로 삼습니다.`;
            } else if (scores.elementScores[drainElem] > 0) {
                primary = drainElem;
                secondary = wealthElem; // 식상생재
                explanation = `일간이 강하지만 관성이 부족하여, 힘을 빼주는 ${KOREAN_ELEMENTS[drainElem]} 기운을 용신으로 삼습니다.`;
            } else {
                primary = wealthElem;
                secondary = drainElem;
                explanation = `강한 기운을 ${KOREAN_ELEMENTS[wealthElem]} 기운으로 다스려야 합니다.`;
            }
            worst = this.getSupportingElement(dayElement); // 인성은 기신
        } else {
            // 신약: 인성(생조), 비겁(부조) 필요
            const supportElem = this.getSupportingElement(dayElement); // 인성
            const sameElem = dayElement; // 비겁

            // 관살이 많아서 신약하면 인성 용신
            // 식상이 많아서 신약하면 인성 용신
            // 재성이 많아서 신약하면 비겁 용신 (득비리재)
            
            // 단순화: 인성 우선, 없으면 비겁
            if (scores.elementScores[supportElem] > 0) {
                primary = supportElem;
                secondary = sameElem;
                explanation = `일간이 약하여 나를 돕는 ${KOREAN_ELEMENTS[supportElem]} 기운(인성)이 가장 필요합니다.`;
            } else {
                primary = sameElem;
                secondary = supportElem;
                explanation = `일간이 약하고 고립되어, 같은 ${KOREAN_ELEMENTS[sameElem]} 기운(동료)의 도움이 절실합니다.`;
            }
            worst = this.getControllingElement(dayElement); // 관성은 기신 (이미 약하므로)
        }

        // 4. 조후 보정
        // 너무 춥거나(겨울) 너무 더우면(여름) 조후가 1순위
        const { isUrgent, requiredElement } = johu;
        if (isUrgent && requiredElement) {
            logicType = '조후용신';
            primary = requiredElement;
            // 희신 추천 (조후를 돕는 오행)
            secondary = this.getSupportingElement(requiredElement); 
            explanation = `계절적 영향(${johu.season})으로 ${johu.advice}`;
            
            // 기신: 조후를 방해하는 오행 (예: 화가 필요한데 수)
            worst = this.getControllingElement(requiredElement);
        }

        return {
            yongShin: {
                logic_type: logicType,
                primary: KOREAN_ELEMENTS[primary] || primary,
                secondary: KOREAN_ELEMENTS[secondary] || secondary,
                worst: KOREAN_ELEMENTS[worst] || worst,
                explanation: `${explanation} (신강약: ${strengthExpl})`
            },
            johu: {
                season: johu.season,
                temperature: johu.temperature,
                advice: johu.advice
            }
        };
    }

    private calculateStrengthScores(
        pillars: { gan: string; ji: string }[], 
        dayElement: string, 
        monthBranch: string
    ) {
        const elementScores: Record<string, number> = {
            'Wood': 0, 'Fire': 0, 'Earth': 0, 'Metal': 0, 'Water': 0
        };
        const totalCounts: Record<string, number> = { ...elementScores };

        // 가중치: 월지 3.0, 일지 2.0, 천간 1.0, 나머지 지지 1.0
        // (단순화된 모델)
        
        pillars.forEach((p, index) => {
            const ganElem = STEM_INFO[p.gan].element;
            const jiElem = BRANCH_INFO[p.ji].element;
            
            // 천간 점수
            elementScores[ganElem] += 1.0;
            totalCounts[ganElem] += 1;

            // 지지 점수
            let jiScore = 1.0;
            if (index === 1) jiScore = 3.0; // 월지
            if (index === 2) jiScore = 2.0; // 일지
            
            elementScores[jiElem] += jiScore;
            totalCounts[jiElem] += 1;
        });

        // 내 세력 (비겁 + 인성) vs 남의 세력 (식재관)
        const supportElem = this.getSupportingElement(dayElement);
        const myScore = elementScores[dayElement] + elementScores[supportElem];
        const otherScore = Object.values(elementScores).reduce((a, b) => a + b, 0) - myScore;

        const isStrong = myScore >= otherScore; // 과반 이상이면 신강

        return {
            isStrong,
            myScore,
            otherScore,
            elementScores,
            totalCounts,
            strengthType: isStrong ? '신강(Strong)' : '신약(Weak)',
            explanation: isStrong 
                ? `내 세력(${myScore.toFixed(1)})이 상대 세력(${otherScore.toFixed(1)})보다 강함` 
                : `내 세력(${myScore.toFixed(1)})이 상대 세력(${otherScore.toFixed(1)})보다 약함`
        };
    }

    private analyzeJohu(monthBranch: string, counts: Record<string, number>) {
        // 계절 판단
        const monthMap: Record<string, string> = {
            '인': '봄', '묘': '봄', '진': '봄(환절기)',
            '사': '여름', '오': '여름', '미': '여름(환절기)',
            '신': '가을', '유': '가을', '술': '가을(환절기)',
            '해': '겨울', '자': '겨울', '축': '겨울(환절기)'
        };
        const season = monthMap[monthBranch] || '알 수 없음';
        
        let temperature = '평이함';
        let advice = '특별한 조후 문제가 없습니다.';
        let isUrgent = false;
        let requiredElement = '';

        // 여름생 (사오미)
        if (['사', '오', '미'].includes(monthBranch)) {
            temperature = '조열함(Hot/Dry)';
            // 수 기운이 시급함
            if (counts['Water'] < 2) { // 수가 부족하면
                isUrgent = true;
                requiredElement = 'Water';
                advice = '사주가 뜨겁고 건조하여 수(Water) 기운으로 열기를 식혀야 합니다.';
            } else {
                advice = '여름생이나 수 기운이 적절하여 조후가 갖추어졌습니다.';
            }
        }
        // 겨울생 (해자축)
        else if (['해', '자', '축'].includes(monthBranch)) {
            temperature = '한습함(Cold/Wet)';
            // 화 기운이 시급함
            if (counts['Fire'] < 2) { // 화가 부족하면
                isUrgent = true;
                requiredElement = 'Fire';
                advice = '사주가 춥고 습하여 화(Fire) 기운으로 온기를 불어넣어야 합니다.';
            } else {
                advice = '겨울생이나 화 기운이 적절하여 조후가 갖추어졌습니다.';
            }
        }

        return { season: `${monthBranch}월(${season})`, temperature, advice, isUrgent, requiredElement };
    }

    // Helper functions for Element cycle
    private getSupportingElement(elem: string): string { // 인성 (나를 생함)
        const idx = ELEMENTS.indexOf(elem);
        return ELEMENTS[(idx + 4) % 5]; // Previous element
    }
    
    private getDrainingElement(elem: string): string { // 식상 (내가 생함)
        const idx = ELEMENTS.indexOf(elem);
        return ELEMENTS[(idx + 1) % 5]; // Next element
    }

    private getWealthElement(elem: string): string { // 재성 (내가 극함)
        const idx = ELEMENTS.indexOf(elem);
        return ELEMENTS[(idx + 2) % 5];
    }
    
    private getControllingElement(elem: string): string { // 관성 (나를 극함)
        const idx = ELEMENTS.indexOf(elem);
        return ELEMENTS[(idx + 3) % 5];
    }
}
