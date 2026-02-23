import { NextRequest, NextResponse } from 'next/server';
import { ManseManager } from '@/lib/manse';
import { geminiModel } from '@/lib/gemini';
import { supabase } from '@/lib/supabase';
import { SYSTEM_PROMPT, generateMonthlyPrompt } from '@/lib/prompts';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { name, birthDate, gender, targetYear } = body; 

        if (!name || !birthDate || !targetYear) {
            return NextResponse.json({ error: 'Name, BirthDate, and TargetYear are required' }, { status: 400 });
        }

        const date = new Date(birthDate);
        if (isNaN(date.getTime())) {
            return NextResponse.json({ error: 'Invalid BirthDate' }, { status: 400 });
        }

        // 1. Calculate Saju (Basic)
        const manager = new ManseManager();
        const sajuResult = manager.calculate(date, gender || 'male');
        
        // 2. Calculate Monthly Fortune
        // targetYear should be integer
        const yearInt = parseInt(targetYear);
        const monthlyData = manager.calculateMonthlyFortune(yearInt, sajuResult.day.gan);

        // 3. Save to DB
        // Find User first
        const { data: userData } = await supabase
            .from('users')
            .select('id')
            .eq('name', name)
            .eq('birth_date', date.toISOString()) // Exact match might be tricky if time differs slightly. Ideally use ID.
            .single();
            
        // If user not found, create one? Or assume context passed?
        // For simplicity, let's just insert/select like basic analyze.
        
        let userId = userData?.id;

        if (!userId) {
             const { data: newUser } = await supabase
            .from('users')
            .insert({
                name: name,
                birth_date: date.toISOString(),
                gender: gender || 'male'
            })
            .select()
            .single();
            userId = newUser?.id;
        }

        if (userId) {
            const { error: reportError } = await supabase
                .from('reports')
                .insert({
                    user_id: userId,
                    manse_data: { ...sajuResult, monthlyData } as any,
                    target_year: yearInt,
                    type: 'monthly'
                });
            if (reportError) console.error("DB Report Error:", reportError);
        }

        // 4. Generate Prompt
        const userPrompt = generateMonthlyPrompt({ name, targetYear: yearInt }, sajuResult, monthlyData);
        const fullPrompt = `${SYSTEM_PROMPT}\n\n${userPrompt}`;
        
        // 5. Call Gemini Streaming
        const result = await geminiModel.generateContentStream(fullPrompt);

        // 6. Return Stream
        const stream = new ReadableStream({
            async start(controller) {
                const encoder = new TextEncoder();
                
                // Prefix with Metadata (Monthly Data)
                const metadata = JSON.stringify({ sajuResult, monthlyData });
                controller.enqueue(encoder.encode(metadata + '\n__SAJU_SPLIT__\n'));

                for await (const chunk of result.stream) {
                    const content = chunk.text();
                    if (content) {
                        controller.enqueue(encoder.encode(content));
                    }
                }
                controller.close();
            }
        });

        return new NextResponse(stream, {
            headers: {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
            },
        });

    } catch (error: any) {
        console.error('Analysis Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
