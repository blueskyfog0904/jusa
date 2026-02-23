import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET: 저장된 사주 목록 조회
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const search = searchParams.get('search') || '';
        const sort = searchParams.get('sort') || 'created_at_desc';
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const favoriteOnly = searchParams.get('favorite') === 'true';

        const offset = (page - 1) * limit;

        // 정렬 옵션 설정
        let orderColumn = 'created_at';
        let ascending = false;

        switch (sort) {
            case 'name_asc':
                orderColumn = 'name';
                ascending = true;
                break;
            case 'name_desc':
                orderColumn = 'name';
                ascending = false;
                break;
            case 'created_at_asc':
                orderColumn = 'created_at';
                ascending = true;
                break;
            case 'created_at_desc':
            default:
                orderColumn = 'created_at';
                ascending = false;
                break;
        }

        // 쿼리 빌드
        let query = supabase
            .from('birth_charts')
            .select('*', { count: 'exact' });

        // 검색 필터
        if (search) {
            query = query.ilike('name', `%${search}%`);
        }

        // 즐겨찾기 필터
        if (favoriteOnly) {
            query = query.eq('is_favorite', true);
        }

        // 정렬 및 페이지네이션
        const { data, error, count } = await query
            .order(orderColumn, { ascending })
            .range(offset, offset + limit - 1);

        if (error) {
            console.error('Birth charts fetch error:', error);
            return NextResponse.json(
                { error: 'Failed to fetch birth charts' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            data: data || [],
            pagination: {
                page,
                limit,
                total: count || 0,
                totalPages: Math.ceil((count || 0) / limit)
            }
        });

    } catch (error) {
        console.error('Birth charts API error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

// POST: 새 사주 저장 (분석 없이 저장만)
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const {
            name,
            birth_date,
            birth_time,
            birth_time_unknown,
            gender,
            calendar_type,
            is_leap_month,
            phone,
            email,
            address,
            memo
        } = body;

        // 필수 필드 검증
        if (!name || !birth_date || !gender) {
            return NextResponse.json(
                { error: 'Name, birth_date, and gender are required' },
                { status: 400 }
            );
        }

        // DB에 저장
        const { data, error } = await supabase
            .from('birth_charts')
            .insert({
                name,
                birth_date,
                birth_time: birth_time_unknown ? null : birth_time,
                birth_time_unknown: birth_time_unknown || false,
                gender,
                calendar_type: calendar_type || 'solar',
                is_leap_month: is_leap_month || false,
                phone: phone || null,
                email: email || null,
                address: address || null,
                memo: memo || null,
                is_favorite: false
            })
            .select()
            .single();

        if (error) {
            console.error('Birth chart insert error:', error);
            return NextResponse.json(
                { error: 'Failed to save birth chart' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            data
        });

    } catch (error) {
        console.error('Birth chart save error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
