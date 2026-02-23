import KoreanLunarCalendar from 'korean-lunar-calendar';
import { calculateDaewoonStartAge as calculateDaewoonStartAgeAstro, getSolarTermMonth } from './solarTermsAstro';
import { getFortuneShinsalArray } from './twelveShinsal';

export const HEAVENLY_STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
export const EARTHLY_BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

// Aliases for convenience
export const STEMS = HEAVENLY_STEMS;
export const BRANCHES = EARTHLY_BRANCHES;



// ... existing code ...

// ... existing code ...

export const STEM_INFO: Record<string, { element: string, yinYang: string }> = {
    '갑': { element: 'Wood', yinYang: '+' },
    '을': { element: 'Wood', yinYang: '-' },
    '병': { element: 'Fire', yinYang: '+' },
    '정': { element: 'Fire', yinYang: '-' },
    '무': { element: 'Earth', yinYang: '+' },
    '기': { element: 'Earth', yinYang: '-' },
    '경': { element: 'Metal', yinYang: '+' },
    '신': { element: 'Metal', yinYang: '-' }, // 辛
    '임': { element: 'Water', yinYang: '+' },
    '계': { element: 'Water', yinYang: '-' },
};

export const BRANCH_INFO: Record<string, { element: string, yinYang: string }> = {
    '자': { element: 'Water', yinYang: '+' }, 
    '축': { element: 'Earth', yinYang: '-' },
    '인': { element: 'Wood', yinYang: '+' },
    '묘': { element: 'Wood', yinYang: '-' },
    '진': { element: 'Earth', yinYang: '+' },
    '사': { element: 'Fire', yinYang: '-' }, 
    '오': { element: 'Fire', yinYang: '+' }, 
    '미': { element: 'Earth', yinYang: '-' },
    '신': { element: 'Metal', yinYang: '+' }, 
    '유': { element: 'Metal', yinYang: '-' },
    '술': { element: 'Earth', yinYang: '+' },
    '해': { element: 'Water', yinYang: '-' }, 
};


export interface Pillar {
    gan: string; // Stem
    ji: string;  // Branch
    tenGod?: string; // 십성 relative to Day Master (Stem vs Stem)
    jiTenGod?: string; // 십성 relative to Day Master (Stem vs Branch)
}

export interface SajuResult {
    year: Pillar;
    month: Pillar;
    day: Pillar;
    hour: Pillar;
    gender: string;
    birthDate: string;
    timeUnknown?: boolean;  // 시간 미상 여부 (삼주 분석용)
    nominalDate?: {
        year: number;
        month: number;
        day: number;
        hour: number;
        minute: number;
    };
}

export interface DaewoonPillar {
    gan: string;          // 천간
    ji: string;           // 지지
    startAge: number;     // 시작 나이
    endAge: number;       // 종료 나이
    tenGod: string;       // 천간 십성
    jiTenGod: string;     // 지지 십성
    twelveShinsal: string[];  // 12신살 (년지/일지 기준)
}

export interface DaewoonResult {
    startAge: number;        // 대운 시작 나이
    direction: '순행' | '역행';  // 순행(남양/여음) or 역행(남음/여양)
    pillars: DaewoonPillar[];   // 8-10개의 대운 기둥
}

export class ManseManager {
    private calendar: KoreanLunarCalendar;

    constructor() {
        this.calendar = new KoreanLunarCalendar();
    }

    public calculate(birthDate: Date, gender: string = 'male'): SajuResult {
        const year = birthDate.getFullYear();
        const month = birthDate.getMonth() + 1;
        const day = birthDate.getDate();
        const hour = birthDate.getHours();
        const minute = birthDate.getMinutes();

        this.calendar.setSolarDate(year, month, day);
        
        const gapja = this.calendar.getKoreanGapja();
        
        const yearGanji = gapja.year.replace('년', '');
        // const monthGanji = gapja.month.replace('월', ''); // DEPRECATED: Standard Lunar Month logic is inaccurate for Jeolgi
        const dayGanji = gapja.day.replace('일', '');

        const yearPillar = this.parseGanji(yearGanji);
        // Correctly calculate Month Pillar using Solar Terms
        const solarTermMonth = getSolarTermMonth(birthDate);
        const monthBranch = solarTermMonth.branch;
        
        // Calculate Month Stem based on Year Stem (Nyeon-Du-Beop)
        const yearStemIndex = HEAVENLY_STEMS.indexOf(yearPillar.gan);
        // Formula: ((YearStem % 5) * 2 + 2 + (SajuMonth - 1)) % 10
        // SajuMonth: In(1) ... Ja(11), Chuk(12)
        const baseStemIndex = (yearStemIndex % 5) * 2 + 2; // Stem for In-Month (Tiger)
        const monthOffset = solarTermMonth.sajuMonth - 1;
        const monthStemIndex = (baseStemIndex + monthOffset) % 10;
        const monthStem = HEAVENLY_STEMS[monthStemIndex];
        
        const monthPillar: Pillar = { gan: monthStem, ji: monthBranch };

        const dayPillar = this.parseGanji(dayGanji);

        const hourPillar = this.calculateHourPillar(dayPillar.gan, hour, minute);

        // Assign Ten Gods based on Day Stem
        const dayStem = dayPillar.gan; // Day Stem (Day Master)
        
        // Calculate Stem Ten Gods
        yearPillar.tenGod = this.calculateTenGod(dayStem, yearPillar.gan, true);
        monthPillar.tenGod = this.calculateTenGod(dayStem, monthPillar.gan, true);
        dayPillar.tenGod = "비견"; 
        hourPillar.tenGod = this.calculateTenGod(dayStem, hourPillar.gan, true);
        
        // Calculate Branch Ten Gods
        yearPillar.jiTenGod = this.calculateTenGod(dayStem, yearPillar.ji, false);
        monthPillar.jiTenGod = this.calculateTenGod(dayStem, monthPillar.ji, false);
        dayPillar.jiTenGod = this.calculateTenGod(dayStem, dayPillar.ji, false);
        hourPillar.jiTenGod = this.calculateTenGod(dayStem, hourPillar.ji, false);
        
        return {
            year: yearPillar,
            month: monthPillar,
            day: dayPillar,
            hour: hourPillar,
            gender: gender,
            birthDate: birthDate.toISOString(),
            nominalDate: {
                year,
                month,
                day,
                hour,
                minute
            }
        };
    }

    private parseGanji(ganji: string): Pillar {
        return {
            gan: ganji.charAt(0),
            ji: ganji.charAt(1)
        };
    }

    private calculateHourPillar(dayGan: string, hourStr: number, minute: number): Pillar {
        let branchIndex = Math.floor(((hourStr + 1) % 24) / 2);
        const branch = EARTHLY_BRANCHES[branchIndex];

        const dayStemIndex = HEAVENLY_STEMS.indexOf(dayGan);
        const stemIndex = ((dayStemIndex % 5) * 2 + branchIndex) % 10;
        const stem = HEAVENLY_STEMS[stemIndex];
        
        return { gan: stem, ji: branch };
    }
    
    // targetIsStem: boolean. true if target is Stem, false if Branch.
    public calculateTenGod(dayStem: string, target: string, targetIsStem: boolean = true): string {
        const dayInfo = STEM_INFO[dayStem];
        const targetInfo = targetIsStem ? STEM_INFO[target] : BRANCH_INFO[target];
        
        if (!dayInfo || !targetInfo) return '';

        const isSamePolarity = dayInfo.yinYang === targetInfo.yinYang;
        const e1 = dayInfo.element;
        const e2 = targetInfo.element;
        
        // Relation Logic
        if (e1 === e2) return isSamePolarity ? '비견' : '겁재';
        if (this.produces(e1, e2)) return isSamePolarity ? '식신' : '상관';
        if (this.controls(e1, e2)) return isSamePolarity ? '편재' : '정재';
        if (this.controls(e2, e1)) return isSamePolarity ? '편관' : '정관';
        if (this.produces(e2, e1)) return isSamePolarity ? '편인' : '정인';
        
        return '';
    }
    
    private produces(e1: string, e2: string): boolean {
        const order = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
        const i1 = order.indexOf(e1);
        const i2 = order.indexOf(e2);
        return (i1 + 1) % 5 === i2;
    }
    
    private controls(e1: string, e2: string): boolean {
        // Wood->Earth->Water->Fire->Metal->Wood
        const order = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
        const i1 = order.indexOf(e1);
        const i2 = order.indexOf(e2);
        return (i1 + 2) % 5 === i2;
    }

    public calculateMonthlyFortune(targetYear: number, dayStem: string): Array<{ month: number, gan: string, ji: string, tenGod: string, jiTenGod: string }> {
        const results = [];
        
        // Iterate from Month 1 to 12
        for (let m = 1; m <= 12; m++) {
            // Use 15th day to safely get the month's pillar (approximate, usually fits solar term)
            // Note: Accurate Saju month starts from Jeolgi. korean-lunar-calendar handles generic solar/lunar mapping.
            // However, typical Ganji calendar month might differ slightly. 
            // We rely on getKoreanGapja for the given solar date.
            
            this.calendar.setSolarDate(targetYear, m, 15);
            const gapja = this.calendar.getKoreanGapja();
            const monthGanji = gapja.month.replace('월', '');
            const pillar = this.parseGanji(monthGanji);
            
            // Calculate Ten God relation
            const tenGod = this.calculateTenGod(dayStem, pillar.gan, true);
            const jiTenGod = this.calculateTenGod(dayStem, pillar.ji, false);
            
            results.push({
                month: m,
                gan: pillar.gan,
                ji: pillar.ji,
                tenGod,
                jiTenGod
            });
        }
        
        return results;
    }

    /**
     * 대운 시작 나이 정밀 계산 (VSOP87 절입일 기반)
     * @param birthDate 생년월일
     * @param isForward 순행 여부
     */
    private calculateDaewoonStartAge(birthDate: Date, isForward: boolean): number {
        // solarTermsAstro 모듈의 정밀 계산 사용
        const result = calculateDaewoonStartAgeAstro(birthDate, isForward);
        return result.startAge;
    }

    /**
     * 대운(大運) 계산 - 10년 주기 운세
     * @param birthDate 생년월일시
     * @param gender 성별 ('male' | 'female')
     * @param monthPillar 월주
     * @param dayStem 일간
     * @param yearStem 년간 (음양 판단용)
     * @param yearBranch 년지 (12신살 계산용)
     * @param dayBranch 일지 (12신살 계산용)
     */
    public calculateDaewoon(
        birthDate: Date,
        gender: string,
        monthPillar: Pillar,
        dayStem: string,
        yearStem: string,
        yearBranch: string = '',
        dayBranch: string = ''
    ): DaewoonResult {
        // 1. 순행/역행 판단
        // 남자 + 양간 년주 = 순행, 남자 + 음간 년주 = 역행
        // 여자 + 음간 년주 = 순행, 여자 + 양간 년주 = 역행
        const yearStemInfo = STEM_INFO[yearStem];
        const isYangYear = yearStemInfo?.yinYang === '+';
        const isMale = gender === 'male';
        
        const isForward = (isMale && isYangYear) || (!isMale && !isYangYear);
        const direction: '순행' | '역행' = isForward ? '순행' : '역행';

        // 2. 대운 시작 나이 계산 (절입일 기반 정밀 계산)
        // 동적 import를 피하고 inline으로 계산
        const startAge = this.calculateDaewoonStartAge(birthDate, isForward);


        // 3. 대운 기둥 생성 (11개 = 109세까지)
        const pillars: DaewoonPillar[] = [];
        const monthGanIndex = HEAVENLY_STEMS.indexOf(monthPillar.gan);
        const monthJiIndex = EARTHLY_BRANCHES.indexOf(monthPillar.ji);

        for (let i = 0; i < 11; i++) {
            let ganIndex: number;
            let jiIndex: number;

            if (isForward) {
                // 순행: 월주에서 순방향으로
                ganIndex = (monthGanIndex + i + 1) % 10;
                jiIndex = (monthJiIndex + i + 1) % 12;
            } else {
                // 역행: 월주에서 역방향으로
                ganIndex = (monthGanIndex - i - 1 + 10) % 10;
                jiIndex = (monthJiIndex - i - 1 + 12) % 12;
            }

            const gan = HEAVENLY_STEMS[ganIndex];
            const ji = EARTHLY_BRANCHES[jiIndex];
            const cycleStartAge = startAge + (i * 10);
            const cycleEndAge = cycleStartAge + 9;
            
            // 12신살 계산 (년지/일지 제공된 경우에만)
            const twelveShinsal = (yearBranch && dayBranch)
                ? getFortuneShinsalArray(yearBranch, dayBranch, ji)
                : [];

            pillars.push({
                gan,
                ji,
                startAge: cycleStartAge,
                endAge: cycleEndAge,
                tenGod: this.calculateTenGod(dayStem, gan, true),
                jiTenGod: this.calculateTenGod(dayStem, ji, false),
                twelveShinsal
            });
        }

        return {
            startAge,
            direction,
            pillars
        };
    }

    /**
     * 세운(歲運) 계산 - 연도별 운세
     * @param targetYear 대상 연도
     * @param dayStem 일간
     */
    public calculateYearlyFortune(targetYear: number, dayStem: string): {
        year: number;
        gan: string;
        ji: string;
        tenGod: string;
        jiTenGod: string;
    } {
        this.calendar.setSolarDate(targetYear, 6, 15); // 중간 날짜 사용
        const gapja = this.calendar.getKoreanGapja();
        const yearGanji = gapja.year.replace('년', '');
        const pillar = this.parseGanji(yearGanji);

        return {
            year: targetYear,
            gan: pillar.gan,
            ji: pillar.ji,
            tenGod: this.calculateTenGod(dayStem, pillar.gan, true),
            jiTenGod: this.calculateTenGod(dayStem, pillar.ji, false)
        };
    }

    /**
     * 현재 대운 찾기
     * @param daewoon 대운 결과
     * @param currentAge 현재 나이
     */
    public getCurrentDaewoon(daewoon: DaewoonResult, currentAge: number): DaewoonPillar | null {
        return daewoon.pillars.find(p => currentAge >= p.startAge && currentAge <= p.endAge) || null;
    }
}
