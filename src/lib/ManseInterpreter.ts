import { ManseManager, STEM_INFO, BRANCH_INFO } from './manse';
import { calculateDaewoonStartAge as getDaewoonPrecision, calculateDaewoonTransitionDates } from './solarTermsAstro';
import { 
    GyeokInterpreter, 
    YongShinInterpreter, 
    PillarInterpreter, 
    InteractionInterpreter, 
    ThemeInterpreter,
    InterpretedManse,
    DaewoonItem
} from './engine';
import { analyzeRelations } from './relations';
import { detectAllSinsal } from './sinsal';
import { analyzeGongmangFull } from './gongmang';
import { getWollyeong } from './jijanggan';
import { calculateYearlyFortunes, calculateMonthlyFortunes } from './fortune';
import { getTwelveLuckStar } from './twelveLuckStars';
import { getFortuneShinsalArray } from './twelveShinsal';
import { analyzeSpecialRelations } from './specialRelations';
import { analyzeEnergyDepth } from './energyDepth';

/**
 * 만세력 해석 통합 엔진
 * 관찰 중심의 데이터를 해석 중심의 데이터로 변환
 */
export class ManseInterpreter {
    private manse: ManseManager;
    private gyeokEngine: GyeokInterpreter;
    private yongShinEngine: YongShinInterpreter;
    private pillarEngine: PillarInterpreter;
    private interactionEngine: InteractionInterpreter;
    private themeEngine: ThemeInterpreter;

    constructor() {
        this.manse = new ManseManager();
        this.gyeokEngine = new GyeokInterpreter();
        this.yongShinEngine = new YongShinInterpreter();
        this.pillarEngine = new PillarInterpreter();
        this.interactionEngine = new InteractionInterpreter();
        this.themeEngine = new ThemeInterpreter();
    }

    public async interpret(
        name: string, 
        birthDate: Date, 
        gender: string = 'male',
        timeUnknown: boolean = false
    ): Promise<InterpretedManse> {
        // 1. 기본 만세력 산출 (Raw Data)
        const saju = this.manse.calculate(birthDate, gender);
        
        // 2. 사주 4기둥 데이터 추출 (Engine 입력용)
        // 시간 미상 시 시주 제외 (삼주 분석)
        const sajuCharacters = timeUnknown 
            ? [
                { gan: saju.year.gan, ji: saju.year.ji },
                { gan: saju.month.gan, ji: saju.month.ji },
                { gan: saju.day.gan, ji: saju.day.ji }
            ]
            : [
                { gan: saju.year.gan, ji: saju.year.ji },
                { gan: saju.month.gan, ji: saju.month.ji },
                { gan: saju.day.gan, ji: saju.day.ji },
                { gan: saju.hour.gan, ji: saju.hour.ji }
            ];

        // 3. 엔진별 분석 실행
        
        // 3-1. 격국 분석
        // 월지, 일간, 천간들 필요 (시간 미상 시 시간 천간 제외)
        const gyeok = this.gyeokEngine.analyze(
            saju.month.ji,
            saju.day.gan,
            saju.year.gan,
            saju.month.gan,
            timeUnknown ? '' : saju.hour.gan
        );

        // 3-2. 용신 및 조후 분석
        // 오행 분포 계산을 위해 내부적으로 점수 계산 로직 수행
        const { yongShin, johu } = this.yongShinEngine.analyze(sajuCharacters, saju.day.gan);

        // 3-3. 기둥별 구조 및 신살 분석
        const pillars = this.pillarEngine.analyze(saju, timeUnknown);

        // 3-4. 합충형파해 상호작용 분석
        // relations.ts의 로직을 먼저 돌리고, 그 결과를 해석
        // 시간 미상 시 시주 제외
        const relationsRaw = analyzeRelations(timeUnknown ? {
            year: { gan: saju.year.gan, ji: saju.year.ji },
            month: { gan: saju.month.gan, ji: saju.month.ji },
            day: { gan: saju.day.gan, ji: saju.day.ji }
        } : {
            year: { gan: saju.year.gan, ji: saju.year.ji },
            month: { gan: saju.month.gan, ji: saju.month.ji },
            day: { gan: saju.day.gan, ji: saju.day.ji },
            hour: { gan: saju.hour.gan, ji: saju.hour.ji }
        });
        const interactions = this.interactionEngine.analyze(relationsRaw);

        // 3-4-1. 기타 신살 (귀인 등) 분석 및 분배
        // ManseManager에는 신살 로직이 없으므로 sinsal.ts의 detectAllSinsal 사용
        // detectAllSinsal은 SajuResult 구조가 아니라 개별 파라미터를 원할 수 있음. 확인 필요.
        // detectAllSinsal(saju: SajuResult) 형태라면 그대로 전달.
        // 기존 코드(manse.ts 등) 확인 결과 analyze/route.ts에서 detectAllSinsal(sajuResult)로 호출함.
        const specialSinsals = detectAllSinsal(saju, gender);
        
        // 분배
        const posMap: Record<string, 'year' | 'month' | 'day' | 'hour'> = {
            '년': 'year', '월': 'month', '일': 'day', '시': 'hour'
        };

        specialSinsals.forEach(s => {
            s.positions.forEach(pos => {
                // '월-일' 같은 복합 위치는 분리해서 처리? 일단 단순 매핑만.
                // 귀문관살의 positions는 ['월-일'] 형태일 수 있음 -> sinsal.ts 확인 결과 '월-일' 문자열로 들어감.
                // 이를 파싱해야 함.
                if (pos.includes('-')) {
                    const parts = pos.split('-');
                    parts.forEach(p => {
                        const key = posMap[p];
                        if (key && pillars[key]) {
                            pillars[key].shinsals.special.push(s.name);
                        }
                    });
                } else {
                    const key = posMap[pos];
                    if (key && pillars[key]) {
                        pillars[key].shinsals.special.push(s.name);
                    }
                }
            });
        });

        // 중복 제거 (귀문관살 등이 여러번 들어갈 수 있음)
        const pillarKeys = timeUnknown ? ['year', 'month', 'day'] : ['year', 'month', 'day', 'hour'];
        pillarKeys.forEach(key => {
            const pill = pillars[key as 'year' | 'month' | 'day' | 'hour'];
            if (pill) {
                pill.shinsals.special = Array.from(new Set(pill.shinsals.special));
            }
        });

        // 3-5. 테마 분석 (건강/적성)
        // 오행 개수가 필요한데, YongShinInterpreter가 내부적으로만 쓰고 반환을 안해줬다면 재계산 필요.
        // 효율을 위해 YongShinInterpreter가 counts를 반환하도록 수정했어야 하나, 
        // 여기서는 간단히 다시 세거나 YongShinInterpreter 로직을 신뢰.
        // YongShinInterpreter의 analyze는 yongShin, johu만 반환함.
        // ThemeInterpreter를 위해 오행 개수를 다시 세자. (ManseManager에 유틸이 없으므로 직접 셈 또는 elements.ts 활용)
        // 간단히 여기서 셈.
        const elementCounts: Record<string, number> = { 'Wood': 0, 'Fire': 0, 'Earth': 0, 'Metal': 0, 'Water': 0 };
        // manse.ts의 STEM_INFO, BRANCH_INFO import 필요하지만 여기서 간이로 계산 대신
        // YongShinInterpreter가 public 계산 메서드를 제공하면 좋음.
        // 일단 간단히 구현: (정확성을 위해 STEM_INFO 등을 import해서 써야 함)
        
        // 임시: ThemeInterpreter가 잘 동작하려면 정확한 count 필요.
        // ManseManager 인스턴스는 private지만 모듈에서 STEM_INFO를 가져올 수 있음.
        const { STEM_INFO, BRANCH_INFO } = await import('./manse');
        
        // 시간 미상 시 시주 제외
        const pillarsToCount = timeUnknown 
            ? [saju.year, saju.month, saju.day] 
            : [saju.year, saju.month, saju.day, saju.hour];
            
        pillarsToCount.forEach(p => {
            const stemElem = STEM_INFO[p.gan]?.element;
            const branchElem = BRANCH_INFO[p.ji]?.element;
            if (stemElem) elementCounts[stemElem]++;
            if (branchElem) elementCounts[branchElem]++;
        });

        const theme_analysis = this.themeEngine.analyze(elementCounts, gyeok);

        // 3-6. 공망 계산
        const allBranches = timeUnknown 
            ? [saju.year.ji, saju.month.ji, saju.day.ji]
            : [saju.year.ji, saju.month.ji, saju.day.ji, saju.hour.ji];
        const gongmangResult = analyzeGongmangFull(saju.year, saju.day, allBranches);

        // 3-7. 월령 계산
        const wollyeong = getWollyeong(saju.month.ji);

        // 3-8. 운세 데이터 계산 (대운/세운/월운)
        const currentYear = new Date().getFullYear();
        const birthYear = birthDate.getFullYear();

        // 대운 계산
        const daewoonRaw = this.manse.calculateDaewoon(
            birthDate, gender, saju.month, saju.day.gan, saju.year.gan,
            saju.year.ji, saju.day.ji
        );
        
        // 정밀 대운 정보 계산
        const yearStemInfo = STEM_INFO[saju.year.gan];
        const isYangYear = yearStemInfo?.yinYang === '+';
        const isMale = gender === 'male';
        const isForward = (isMale && isYangYear) || (!isMale && !isYangYear);
        const daewoonPrecision = getDaewoonPrecision(birthDate, isForward);
        const transitionDates = calculateDaewoonTransitionDates(birthDate, daewoonPrecision.startAge, 10);
        
        const daewoon: DaewoonItem[] = daewoonRaw.pillars.map((pillar, index) => ({
            age: pillar.startAge,
            gan: pillar.gan,
            ji: pillar.ji,
            ganElement: STEM_INFO[pillar.gan]?.element || '',
            jiElement: BRANCH_INFO[pillar.ji]?.element || '',
            tenGod: pillar.tenGod || '',
            jiTenGod: pillar.jiTenGod || '',
            luckStar: getTwelveLuckStar(saju.day.gan, pillar.ji),
            twelveShinsal: pillar.twelveShinsal || [],
            direction: daewoonRaw.direction,
            transitionDate: transitionDates[index]?.transitionDate || '',
            isTransitionPeriod: transitionDates[index]?.isTransitionPeriod || false
        }));

        // 세운 계산 (2023년부터 20년치)
        const sewoon = calculateYearlyFortunes(
            birthYear,
            saju.day.gan,
            2023,
            20,
            saju.year.ji,
            saju.day.ji
        );

        // 월운 계산 (현재 연도 12개월)
        const wolwoon = calculateMonthlyFortunes(
            currentYear,
            saju.day.gan,
            saju.year.ji,
            saju.day.ji
        );

        // 3-9. 특수 관계 분석 (귀문관살/원진)
        const specialRelations = analyzeSpecialRelations(saju);

        // 3-10. 에너지 밀도 분석 (통근/투출)
        const energyDepth = analyzeEnergyDepth(saju);

        // 4. 최종 JSON 조립
        const result: InterpretedManse = {
            core_engine: {
                gyeok,
                yong_shin: yongShin,
                jo_hu: johu
            },
            pillars,
            indicators: {
                gongmang: {
                    day_based: gongmangResult.dayBased.branches,
                    year_based: gongmangResult.yearBased.branches,
                    resolved: [
                        ...gongmangResult.dayBased.resolved,
                        ...gongmangResult.yearBased.resolved
                    ].filter((v, i, a) => a.indexOf(v) === i), // 중복 제거
                },
                wollyeong,
                element_counts: {
                    목: elementCounts['Wood'],
                    화: elementCounts['Fire'],
                    토: elementCounts['Earth'],
                    금: elementCounts['Metal'],
                    수: elementCounts['Water']
                }
            },
            interactions,
            theme_analysis,
            special_relations: specialRelations.all,
            energy_depth: energyDepth,
            fortune: {
                daewoon,
                sewoon,
                wolwoon,
                major_luck_precision: {
                    precision_age: daewoonPrecision.precisionAge,
                    first_transition_date: daewoonPrecision.transitionDate,
                    is_transition_period: daewoonPrecision.isTransitionPeriod,
                    days_to_prev_term: daewoonPrecision.daysToPrevTerm,
                    days_to_next_term: daewoonPrecision.daysToNextTerm
                }
            },
            name,
            gender,
            birth_date: birthDate.toISOString().split('T')[0]
        };

        return result;
    }
}

/**
 * 해석 필드 제거 (Data-only 모드용)
 * meaning, traits, explanation, advice, recommendations 등 제거
 */
export function stripInterpretations(data: InterpretedManse): InterpretedManse {
    // 기둥 데이터에서 해석 필드 제거
    const stripPillar = (p: any) => {
        if (!p) return null;
        const { age_range, meaning, ...rest } = p;
        return rest;
    };

    // 테마 분석에서 해석 필드 제거
    const stripTheme = (theme: any) => ({
        health: {
            vulnerable: theme.health.vulnerable.map((v: any) => ({
                element: v.element,
                organs: v.organs
                // reason 제거
            })),
            excessive: theme.health.excessive.map((e: any) => ({
                element: e.element,
                organs: e.organs
                // reason 제거
            }))
        },
        career: {
            talent_type: theme.career.talent_type,
            keywords: [],        // 빈 배열 (타입 호환)
            recommendations: []  // 빈 배열 (타입 호환)
        }
    });

    return {
        core_engine: {
            gyeok: {
                key: data.core_engine.gyeok.key,
                type: data.core_engine.gyeok.type,
                meaning: '', // 빈 값으로 설정 (타입 호환)
                traits: []
            },
            yong_shin: {
                logic_type: data.core_engine.yong_shin.logic_type,
                primary: data.core_engine.yong_shin.primary,
                secondary: data.core_engine.yong_shin.secondary,
                worst: data.core_engine.yong_shin.worst,
                worst_secondary: data.core_engine.yong_shin.worst_secondary,
                explanation: '' // 빈 값으로 설정
            },
            jo_hu: {
                season: data.core_engine.jo_hu.season,
                temperature: data.core_engine.jo_hu.temperature,
                advice: '' // 빈 값으로 설정
            }
        },
        pillars: {
            year: stripPillar(data.pillars.year),
            month: stripPillar(data.pillars.month),
            day: stripPillar(data.pillars.day),
            hour: data.pillars.hour ? stripPillar(data.pillars.hour) : null
        },
        indicators: data.indicators,
        interactions: data.interactions,
        theme_analysis: stripTheme(data.theme_analysis),
        special_relations: data.special_relations,  // 순수 데이터이므로 유지
        energy_depth: data.energy_depth,  // 순수 데이터이므로 유지
        fortune: data.fortune,  // 운세 데이터는 순수 데이터이므로 그대로 유지
        name: data.name,
        gender: data.gender,
        birth_date: data.birth_date
    };
}
