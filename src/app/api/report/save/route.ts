import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export interface SaveReportRequest {
    name: string;
    birthDate: string;
    birthTime?: string;
    birthTimeUnknown?: boolean;
    gender: string;
    calendarType: string;
    isLeapMonth?: boolean;
    sajuData: any;
    analysisResult?: any;
    reportType?: 'basic' | 'premium' | 'monthly' | 'yearly';
}

export async function POST(req: NextRequest) {
    try {
        const body: SaveReportRequest = await req.json();
        
        const {
            name,
            birthDate,
            birthTime,
            birthTimeUnknown = false,
            gender,
            calendarType = 'solar',
            isLeapMonth = false,
            sajuData,
            analysisResult,
            reportType = 'basic'
        } = body;

        if (!name || !birthDate || !sajuData) {
            return NextResponse.json(
                { error: '필수 항목이 누락되었습니다.' },
                { status: 400 }
            );
        }

        // 1. Check if user exists or create new
        const birthDateOnly = new Date(birthDate).toISOString().split('T')[0];
        
        // Try to find existing user
        const { data: existingUser } = await supabase
            .from('users')
            .select('id')
            .eq('name', name)
            .eq('birth_date', birthDateOnly)
            .eq('gender', gender)
            .single();

        let userId: string;

        if (existingUser) {
            userId = existingUser.id;
        } else {
            // Create new user
            const { data: newUser, error: userError } = await supabase
                .from('users')
                .insert({
                    name,
                    birth_date: birthDate,
                    gender,
                    calendar_type: calendarType,
                    birth_time_unknown: birthTimeUnknown
                })
                .select('id')
                .single();

            if (userError) {
                console.error('User creation error:', userError);
                return NextResponse.json(
                    { error: '사용자 정보 저장에 실패했습니다.', details: userError.message },
                    { status: 500 }
                );
            }
            userId = newUser.id;
        }

        // 2. Save the report
        const { data: report, error: reportError } = await supabase
            .from('reports')
            .insert({
                user_id: userId,
                manse_data: sajuData,
                analysis_result: analysisResult || null,
                type: reportType,
                target_year: new Date().getFullYear()
            })
            .select()
            .single();

        if (reportError) {
            console.error('Report creation error:', reportError);
            return NextResponse.json(
                { error: '리포트 저장에 실패했습니다.', details: reportError.message },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            data: {
                userId,
                reportId: report.id,
                message: '분석 결과가 저장되었습니다.'
            }
        });

    } catch (error: any) {
        console.error('Save report API error:', error);
        return NextResponse.json(
            { error: '저장 중 오류가 발생했습니다.', details: error.message },
            { status: 500 }
        );
    }
}

// GET - Retrieve saved reports
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const name = searchParams.get('name');
        const userId = searchParams.get('userId');

        if (!name && !userId) {
            return NextResponse.json(
                { error: '검색 조건이 필요합니다.' },
                { status: 400 }
            );
        }

        let query = supabase
            .from('reports')
            .select(`
                id,
                manse_data,
                analysis_result,
                type,
                target_year,
                created_at,
                users!inner (
                    id,
                    name,
                    birth_date,
                    gender
                )
            `)
            .order('created_at', { ascending: false });

        if (userId) {
            query = query.eq('user_id', userId);
        } else if (name) {
            query = query.eq('users.name', name);
        }

        const { data, error } = await query.limit(10);

        if (error) {
            console.error('Fetch reports error:', error);
            return NextResponse.json(
                { error: '리포트 조회에 실패했습니다.' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            data: data || []
        });

    } catch (error: any) {
        console.error('Get reports API error:', error);
        return NextResponse.json(
            { error: '조회 중 오류가 발생했습니다.' },
            { status: 500 }
        );
    }
}
