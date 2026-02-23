import { getJijanggan } from '../jijanggan';
import { ManseManager } from '../manse';
import { GyeokInfo } from './types';

// 격국 해석 데이터 (예시 - 실제로는 더 풍부한 데이터 필요)
const GYEOK_DESCRIPTIONS: Record<string, { meaning: string; traits: string[] }> = {
    '식신격': {
        meaning: '타고난 재능과 연구심을 바탕으로 한 전문가형',
        traits: ['창의력', '연구', '온화함', '미식가']
    },
    '상관격': {
        meaning: '탁월한 표현력과 순발력을 지닌 혁신가형',
        traits: ['언변', '예술성', '비판적 사고', '개혁']
    },
    '편재격': {
        meaning: '넓은 시야와 사업적 수완을 지닌 활동가형',
        traits: ['경영', '유통', '공간감각', '호탕함']
    },
    '정재격': {
        meaning: '꼼꼼하고 성실하게 자산을 관리하는 관리자형',
        traits: ['성실', '저축', '현실적', '안정 추구']
    },
    '편관격': {
        meaning: '강한 책임감과 결단력으로 난관을 돌파하는 리더형',
        traits: ['카리스마', '결단력', '희생정신', '권위']
    },
    '정관격': {
        meaning: '바른 원칙과 명예를 중시하는 모범적인 지도자형',
        traits: ['준법', '명예', '합리적', '신용']
    },
    '편인격': {
        meaning: '남들이 보지 못하는 이면을 꿰뚫는 직관적인 철학자형',
        traits: ['직관력', '신비주의', '특수기술', '철학']
    },
    '정인격': {
        meaning: '지혜와 학문을 바탕으로 존경받는 학자/교육자형',
        traits: ['학문', '자비', '교육', '순수함']
    },
    '건록격': { // 비견
        meaning: '자수성가하여 자신의 입지를 스스로 세우는 독립적인 인물',
        traits: ['자립심', '추진력', '건강', '솔선수범']
    },
    '양인격': { // 겁재
        meaning: '강력한 승부욕과 투지로 목표를 쟁취하는 전사형',
        traits: ['승부욕', '프로페셔널', '급진적', '리더십']
    }
};

export class GyeokInterpreter {
    private manseManager: ManseManager;

    constructor() {
        this.manseManager = new ManseManager();
    }

    public analyze(
        monthBranch: string, 
        dayStem: string,
        yearGan: string, 
        monthGan: string,
        hourGan: string
    ): GyeokInfo {
        const jijanggan = getJijanggan(monthBranch);
        if (!jijanggan) {
            return this.getDefaultGyeok();
        }

        // 1. 투출 여부 확인 (본기 -> 중기 -> 초기 순서? 보통은 정기(본기) 우선인데, 자평진전 일부 해석은 투출한 것을 우선함)
        // 여기서는 투출한 기운 중 가장 강한 것(본기 > 중기 > 초기) 순으로 체크
        
        let targetStem = '';
        
        // 본기 투출 확인
        if (this.isProjected(jijanggan.bongi, [yearGan, monthGan, hourGan])) {
            targetStem = jijanggan.bongi;
        } 
        // 중기 투출 확인 (본기가 투출 안됐으면)
        else if (jijanggan.junggi && this.isProjected(jijanggan.junggi, [yearGan, monthGan, hourGan])) {
            targetStem = jijanggan.junggi;
        }
        // 초기(여기) 투출 확인
        else if (jijanggan.yeogi && this.isProjected(jijanggan.yeogi, [yearGan, monthGan, hourGan])) {
            targetStem = jijanggan.yeogi;
        }
        // 투출된 것이 없으면 본기를 격으로 잡음
        else {
            targetStem = jijanggan.bongi;
        }

        // 2. 십성 계산
        let tenGod = this.manseManager.calculateTenGod(dayStem, targetStem, true);
        
        // 3. 격국 명칭 변환
        // 비견 -> 건록격, 겁재 -> 양인격
        let gyeokName = tenGod + '격';
        if (tenGod === '비견') gyeokName = '건록격';
        if (tenGod === '겁재') gyeokName = '양인격';

        // 4. 정보 매핑
        const desc = GYEOK_DESCRIPTIONS[gyeokName] || {
            meaning: `${tenGod}의 성향을 강하게 타고난 사주`,
            traits: [tenGod]
        };

        return {
            key: tenGod,
            type: gyeokName,
            meaning: desc.meaning,
            traits: desc.traits
        };
    }

    private isProjected(hiddenStem: string, heavenlyStems: string[]): boolean {
        return heavenlyStems.includes(hiddenStem);
    }

    private getDefaultGyeok(): GyeokInfo {
        return {
            key: 'Unknown',
            type: '알 수 없음',
            meaning: '정보 부족',
            traits: []
        };
    }
}
