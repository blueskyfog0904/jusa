import { NextRequest, NextResponse } from 'next/server';
import { ManseManager } from '@/lib/manse';
import { parseBirthDate, isValidDate } from '@/lib/dateUtils';

export async function POST(req: NextRequest) {
    try {
        const { birthDate, birthTime, gender, calendarType } = await req.json();

        if (!birthDate || !gender) {
            return NextResponse.json(
                { error: 'Birth date and gender are required' },
                { status: 400 }
            );
        }

        const birthDateTime = parseBirthDate(birthDate, birthTime);
        
        if (!isValidDate(birthDateTime)) {
            return NextResponse.json(
                { error: 'Invalid birth date format', received: { birthDate, birthTime } },
                { status: 400 }
            );
        }

        // Calculate Saju
        const manseManager = new ManseManager();
        const sajuResult = manseManager.calculate(birthDateTime, gender);

        // Calculate Daewoon
        const daewoon = manseManager.calculateDaewoon(
            birthDateTime,
            gender,
            sajuResult.month,
            sajuResult.day.gan,
            sajuResult.year.gan
        );

        // Calculate current age
        const currentYear = new Date().getFullYear();
        const birthYear = birthDateTime.getFullYear();
        const currentAge = currentYear - birthYear + 1; // Korean age

        // Find current Daewoon cycle
        const currentDaewoon = manseManager.getCurrentDaewoon(daewoon, currentAge);

        // Calculate yearly fortune for current year
        const yearlyFortune = manseManager.calculateYearlyFortune(currentYear, sajuResult.day.gan);

        return NextResponse.json({
            success: true,
            data: {
                saju: sajuResult,
                daewoon: {
                    ...daewoon,
                    currentCycle: currentDaewoon,
                    currentAge
                },
                yearlyFortune
            }
        });

    } catch (error) {
        console.error('Daewoon API Error:', error);
        return NextResponse.json(
            { error: 'Failed to calculate Daewoon', details: String(error) },
            { status: 500 }
        );
    }
}
