import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { invalidateSettingsCache } from '@/lib/adminSettings';

// GET: 설정 조회 (카테고리별 또는 전체)
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const category = searchParams.get('category');
        const key = searchParams.get('key');

        let query = supabase
            .from('admin_settings')
            .select('*')
            .order('category')
            .order('key');

        if (category) {
            query = query.eq('category', category);
        }

        if (key) {
            query = query.eq('key', key);
        }

        const { data, error } = await query;

        if (error) {
            console.error('[Admin Settings] GET error:', error);
            return NextResponse.json({ success: false, error: error.message }, { status: 500 });
        }

        // 단일 키 조회 시 단일 객체 반환
        if (key && data?.length === 1) {
            return NextResponse.json({ success: true, data: data[0] });
        }

        return NextResponse.json({ success: true, data });
    } catch (error: any) {
        console.error('[Admin Settings] GET error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

// PUT: 설정 수정 (upsert - 없으면 생성)
export async function PUT(req: NextRequest) {
    try {
        const body = await req.json();
        const { key, value, description, category } = body;

        if (!key) {
            return NextResponse.json({ success: false, error: 'Key is required' }, { status: 400 });
        }

        // First, try to update existing record
        const { data: updateData, error: updateError } = await supabase
            .from('admin_settings')
            .update({ 
                value,
                ...(description !== undefined && { description }),
                updated_at: new Date().toISOString() 
            })
            .eq('key', key)
            .select();

        if (updateError) {
            console.error('[Admin Settings] PUT update error:', updateError);
            return NextResponse.json({ success: false, error: updateError.message }, { status: 500 });
        }

        // If no rows updated, insert new record
        if (!updateData || updateData.length === 0) {
            console.log(`[Admin Settings] Key "${key}" not found, creating new...`);
            
            const { data: insertData, error: insertError } = await supabase
                .from('admin_settings')
                .insert({ 
                    key, 
                    value, 
                    description: description || '', 
                    category: category || 'prompt' 
                })
                .select()
                .single();

            if (insertError) {
                console.error('[Admin Settings] PUT insert error:', insertError);
                return NextResponse.json({ success: false, error: insertError.message }, { status: 500 });
            }

            console.log(`[Admin Settings] Created: ${key}`);
            invalidateSettingsCache(key);
            return NextResponse.json({ success: true, data: insertData });
        }

        console.log(`[Admin Settings] Updated: ${key}`);
        invalidateSettingsCache(key);
        return NextResponse.json({ success: true, data: updateData[0] });
    } catch (error: any) {
        console.error('[Admin Settings] PUT error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

// POST: 새 설정 추가
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { key, value, description, category } = body;

        if (!key || value === undefined || !category) {
            return NextResponse.json({ 
                success: false, 
                error: 'Key, value, and category are required' 
            }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('admin_settings')
            .insert({ key, value, description, category })
            .select()
            .single();

        if (error) {
            console.error('[Admin Settings] POST error:', error);
            return NextResponse.json({ success: false, error: error.message }, { status: 500 });
        }

        console.log(`[Admin Settings] Created: ${key}`);
        invalidateSettingsCache(key); // Invalidate cache for new key
        return NextResponse.json({ success: true, data }, { status: 201 });
    } catch (error: any) {
        console.error('[Admin Settings] POST error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

// DELETE: 설정 삭제
export async function DELETE(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const key = searchParams.get('key');

        if (!key) {
            return NextResponse.json({ success: false, error: 'Key is required' }, { status: 400 });
        }

        const { error } = await supabase
            .from('admin_settings')
            .delete()
            .eq('key', key);

        if (error) {
            console.error('[Admin Settings] DELETE error:', error);
            return NextResponse.json({ success: false, error: error.message }, { status: 500 });
        }

        console.log(`[Admin Settings] Deleted: ${key}`);
        invalidateSettingsCache(key); // Invalidate cache for deleted key
        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('[Admin Settings] DELETE error:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
