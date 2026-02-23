export interface GyeokInfo {
    // 예: "편인격", "건록격"
    key: string; 
    type: string;
    // 의미 해석
    meaning: string;
    // 관련 특성 태그
    traits: string[];
}

export interface YongShinInfo {
    // 용신 산출 로직 타입 (예: "억부용신", "조후용신", "통관용신")
    logic_type: string;
    // 가장 필요한 오행 (용신)
    primary: string;
    // 두 번째로 필요한 오행 (희신)
    secondary: string;
    // 피해야 할 오행 (기신)
    worst: string;
    // 피해야 할 오행 2 (구신) - optional
    worst_secondary?: string;
    // 선정 사유
    explanation: string;
}

export interface JohuInfo {
    // 계절 (예: "신월(가을)")
    season: string;
    // 온도/습도 상태 (예: "조열함", "한습함")
    temperature: string;
    // 조언
    advice: string;
}

export interface PillarInterpretation {
    korean: string;        // 예: "연주", "일주"
    gan_ji: string;       // 예: "갑자"
    age_range: string;    // 예: "0~19세"
    meaning: string;      // 예: "조상, 초년운"
    ten_god: {
        gan: string;
        ji: string;
    };
    twelve_luck: string;  // 12운성
    jijanggan: {          // 지장간 (支藏干)
        bongi: string;    // 본기
        junggi?: string;  // 중기
        yeogi?: string;   // 여기
        all_hanja?: string; // 한자 표기 (예: "辛丁戊")
    };
    napeum: {             // 납음 (納音)
        name: string;     // 예: "해중금"
        element: string;  // 예: "금"
    };
    shinsals: {
        standard_12: string[]; // 연지 기준 + 일지 기준
        special: string[];     // 기타 신살
        meaning?: string[];     // 신살 해석 요약
    };
    is_me?: boolean;      // 일주 여부
}

export interface InteractionResult {
    type: string;        // 예: "삼합(인오술)", "자오충"
    pillars: string[];   // 예: ["year", "day"]
    result_element?: string; // 합화 오행 (예: "화(Fire)")
    effect?: string;     // 예: "화 기운 강화", "문서 운 불안"
    interpretation: string; // 자연어 해석
}

export interface ThemeAnalysis {
    health: {
        vulnerable: {
            element: string;
            organs: string[];
            reason: string;
        }[];
        excessive: {
            element: string;
            organs: string[];
            reason: string;
        }[];
    };
    career: {
        talent_type: string;
        keywords: string[];
        recommendations: string[];
    };
}
// ===== 운세 타입 (Fortune Types) =====

/** 대운 아이템 */
export interface DaewoonItem {
    age: number;              // 시작 나이
    gan: string;              // 천간
    ji: string;               // 지지
    ganElement: string;       // 천간 오행 (Wood, Fire, Earth, Metal, Water)
    jiElement: string;        // 지지 오행
    tenGod: string;           // 천간 십성
    jiTenGod: string;         // 지지 십성
    luckStar: string;         // 12운성
    twelveShinsal: string[];  // 12신살
    direction: string;        // 순행/역행
    transitionDate?: string;  // 🆕 대운 교체 날짜 (YYYY-MM-DD)
    isTransitionPeriod?: boolean; // 🆕 교운기 여부 (전후 1년)
}

/** 세운 아이템 (연도별 운세) */
export interface SewoonItem {
    year: number;             // 양력 연도
    age: number;              // 만 나이
    koreanAge: number;        // 한국 나이
    gan: string;              // 천간
    ji: string;               // 지지
    ganElement: string;       // 천간 오행
    jiElement: string;        // 지지 오행
    tenGod: string;           // 천간 십성
    jiTenGod: string;         // 지지 십성
    luckStar: string;         // 12운성
    twelveShinsal: string[];  // 12신살
}

/** 월운 아이템 (월별 운세) */
export interface WolwoonItem {
    month: number;            // 1-12월
    gan: string;              // 천간
    ji: string;               // 지지
    ganElement: string;       // 천간 오행
    jiElement: string;        // 지지 오행
    tenGod: string;           // 천간 십성
    jiTenGod: string;         // 지지 십성
    luckStar: string;         // 12운성
    twelveShinsal: string[];  // 12신살
}

/** 운세 데이터 */
export interface FortuneData {
    daewoon: DaewoonItem[];   // 대운 (10년 주기)
    sewoon: SewoonItem[];     // 세운 (연도별)
    wolwoon: WolwoonItem[];   // 월운 (현재 연도 기준)
    major_luck_precision?: {  // 🆕 정밀 대운 정보
        precision_age: number;        // 소수점 대운수 (예: 9.2)
        first_transition_date: string; // 첫 대운 교체 날짜
        is_transition_period: boolean; // 현재 교운기 여부
        days_to_prev_term: number;     // 이전 절입일까지 일수
        days_to_next_term: number;     // 다음 절입일까지 일수
    };
}

// ===== 특수 관계 타입 (Special Relations) =====

/** 특수 관계 (귀문관살, 원진) */
export interface SpecialRelationItem {
    type: '귀문관살' | '원진';
    branches: [string, string];
    positions: [string, string];
    description: string;
}

// ===== 에너지 밀도 타입 (Energy Depth) =====

/** 통근 상세 */
export interface RootingDetailItem {
    position: string;           // 뿌리 내린 지지 위치
    branch: string;             // 지지
    jijanggan: string;          // 통근한 지장간
    jijangganType: 'bongi' | 'junggi' | 'yeogi';
    strength: number;           // 강도 점수
}

/** 통근 결과 */
export interface RootingItem {
    stem: string;               // 천간
    position: string;           // 천간 위치
    element: string;            // 천간 오행
    roots: RootingDetailItem[];
    totalPower: number;         // 총 통근력 (0-100+)
    isRooted: boolean;
}

/** 투출 결과 */
export interface TuchulItem {
    jijanggan: string;
    jijangganType: 'bongi' | 'junggi' | 'yeogi';
    branchPosition: string;
    branch: string;
    revealedAt: string;
    element: string;
    strength: number;
}

/** 에너지 밀도 분석 */
export interface EnergyDepthData {
    rooting: RootingItem[];
    tuchul: TuchulItem[];
    summary: {
        strongRoots: string[];
        weakRoots: string[];
        unrooted: string[];
        revealed: string[];
    };
}

export interface InterpretedManse {
    core_engine: {
        gyeok: GyeokInfo;
        yong_shin: YongShinInfo;
        jo_hu: JohuInfo;
    };
    pillars: {
        year: PillarInterpretation;
        month: PillarInterpretation;
        day: PillarInterpretation;
        hour: PillarInterpretation | null;  // 시간 미상 시 null
    };
    indicators: {            // 지표 데이터
        gongmang: {
            day_based: [string, string];   // 일주 기준 공망
            year_based: [string, string];  // 년주 기준 공망
            resolved?: string[];           // 🆕 탈공망된 지지
        };
        wollyeong: string;   // 월령 (月令)
        element_counts: {    // 오행 분포 수치
            목: number;      // Wood
            화: number;      // Fire
            토: number;      // Earth
            금: number;      // Metal
            수: number;      // Water
        };
    };
    interactions: {
        hap: InteractionResult[];
        chung: InteractionResult[];
        hyeong: InteractionResult[];
        pa: InteractionResult[];
        hae: InteractionResult[];
    };
    theme_analysis: ThemeAnalysis;
    
    // 특수 관계 (귀문관살, 원진)
    special_relations?: SpecialRelationItem[];
    
    // 에너지 밀도 분석 (통근, 투출)
    energy_depth?: EnergyDepthData;
    
    // 운세 데이터 (Fortune)
    fortune?: FortuneData;
    
    // Metadata passed through
    name: string;
    gender: string;
    birth_date: string;
}

