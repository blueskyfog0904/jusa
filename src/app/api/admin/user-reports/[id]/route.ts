import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET: Fetch a single report by ID
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const { data, error } = await supabase
            .from('saju_reports')
            .select(`
                id,
                analysis_result:sections,
                status,
                created_at,
                users:birth_charts (
                    id,
                    name,
                    birth_date,
                    gender
                )
            `)
            .eq('id', id)
            .single();

        if (error) {
            console.error('Fetch report error:', error);
            return NextResponse.json(
                { error: '리포트를 찾을 수 없습니다.' },
                { status: 404 }
            );
        }

        // Add type field for frontend compatibility
        const mappedData = {
            ...data,
            type: 'premium'
        };

        return NextResponse.json({
            success: true,
            data: mappedData
        });

    } catch (error: any) {
        console.error('Report API error:', error);
        return NextResponse.json(
            { error: '서버 오류가 발생했습니다.' },
            { status: 500 }
        );
    }
}

// PUT: Update analysis_result
export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const body = await req.json();
        const { analysis_result } = body;

        if (!analysis_result) {
            return NextResponse.json(
                { error: '데이터가 없습니다.' },
                { status: 400 }
            );
        }

        const { error } = await supabase
            .from('saju_reports')
            .update({ sections: analysis_result })
            .eq('id', id);

        if (error) {
            console.error('Update report error:', error);
            return NextResponse.json(
                { error: '리포트 업데이트 실패' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: '리포트가 성공적으로 수정되었습니다.'
        });

    } catch (error: any) {
        console.error('Update API error:', error);
        return NextResponse.json(
            { error: '서버 오류가 발생했습니다.' },
            { status: 500 }
        );
    }
}
