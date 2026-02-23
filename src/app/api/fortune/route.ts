import { NextRequest, NextResponse } from 'next/server';
import { ManseManager } from '@/lib/manse';
import { calculateYearlyFortunes, calculateMonthlyFortunes, calculateLifetimeFortunes } from '@/lib/fortune';
import { supabase } from '@/lib/supabase';

/**
 * 세운(歲運) 및 월운(月運) API
 * 
 * GET /api/fortune?type=yearly&birthChartId=xxx&startYear=2024&count=10
 * GET /api/fortune?type=monthly&birthChartId=xxx&year=2024
 * GET /api/fortune?type=lifetime&birthChartId=xxx  (DB 저장 포함)
 */
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'yearly';
    const birthChartId = searchParams.get('birthChartId');
    const startYear = parseInt(searchParams.get('startYear') || new Date().getFullYear().toString());
    const count = parseInt(searchParams.get('count') || '10');
    const year = parseInt(searchParams.get('year') || new Date().getFullYear().toString());

    if (!birthChartId) {
        return NextResponse.json({ error: 'birthChartId is required' }, { status: 400 });
    }

    try {
        // 1. birth_charts에서 사주 정보 조회
        const { data: chart, error } = await supabase
            .from('birth_charts')
            .select('*')
            .eq('id', birthChartId)
            .single();

        if (error || !chart) {
            return NextResponse.json({ error: 'Birth chart not found' }, { status: 404 });
        }

        const birthYear = new Date(chart.birth_date).getFullYear();
        const dayStem = chart.day_gan;

        // 2. 타입별 계산
        if (type === 'yearly') {
            // 세운: 시작 연도부터 count개
            const fortunes = calculateYearlyFortunes(birthYear, dayStem, startYear, count);
            return NextResponse.json({
                success: true,
                type: 'yearly',
                birthChartId,
                startYear,
                count,
                data: fortunes
            });
        } 
        else if (type === 'monthly') {
            // 월운: 특정 연도의 12개월
            const fortunes = calculateMonthlyFortunes(year, dayStem);
            return NextResponse.json({
                success: true,
                type: 'monthly',
                birthChartId,
                year,
                data: fortunes
            });
        }
        else if (type === 'lifetime') {
            // 전생애 세운: 출생년도~100세 (DB 저장 옵션)
            const fortunes = calculateLifetimeFortunes(birthYear, dayStem, 100);
            
            // DB에 저장 (yearly_fortunes 테이블이 있다면)
            // 현재는 반환만
            return NextResponse.json({
                success: true,
                type: 'lifetime',
                birthChartId,
                totalYears: fortunes.length,
                data: fortunes
            });
        }
        else {
            return NextResponse.json({ error: 'Invalid type. Use: yearly, monthly, lifetime' }, { status: 400 });
        }

    } catch (error: any) {
        console.error('[Fortune API Error]', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

/**
 * POST /api/fortune
 * 직접 생년월일로 세운/월운 계산 (DB 조회 없이)
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { birthDate, type, startYear, count, year } = body;

        if (!birthDate) {
            return NextResponse.json({ error: 'birthDate is required' }, { status: 400 });
        }

        const date = new Date(birthDate);
        const manager = new ManseManager();
        const saju = manager.calculate(date, 'male');
        
        const birthYear = date.getFullYear();
        const dayStem = saju.day.gan;

        if (type === 'monthly') {
            const targetYear = year || new Date().getFullYear();
            const fortunes = calculateMonthlyFortunes(targetYear, dayStem);
            return NextResponse.json({
                success: true,
                type: 'monthly',
                year: targetYear,
                dayStem,
                data: fortunes
            });
        } else {
            // 기본: yearly (10년)
            const targetStartYear = startYear || new Date().getFullYear();
            const targetCount = count || 10;
            const fortunes = calculateYearlyFortunes(birthYear, dayStem, targetStartYear, targetCount);
            return NextResponse.json({
                success: true,
                type: 'yearly',
                startYear: targetStartYear,
                count: targetCount,
                dayStem,
                data: fortunes
            });
        }

    } catch (error: any) {
        console.error('[Fortune API Error]', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
