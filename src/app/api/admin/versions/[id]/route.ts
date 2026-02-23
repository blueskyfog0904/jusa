import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { invalidateSettingsCache } from '@/lib/adminSettings';

// DELETE: 버전 삭제
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const { error } = await supabase
            .from('prompt_versions')
            .delete()
            .eq('id', id);

        if (error) {
            return NextResponse.json(
                { error: '버전 삭제 실패' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: '버전이 삭제되었습니다.'
        });

    } catch (error: any) {
        return NextResponse.json(
            { error: '서버 오류가 발생했습니다.' },
            { status: 500 }
        );
    }
}

// POST: 버전 복원 (Restore)
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        // 1. 해당 버전의 데이터 가져오기
        const { data: version, error: fetchError } = await supabase
            .from('prompt_versions')
            .select('data')
            .eq('id', id)
            .single();

        if (fetchError || !version) {
            return NextResponse.json(
                { error: '버전 정보를 찾을 수 없습니다.' },
                { status: 404 }
            );
        }

        const snapshotData = version.data; // admin_settings row arrays

        if (!Array.isArray(snapshotData) || snapshotData.length === 0) {
            return NextResponse.json(
                { error: '복원할 데이터가 비어있습니다.' },
                { status: 400 }
            );
        }

        // 2. admin_settings 에 덮어쓰기 (Upsert)
        // Note: admin_settings PK is ID, but we should match by KEY usually.
        // However, 'admin_settings' has unique constraint on (category, key).
        // The snapshot contains keys. We should upsert based on key/category?
        // Actually, Supabase `upsert` works on PK or Unique constraint.
        // Let's assume (category, key) is unique or ID is preserved.
        // If ID is preserved in snapshot, we can use ID.
        // But if IDs changed (e.g. deleted and recreated), relying on Key is safer.
        // Let's clean the data for upsert: remove ID if we want to rely on Key, or keep ID if we are sure.
        // To be safe, let's upsert based on the existing Keys.
        // Wait, unique constraint is `(category, key)` (verified in schema earlier step 87: UNIQUE(category, key)).
        // So we can upsert.

        const rowsToUpsert = snapshotData.map((row: any) => ({
             category: row.category,
             key: row.key,
             value: row.value,
             description: row.description,
             updated_at: new Date().toISOString()
             // We omit ID to let DB handle it or update if match found by unique key
             // But supabase upsert needs to know which columns conform to unique index.
             // If we don't provide ID, it tries to insert. If unique conflict, it updates.
        }));

        const { error: upsertError } = await supabase
            .from('admin_settings')
            .upsert(rowsToUpsert, { onConflict: 'key' });

        if (upsertError) {
             console.error('Restore upsert error:', upsertError);
             return NextResponse.json(
                 { error: '설정을 복원하는데 실패했습니다.' },
                 { status: 500 }
             );
        }

        // Cache Invalidation (Critical for immediate effect)
        invalidateSettingsCache();

        return NextResponse.json({
            success: true,
            message: '선택한 버전으로 복원되었습니다.'
        });

    } catch (error: any) {
        console.error('Restore API error:', error);
        return NextResponse.json(
            { error: '서버 오류가 발생했습니다.' },
            { status: 500 }
        );
    }
}
