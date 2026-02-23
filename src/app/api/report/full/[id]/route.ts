import { NextRequest, NextResponse } from 'next/server';
import { getReport } from '@/lib/reportGenerator';

/**
 * GET /api/report/full/[id]
 * 
 * 완성된 보고서 전체 조회
 */
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id: birthChartId } = await params;

    if (!birthChartId) {
        return NextResponse.json(
            { error: 'birthChartId is required' },
            { status: 400 }
        );
    }

    const report = await getReport(birthChartId);

    if (!report) {
        return NextResponse.json(
            { error: 'Report not found' },
            { status: 404 }
        );
    }

    // 섹션별로 정리해서 반환
    const sections = {
        part1: { title: '나의 사주팔자 상세분석', content: report.part1_personality },
        part2: { title: '내 인생의 황금기', content: report.part2_golden_age },
        part3: { title: '연애운과 배우자운', content: report.part3_relationship },
        part4: { title: '나의 재물운 분석', content: report.part4_wealth },
        part5: { title: '직업과 성공의 운명', content: report.part5_career },
        part6: { title: '건강과 체질', content: report.part6_health },
        part7: { title: '운명의 귀인', content: report.part7_benefactor },
        part8: { title: '개운법', content: report.part8_guide },
        monthly: Object.fromEntries(
            Array.from({ length: 12 }, (_, i) => {
                const month = (i + 1).toString().padStart(2, '0');
                return [month, report[`part9_month_${month}`]];
            })
        ),
        yearly: Object.fromEntries(
            Array.from({ length: 10 }, (_, i) => {
                const yearNum = (i + 1).toString().padStart(2, '0');
                return [report.base_year + i, report[`part10_year_${yearNum}`]];
            })
        ),
    };

    // 만세력 데이터 계산
    let saju = null;
    let daewoon = null;

    if (report.birth_charts) {
        try {
            const { ManseManager } = await import('@/lib/manse');
            const manager = new ManseManager();
            const birthDate = new Date(report.birth_charts.birth_date);
            const birthTime = report.birth_charts.birth_time || '00:00';
            
            // ISO string conversion tailored for ManseManager if needed, 
            // but ManseManager usually takes date string.
            // Let's assume standard format YYYY-MM-DD HH:mm
            const dateStr = report.birth_charts.birth_date.split('T')[0];
            
            // manager.calculate returns SajuResult
            // Note: calculate expects Date object.
            saju = manager.calculate(birthDate, report.birth_charts.gender);
            
            // calculateDaewoon requires result from saju
            daewoon = manager.calculateDaewoon(
                birthDate,
                report.birth_charts.gender,
                saju.month,
                saju.day.gan,
                saju.year.gan,
                saju.year.ji,
                saju.day.ji
            );
        } catch (e) {
            console.error('Failed to calculate Manse data for report:', e);
        }
    }

    return NextResponse.json({
        success: true,
        data: {
            id: report.id,
            birthChartId: report.birth_chart_id,
            userName: report.birth_charts?.name,
            gender: report.birth_charts?.gender,
            birthDate: report.birth_charts?.birth_date,
            baseYear: report.base_year,
            status: report.status,
            progress: report.progress,
            totalSections: report.total_sections,
            createdAt: report.created_at,
            completedAt: report.completed_at,
            sections,
            saju,
            daewoon,
        },
    });
}
