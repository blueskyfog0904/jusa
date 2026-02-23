import { NextRequest } from 'next/server';
import { generateFullReport, ReportProgress } from '@/lib/reportGenerator';

/**
 * POST /api/report/generate-all
 * 
 * 종합 사주 보고서 일괄 생성 (SSE 스트리밍)
 * 
 * Request Body:
 * { birthChartId: string }
 * 
 * Response: Server-Sent Events
 * data: { current, total, section, status, content? }
 */
export async function POST(req: NextRequest) {
    try {
        const { birthChartId } = await req.json();

        if (!birthChartId) {
            return new Response(
                JSON.stringify({ error: 'birthChartId is required' }),
                { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
        }

        // SSE 스트림 설정
        const encoder = new TextEncoder();
        const stream = new TransformStream();
        const writer = stream.writable.getWriter();

        // 진행률 콜백
        const onProgress = async (progress: ReportProgress) => {
            try {
                const data = JSON.stringify(progress);
                await writer.write(encoder.encode(`data: ${data}\n\n`));
            } catch (e) {
                console.error('SSE write error:', e);
            }
        };

        // 비동기 생성 시작
        (async () => {
            try {
                await generateFullReport(birthChartId, onProgress);
            } finally {
                await writer.close();
            }
        })();

        return new Response(stream.readable, {
            headers: {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
            },
        });

    } catch (error) {
        console.error('Generate-all API error:', error);
        return new Response(
            JSON.stringify({ error: 'Failed to start report generation' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }
}

/**
 * GET /api/report/generate-all?birthChartId=xxx
 * 
 * 보고서 상태 조회
 */
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const birthChartId = searchParams.get('birthChartId');

    if (!birthChartId) {
        return new Response(
            JSON.stringify({ error: 'birthChartId is required' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }

    const { getReportStatus } = await import('@/lib/reportGenerator');
    const status = await getReportStatus(birthChartId);

    if (!status) {
        return new Response(
            JSON.stringify({ error: 'Report not found' }),
            { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
    }

    return new Response(
        JSON.stringify(status),
        { headers: { 'Content-Type': 'application/json' } }
    );
}
