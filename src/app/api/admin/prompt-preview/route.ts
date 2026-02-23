import { NextRequest, NextResponse } from 'next/server';
import { ManseManager } from '@/lib/manse';
import { SYSTEM_PROMPT, generateFullPrompt } from '@/lib/prompts';
import { analyzeSajuJijanggan, analyzeJijangganStrength } from '@/lib/jijanggan';
import { getPrompt, getAdminSetting } from '@/lib/adminSettings';
import { getFullLuckStars } from '@/lib/twelveLuckStars';
import { analyzeGongmangFull } from '@/lib/gongmang';
import { detectAllSinsal } from '@/lib/sinsal';
import { analyzeRelations } from '@/lib/relations';
import { analyzeElements } from '@/lib/elements';
import { analyzeNapeum } from '@/lib/napeum';
import { ManseInterpreter, stripInterpretations } from '@/lib/ManseInterpreter';
import KoreanLunarCalendar from 'korean-lunar-calendar';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { name, birthDate, gender, timeUnknown, calendarType } = body;

        if (!name || !birthDate) {
            return NextResponse.json({ 
                success: false, 
                error: 'Name and BirthDate are required' 
            }, { status: 400 });
        }

        let date = new Date(birthDate);
        if (isNaN(date.getTime())) {
            return NextResponse.json({ 
                success: false, 
                error: 'Invalid BirthDate' 
            }, { status: 400 });
        }

        // 음력 변환 처리
        if (calendarType === 'lunar') {
            const calendar = new KoreanLunarCalendar() as any;
            
            // birthDate 문자열에서 연/월/일 추출 (ISO 포맷 가정)
            // 예: "1991-12-19T..."
            const y = date.getFullYear();
            const m = date.getMonth() + 1;
            const d = date.getDate();

            // 음력 -> 양력 변환 (평달 가정)
            calendar.setLunarDate(y, m, d, false);
            
            const solar = calendar.getSolarCalendar();
            // 시간은 유지하고 날짜만 변경
            const timeStr = birthDate.includes('T') ? birthDate.split('T')[1] : '00:00:00';
            date = new Date(`${solar.year}-${String(solar.month).padStart(2, '0')}-${String(solar.day).padStart(2, '0')}T${timeStr}`);
            
            console.log(`🌙 [Preview] Lunar Conversion: ${y}-${m}-${d} -> Solar ${solar.year}-${solar.month}-${solar.day}`);
        }

        // 1. Calculate Saju
        const manager = new ManseManager();
        const sajuResult = manager.calculate(date, gender || 'male');
        
        // 시간 미상 여부 설정
        const isTimeUnknown = timeUnknown || false;
        sajuResult.timeUnknown = isTimeUnknown;

        // 1.5 Advanced Manse Interpreter (고도화 엔진)
        const interpreter = new ManseInterpreter();
        let interpretedManse = await interpreter.interpret(name, date, gender || 'male', isTimeUnknown);
        
        // 1.6 출력 모드 설정 확인 (Full or Data-only)
        const outputMode = await getAdminSetting<string>('manse_output_mode', 'full');
        if (outputMode === 'data_only') {
            interpretedManse = stripInterpretations(interpretedManse);
        }

        // 2. 지장간 분석 (시간 미상 시 시주 제외)
        const jijangganAnalysis = isTimeUnknown
            ? analyzeSajuJijanggan(
                sajuResult.year.ji,
                sajuResult.month.ji,
                sajuResult.day.ji,
                '',  // 시주 제외
                sajuResult.day.gan,
                manager.calculateTenGod.bind(manager)
            )
            : analyzeSajuJijanggan(
                sajuResult.year.ji,
                sajuResult.month.ji,
                sajuResult.day.ji,
                sajuResult.hour.ji,
                sajuResult.day.gan,
                manager.calculateTenGod.bind(manager)
            );
        const strengthAnalysis = analyzeJijangganStrength(jijangganAnalysis, sajuResult.day.gan);

        // 3. 12운성, 공망, 신살
        const luckStars = getFullLuckStars(sajuResult);
        const gongmang = analyzeGongmangFull(
            sajuResult.year,
            sajuResult.day,
            isTimeUnknown 
                ? [sajuResult.year.ji, sajuResult.month.ji, sajuResult.day.ji]
                : [sajuResult.year.ji, sajuResult.month.ji, sajuResult.day.ji, sajuResult.hour.ji]
        );
        const sinsals = detectAllSinsal(sajuResult);

        // 4. 합충형파해 (시간 미상 시 시주 제외)
        const relations = analyzeRelations(isTimeUnknown ? {
            year: { gan: sajuResult.year.gan, ji: sajuResult.year.ji },
            month: { gan: sajuResult.month.gan, ji: sajuResult.month.ji },
            day: { gan: sajuResult.day.gan, ji: sajuResult.day.ji }
        } : sajuResult);

        // 5. 오행 분포
        const elements = analyzeElements(sajuResult);

        // 6. 납음오행
        const napeum = analyzeNapeum(sajuResult);

        // 7. 대운
        const daewoon = manager.calculateDaewoon(
            date, 
            gender || 'male', 
            sajuResult.month, 
            sajuResult.day.gan, 
            sajuResult.year.gan
        );

        // 8. 만세력 데이터 구성
        const manseData = {
            user_name: name,
            gender: gender === 'male' ? '남성' : '여성',
            birth_date: sajuResult.birthDate,
            calendar_type: calendarType || 'solar',
            time_unknown: timeUnknown || false,

            // 4주 8자 + 십성
            pillars: {
                year: { 
                    pillar: sajuResult.year.gan + sajuResult.year.ji, 
                    gan: sajuResult.year.gan,
                    ji: sajuResult.year.ji,
                    tenGod: sajuResult.year.tenGod, 
                    jiTenGod: sajuResult.year.jiTenGod 
                },
                month: { 
                    pillar: sajuResult.month.gan + sajuResult.month.ji, 
                    gan: sajuResult.month.gan,
                    ji: sajuResult.month.ji,
                    tenGod: sajuResult.month.tenGod, 
                    jiTenGod: sajuResult.month.jiTenGod 
                },
                day: { 
                    pillar: sajuResult.day.gan + sajuResult.day.ji, 
                    gan: sajuResult.day.gan,
                    ji: sajuResult.day.ji,
                    tenGod: '본원(일간)', 
                    jiTenGod: sajuResult.day.jiTenGod 
                },
                hour: isTimeUnknown ? null : { 
                    pillar: sajuResult.hour.gan + sajuResult.hour.ji, 
                    gan: sajuResult.hour.gan,
                    ji: sajuResult.hour.ji,
                    tenGod: sajuResult.hour.tenGod, 
                    jiTenGod: sajuResult.hour.jiTenGod 
                }
            },

            // 12운성
            twelve_luck_stars: luckStars,

            // 지장간
            jijanggan: jijangganAnalysis,

            // 신강/신약
            strength_analysis: {
                is_strong: strengthAnalysis.isStrong,
                supporting_stems: strengthAnalysis.supportingStems,
                draining_stems: strengthAnalysis.drainingStems,
                controlling_stems: strengthAnalysis.controllingStems
            },

            // 공망
            gongmang: {
                branches: gongmang.branches,
                day_based: gongmang.dayBased,
                year_based: gongmang.yearBased,
                description: gongmang.description
            },

            // 신살
            sinsals: sinsals.map((s: any) => ({
                name: s.name,
                type: s.type,
                pillar: s.pillar,
                description: s.description
            })),

            // 오행 분포
            five_elements: {
                distribution: elements.distribution,
                missing: elements.missing,
                excessive: elements.excessive
            },

            // 납음오행
            napeum: {
                year: napeum.yearNapeum,
                day: napeum.dayNapeum
            },

            // 대운
            daewoon: {
                direction: daewoon.direction,
                start_age: daewoon.startAge,
                pillars: daewoon.pillars?.slice(0, 10)
            },

            // 합충형파해
            relations: relations
        };

        // 2. Generate Prompt with ALL manse data
        console.log('📝 [STEP 2] AI 프롬프트 생성 (전체 만세력 데이터 포함)...');
        
        // Fetch TOC config and prompts
        let tocItems = await getAdminSetting<any>('report_toc_config', []);
        
        if (typeof tocItems === 'string') {
            try {
                tocItems = JSON.parse(tocItems);
            } catch (e) {
                console.error('Failed to parse TOC config:', e);
                tocItems = [];
            }
        }
        if (!Array.isArray(tocItems)) tocItems = [];

        let customRequests = '';

        if (tocItems && tocItems.length > 0) {
            console.log(`📚 [STEP 2.1] TOC 설정 발견 (${tocItems.length}개 항목), 프롬프트 로딩...`);
            customRequests = "위 데이터를 모두 종합하여 다음 항목들을 분석해주세요:\n\n";
            
            // 모든 TOC 항목의 프롬프트를 병렬로 가져옴
            const promptPromises = tocItems.map(async (item: any) => {
                if (item.promptId) {
                    return await getPrompt(item.promptId, '');
                }
                return '';
            });
            
            const promptContents = await Promise.all(promptPromises);
            // 빈 내용 제거 후 합치기
            customRequests += promptContents.filter(p => p).join("\n\n");
            
            // 출력 형식 추가 (만약 포함되어 있지 않다면)
            if (!customRequests.includes('[출력 형식]')) {
                customRequests += `\n\n[출력 형식]
마크다운(Markdown) 형식으로, 각 파트의 소제목을 명확히 구분하고 가독성 있게 작성해주세요.`;
            }
        } else {
            console.log('⚠️ [STEP 2.1] TOC 설정 없음, 기본 프롬프트 사용');
        }

        const userPrompt = generateFullPrompt({ name }, {
            saju: sajuResult,
            jijanggan: jijangganAnalysis,
            strength: strengthAnalysis,
            luckStars,
            gongmang,
            sinsals,
            elements,
            napeum,
            daewoon,
            relations
        }, customRequests || undefined);

        console.log('✅ [STEP 2] 프롬프트 생성 완료 (길이:', userPrompt.length, '자)');
        const dbSystemPrompt = await getPrompt('prompt_system', SYSTEM_PROMPT);
        const fullPrompt = `${dbSystemPrompt}\n\n${userPrompt}`;

        return NextResponse.json({
            success: true,
            manseData,
            interpretedManse,  // 고도화된 해석 데이터
            fullPrompt,
            promptLength: fullPrompt.length
        });

    } catch (error: any) {
        console.error('Prompt preview error:', error);
        return NextResponse.json({ 
            success: false, 
            error: error.message || 'Internal Server Error' 
        }, { status: 500 });
    }
}
