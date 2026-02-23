import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

interface RouteParams {
    params: Promise<{ id: string }>;
}

// GET: 특정 사주 정보 조회
export async function GET(req: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;

        const { data, error } = await supabase
            .from('birth_charts')
            .select('*')
            .eq('id', id)
            .single();

        if (error) {
            console.error('Birth chart fetch error:', error);
            return NextResponse.json(
                { error: 'Birth chart not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data
        });

    } catch (error) {
        console.error('Birth chart GET error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

// PUT: 사주 정보 수정
export async function PUT(req: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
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
            memo,
            is_favorite
        } = body;

        // 업데이트할 필드 구성
        const updateData: Record<string, any> = {
            updated_at: new Date().toISOString()
        };

        if (name !== undefined) updateData.name = name;
        if (birth_date !== undefined) updateData.birth_date = birth_date;
        if (birth_time !== undefined) updateData.birth_time = birth_time;
        if (birth_time_unknown !== undefined) updateData.birth_time_unknown = birth_time_unknown;
        if (gender !== undefined) updateData.gender = gender;
        if (calendar_type !== undefined) updateData.calendar_type = calendar_type;
        if (is_leap_month !== undefined) updateData.is_leap_month = is_leap_month;
        if (phone !== undefined) updateData.phone = phone;
        if (email !== undefined) updateData.email = email;
        if (address !== undefined) updateData.address = address;
        if (memo !== undefined) updateData.memo = memo;
        if (is_favorite !== undefined) updateData.is_favorite = is_favorite;

        const { data, error } = await supabase
            .from('birth_charts')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();

        if (error) {
            console.error('Birth chart update error:', error);
            return NextResponse.json(
                { error: 'Failed to update birth chart' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            data
        });

    } catch (error) {
        console.error('Birth chart PUT error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

// DELETE: 사주 삭제
export async function DELETE(req: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;

        const { error } = await supabase
            .from('birth_charts')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Birth chart delete error:', error);
            return NextResponse.json(
                { error: 'Failed to delete birth chart' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: 'Birth chart deleted successfully'
        });

    } catch (error) {
        console.error('Birth chart DELETE error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
