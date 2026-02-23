import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET: 버전 목록 조회
export async function GET(req: NextRequest) {
    try {
        const { data, error } = await supabase
            .from('prompt_versions')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Fetch versions error:', error);
            return NextResponse.json(
                { error: '버전 목록을 불러오는데 실패했습니다.' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            data
        });

    } catch (error: any) {
        console.error('Versions API error:', error);
        return NextResponse.json(
            { error: '서버 오류가 발생했습니다.' },
            { status: 500 }
        );
    }
}

// POST: 현재 설정을 새 버전으로 저장
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { name, description } = body;

        if (!name) {
            return NextResponse.json(
                { error: '버전 이름은 필수입니다.' },
                { status: 400 }
            );
        }

        // 1. 현재 Prompt 설정 가져오기 (category = 'prompt' OR key = 'report_toc_config' OR output_format)
        const { data: currentSettings, error: fetchError } = await supabase
            .from('admin_settings')
            .select('*')
            .or('category.eq.prompt,key.eq.report_toc_config,key.eq.prompt_output_format');

        if (fetchError) {
            console.error('Fetch settings for snapshot error:', fetchError);
            return NextResponse.json(
                { error: '현재 설정을 백업하는 중 오류가 발생했습니다.' },
                { status: 500 }
            );
        }

        // 2. prompt_versions 테이블에 저장
        const { data, error: insertError } = await supabase
            .from('prompt_versions')
            .insert({
                name,
                description,
                data: currentSettings // 전체 설정 배열을 JSONB로 저장
            })
            .select()
            .single();

        if (insertError) {
            console.error('Create version error:', insertError);
            return NextResponse.json(
                { error: '버전을 저장하는데 실패했습니다.' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: '새 버전이 저장되었습니다.',
            data
        });

    } catch (error: any) {
        console.error('Create version API error:', error);
        return NextResponse.json(
            { error: '서버 오류가 발생했습니다.' },
            { status: 500 }
        );
    }
}
