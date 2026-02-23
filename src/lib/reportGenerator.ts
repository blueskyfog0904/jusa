/**
 * reportGenerator.ts - 종합 사주 보고서 생성 모듈
 * 
 * 30개 섹션을 순차적으로 생성하고 진행률을 스트리밍
 */

import { ManseManager, SajuResult, STEM_INFO, BRANCH_INFO } from './manse';
import { geminiModel } from './gemini';
import { supabase } from './supabase';
import { getPrompt, DEFAULT_PROMPTS, getAdminSetting } from './adminSettings';
import { analyzeSajuJijanggan, analyzeJijangganStrength, getWollyeong } from './jijanggan';
import { getFullLuckStars } from './twelveLuckStars';
import { analyzeGongmangFull } from './gongmang';
import { analyzeRelations, getRelationsSummary } from './relations';
import { analyzeElements, getElementSummary } from './elements';
import { analyzeNapeum } from './napeum';
import { calculateYearlyFortunes, calculateMonthlyFortunes } from './fortune';
import { analyzeFullShinsal, getShinsalPromptText } from './sinsalEngine';

// ============================================
// 타입 정의
// ============================================

export interface ReportProgress {
    current: number;
    total: number;
    section: string;
    status: 'pending' | 'generating' | 'completed' | 'failed';
    content?: string;
    error?: string;
}

export type ProgressCallback = (progress: ReportProgress) => void;

interface BirthChartData {
    id: string;
    birth_date: string;
    birth_time: string | null;
    gender: string;
    year_gan: string;
    year_ji: string;
    month_gan: string;
    month_ji: string;
    day_gan: string;
    day_ji: string;
    hour_gan: string;
    hour_ji: string;
}

// ============================================
// 섹션 정의
// ============================================



// ============================================
// 유틸리티
// ============================================

function buildBaseContext(sajuResult: SajuResult, additionalData: any): string {
    return `
[사주 원국]
- 년주: ${sajuResult.year.gan}${sajuResult.year.ji} (${sajuResult.year.tenGod})
- 월주: ${sajuResult.month.gan}${sajuResult.month.ji} (${sajuResult.month.tenGod})
- 일주: ${sajuResult.day.gan}${sajuResult.day.ji} (본원)
- 시주: ${sajuResult.hour.gan}${sajuResult.hour.ji} (${sajuResult.hour.tenGod})
- 성별: ${sajuResult.gender === 'male' ? '남성' : '여성'}

[오행 분포]
${additionalData.elementSummary}

[12운성]
- 년: ${additionalData.luckStars.year}, 월: ${additionalData.luckStars.month}, 일: ${additionalData.luckStars.day}, 시: ${additionalData.luckStars.hour}

[합충형파해]
${additionalData.relationsSummary.length > 0 ? additionalData.relationsSummary.join(', ') : '없음'}

${additionalData.shinsalPrompt}

[납음]
- 일주: ${additionalData.napeum.dayNapeumName} (${additionalData.napeum.dayNapeumElement})
`;
}

function preparePromptVariables(sajuResult: SajuResult, additionalData: any, baseContext: string) {
    const iljuName = `${sajuResult.day.gan}${sajuResult.day.ji}`;
    const daewoonInfo = additionalData.daewoon 
        ? `시작 나이: ${additionalData.daewoon.startAge}세, 방향: ${additionalData.daewoon.direction}` 
        : '정보 없음';
    
    // 단순 치환을 위한 맵
    return {
        '${ctx}': baseContext,
        '${iljuName}': iljuName,
        '${daewoonInfo}': daewoonInfo,
        // 필요시 추가 변수
    };
}

function replaceVariables(template: string, variables: Record<string, string>): string {
    let result = template;
    for (const [key, value] of Object.entries(variables)) {
        result = result.split(key).join(value);
    }
    return result;
}

// ============================================
// 메인 생성 함수
// ============================================

export async function generateFullReport(
    birthChartId: string,
    onProgress: ProgressCallback
): Promise<boolean> {
    const baseYear = new Date().getFullYear();
    const totalSections = 30; // 8 + 12 + 10
    let currentSection = 0;

    try {
        // 1. birth_chart 데이터 조회
        const { data: chartData, error: chartError } = await supabase
            .from('birth_charts')
            .select('*')
            .eq('id', birthChartId)
            .single();

        if (chartError || !chartData) {
            throw new Error('Birth chart not found');
        }

        // 2. saju_reports 레코드 생성/업데이트
        const { data: reportData, error: reportError } = await supabase
            .from('saju_reports')
            .upsert({
                birth_chart_id: birthChartId,
                base_year: baseYear,
                status: 'generating',
                progress: 0,
            }, { onConflict: 'birth_chart_id' })
            .select()
            .single();

        if (reportError) {
            throw new Error('Failed to create report record');
        }

        const reportId = reportData.id;

        // 3. 사주 계산
        const birthDate = new Date(`${chartData.birth_date}T${chartData.birth_time || '12:00:00'}`);
        const manager = new ManseManager();
        const sajuResult = manager.calculate(birthDate, chartData.gender);

        // 4. 추가 분석 데이터
        const luckStars = getFullLuckStars(sajuResult);
        const allBranches: [string, string, string, string] = [
            sajuResult.year.ji, sajuResult.month.ji, sajuResult.day.ji, sajuResult.hour.ji
        ];
        const shinsalAnalysis = analyzeFullShinsal(sajuResult);
        const shinsalPrompt = getShinsalPromptText(shinsalAnalysis);
        const relations = analyzeRelations(sajuResult);
        const relationsSummary = getRelationsSummary(relations);
        const elements = analyzeElements(sajuResult);
        const elementSummary = getElementSummary(elements);
        const napeum = analyzeNapeum(sajuResult);
        
        // 대운/세운/월운에 12신살 포함
        const yearBranch = sajuResult.year.ji;
        const dayBranch = sajuResult.day.ji;
        const daewoon = manager.calculateDaewoon(
            birthDate, chartData.gender, sajuResult.month, 
            sajuResult.day.gan, sajuResult.year.gan,
            yearBranch, dayBranch
        );
        const yearlyFortunes = calculateYearlyFortunes(
            birthDate.getFullYear(), sajuResult.day.gan, baseYear, 10,
            yearBranch, dayBranch
        );

        const additionalData = {
            luckStars,
            gongmang: shinsalAnalysis.gongmang,
            shinsalPrompt,
            shinsalAnalysis,
            relationsSummary,
            elementSummary,
            napeum,
            daewoon,
            yearlyFortunes,
            yearBranch,
            dayBranch,
        };

        const baseContext = buildBaseContext(sajuResult, additionalData);
        const promptVars = preparePromptVariables(sajuResult, additionalData, baseContext);
        const systemPrompt = await getPrompt('prompt_system', DEFAULT_PROMPTS.system);

        // 목차 설정 불러오기
        const tocConfigStr = await getAdminSetting<string>('report_toc_config');
        let tocConfig = [];
        try {
            tocConfig = tocConfigStr ? JSON.parse(tocConfigStr) : [];
        } catch (e) {
            console.error('Failed to parse TOC config', e);
        }

        // 기본값이 없으면 하드코딩된 기본값 사용 (마이그레이션 전 대비)
        if (!tocConfig || tocConfig.length === 0) {
            tocConfig = [
                {"id": "part1", "title": "나의 사주팔자 상세분석", "promptId": "prompt_personality"},
                {"id": "part2", "title": "내 인생의 황금기", "promptId": "prompt_golden_age"},
                {"id": "part3", "title": "연애운과 배우자운", "promptId": "prompt_relationship"},
                {"id": "part4", "title": "나의 재물운 분석", "promptId": "prompt_wealth"},
                {"id": "part5", "title": "직업과 성공의 운명", "promptId": "prompt_career"},
                {"id": "part6", "title": "건강과 체질", "promptId": "prompt_health"},
                {"id": "part7", "title": "운명의 귀인", "promptId": "prompt_benefactor"},
                {"id": "part8", "title": "개운법", "promptId": "prompt_guide"}
            ];
        }

        // 5. Dynamic TOC 기반 생성
        // 기존 SECTIONS 루프 대체
        for (const section of tocConfig) {
            currentSection++;
            onProgress({
                current: currentSection,
                total: totalSections,
                section: section.title,
                status: 'generating',
            });

            if (!section.promptId) continue;

            // 프롬프트 템플릿 로드
            const promptTemplate = await getPrompt(section.promptId);
            if (!promptTemplate) {
                console.warn(`Prompt not found for section ${section.title}: ${section.promptId}`);
                continue;
            }

            // 변수 치환
            const sectionPrompt = replaceVariables(promptTemplate, promptVars);
            const fullPrompt = `${systemPrompt}\n\n${sectionPrompt}`;
            
            try {
                const result = await geminiModel.generateContent(fullPrompt);
                const content = result.response.text();

                // DB 업데이트 (sections JSONB 및 하위 호환 컬럼)
                // 하위 호환: id가 part1~part8 형태면 해당 컬럼도 업데이트
                const updateData: any = {
                    progress: currentSection,
                    current_section: section.title,
                };

                // JSONB 업데이트를 위해 기존 데이터를 가져와서 병합해야 하지만,
                // Supabase의 jsonb_set 등을 쓰거나, 우선 단순하게 처리
                // 여기서는 update 시 sections를 덮어쓰지 않도록 주의해야 함.
                // 하지만 현재 upsert 로직이 아니고 update 이므로, 
                // sections 컬럼 전체를 읽고 써야 하거나, RPC를 써야 함.
                // 편의상 sections 전체를 읽는 것은 오버헤드가 있음.
                // -> 임시 방편: 섹션별 컬럼 업데이트 (레거시) + JSONB 저장.
                // PostgreSQL update의 jsonb || 연산자를 쓸 수 있으면 좋음.
                // Supabase JS 에서는 .rpc()를 쓰거나, 아니면 전체를 select하고 update 해야함.
                // 트랜잭션 충돌 가능성이 있으나, 단일 사용자 리포트 생성이므로 select -> update도 허용 범위.
                
                // 기존 컬럼 매핑 (Legacy)
                if (section.id.startsWith('part') && section.id.length <= 6) { // part1...part8
                    // part1_personality 같이 컬럼명이 매핑되어야 함. 
                    // 하지만 ID는 'part1' 이고 컬럼은 'part1_personality'. 
                    // -> ID를 'part1'로 쓰지 말고 그냥 TOC config에 legacy mapping을 두거나 추론해야 함.
                    // 간단히: part1 -> part1_personality
                    const legacyMap: Record<string, string> = {
                        'part1': 'part1_personality',
                        'part2': 'part2_golden_age',
                        'part3': 'part3_relationship',
                        'part4': 'part4_wealth',
                        'part5': 'part5_career',
                        'part6': 'part6_health',
                        'part7': 'part7_benefactor',
                        'part8': 'part8_guide'
                    };
                    if (legacyMap[section.id]) {
                        updateData[legacyMap[section.id]] = content;
                    }
                }

                // JSONB Update Logic
                // Fetch current sections first
                const { data: currentReport } = await supabase
                    .from('saju_reports')
                    .select('sections')
                    .eq('id', reportId)
                    .single();
                
                const newSections = { ...(currentReport?.sections || {}), [section.id]: content };
                updateData.sections = newSections;

                await supabase
                    .from('saju_reports')
                    .update(updateData)
                    .eq('id', reportId);

                onProgress({
                    current: currentSection,
                    total: totalSections,
                    section: section.title,
                    status: 'completed',
                    content,
                });
            } catch (err) {
                console.error(`Section ${section.title} failed:`, err);
            }
        }

        // 6. Part 9: 월별 운세 (12개월)
        const monthlyFortunes = calculateMonthlyFortunes(
            baseYear, sajuResult.day.gan,
            additionalData.yearBranch, additionalData.dayBranch
        );
        for (let month = 1; month <= 12; month++) {
            currentSection++;
            const sectionTitle = `${baseYear}년 ${month}월 운세`;
            const columnName = `part9_month_${month.toString().padStart(2, '0')}`;
            
            onProgress({
                current: currentSection,
                total: totalSections,
                section: sectionTitle,
                status: 'generating',
            });

            const monthData = monthlyFortunes.find(m => m.month === month);
            const shinsalText = monthData?.twelveShinsal?.length 
                ? monthData.twelveShinsal.join(', ') 
                : '없음';
            const monthPrompt = `
${systemPrompt}

${baseContext}

[${baseYear}년 ${month}월 운세 데이터]
- 천간: ${monthData?.gan || '?'} (${monthData?.tenGod || '?'})
- 지지: ${monthData?.ji || '?'} (${monthData?.jiTenGod || '?'})
- 12운성: ${monthData?.luckStar || '?'}
- 12신살: ${shinsalText}

**${baseYear}년 ${month}월 상세 운세**를 작성해주세요.

분석 포인트:
1. 이 달의 전체적인 기운과 흐름
2. 직업/재물/대인관계 측면 조언
3. 주의사항과 기회
4. 핵심 키워드 3개

분량: 약 600-800자
`;

            try {
                const result = await geminiModel.generateContent(monthPrompt);
                const content = result.response.text();

                await supabase
                    .from('saju_reports')
                    .update({
                        [columnName]: content,
                        progress: currentSection,
                        current_section: sectionTitle,
                    })
                    .eq('id', reportId);

                onProgress({
                    current: currentSection,
                    total: totalSections,
                    section: sectionTitle,
                    status: 'completed',
                    content,
                });
            } catch (err) {
                console.error(`Month ${month} failed:`, err);
            }
        }

        // 7. Part 10: 10년 운세
        for (let i = 0; i < 10; i++) {
            currentSection++;
            const year = baseYear + i;
            const sectionTitle = `${year}년 운세`;
            const columnName = `part10_year_${(i + 1).toString().padStart(2, '0')}`;
            
            onProgress({
                current: currentSection,
                total: totalSections,
                section: sectionTitle,
                status: 'generating',
            });

            const yearData = yearlyFortunes.find(y => y.year === year);
            const shinsalText = yearData?.twelveShinsal?.length 
                ? yearData.twelveShinsal.join(', ') 
                : '없음';
            const yearPrompt = `
${systemPrompt}

${baseContext}

[${year}년 세운 데이터]
- 천간: ${yearData?.gan || '?'} (${yearData?.tenGod || '?'})
- 지지: ${yearData?.ji || '?'} (${yearData?.jiTenGod || '?'})
- 12운성: ${yearData?.luckStar || '?'}
- 12신살: ${shinsalText}
- 나이: 만 ${yearData?.age || '?'}세

**${year}년 상세 운세**를 작성해주세요.

분석 포인트:
1. 이 해의 전체적인 운의 흐름
2. 직업운, 재물운, 건강운, 대인관계
3. 주요 기회와 주의사항
4. 월별 하이라이트 (언제가 좋고, 언제 조심해야 하는지)

분량: 약 800-1000자
`;

            try {
                const result = await geminiModel.generateContent(yearPrompt);
                const content = result.response.text();

                await supabase
                    .from('saju_reports')
                    .update({
                        [columnName]: content,
                        progress: currentSection,
                        current_section: sectionTitle,
                    })
                    .eq('id', reportId);

                onProgress({
                    current: currentSection,
                    total: totalSections,
                    section: sectionTitle,
                    status: 'completed',
                    content,
                });
            } catch (err) {
                console.error(`Year ${year} failed:`, err);
            }
        }

        // 8. 완료 처리
        await supabase
            .from('saju_reports')
            .update({
                status: 'completed',
                progress: totalSections,
                completed_at: new Date().toISOString(),
            })
            .eq('id', reportId);

        onProgress({
            current: totalSections,
            total: totalSections,
            section: '완료',
            status: 'completed',
        });

        return true;

    } catch (error) {
        console.error('Report generation failed:', error);
        
        await supabase
            .from('saju_reports')
            .update({
                status: 'failed',
                error_message: String(error),
            })
            .eq('birth_chart_id', birthChartId);

        onProgress({
            current: currentSection,
            total: totalSections,
            section: 'Error',
            status: 'failed',
            error: String(error),
        });

        return false;
    }
}

// ============================================
// 보고서 조회 함수
// ============================================

export async function getReport(birthChartId: string) {
    const { data, error } = await supabase
        .from('saju_reports')
        .select('*, birth_charts(name)')
        .eq('birth_chart_id', birthChartId)
        .single();

    if (error) return null;
    return data;
}

export async function getReportStatus(birthChartId: string) {
    const { data, error } = await supabase
        .from('saju_reports')
        .select('status, progress, total_sections, current_section, error_message')
        .eq('birth_chart_id', birthChartId)
        .single();

    if (error) return null;
    return data;
}
