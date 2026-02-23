import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const offset = (page - 1) * limit;

        const { data, count, error } = await supabase
            .from('saju_reports')
            .select(`
                id,
                status,
                created_at,
                users:birth_charts (
                    name,
                    birth_date,
                    gender
                )
            `, { count: 'exact' })
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) {
            console.error('Fetch reports list error:', error);
            return NextResponse.json(
                { error: '리포트 목록을 불러오는데 실패했습니다.' },
                { status: 500 }
            );
        }

        // Map data to match frontend expectations if necessary
        // Frontend expects: id, type, created_at, users: { name, ... }
        // saju_reports doesn't have 'type', we can just omit it or add a default.
        const mappedData = data?.map(item => ({
            ...item,
            type: 'premium' // Default to premium for v3 reports
        })) || [];

        return NextResponse.json({
            success: true,
            data: mappedData,
            meta: {
                page,
                limit,
                total: count
            }
        });

    } catch (error: any) {
        console.error('List API error:', error);
        return NextResponse.json(
            { error: '서버 오류가 발생했습니다.' },
            { status: 500 }
        );
    }
}
