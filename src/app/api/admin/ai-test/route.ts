import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export async function POST(req: NextRequest) {
    try {
        const { provider, model } = await req.json();
        
        console.log(`[AI Test] Provider: ${provider}, Model: ${model}`);
        
        if (provider === 'gemini') {
            const apiKey = process.env.GEMINI_API_KEY;
            if (!apiKey) {
                return NextResponse.json({ 
                    success: false, 
                    error: 'GEMINI_API_KEY 환경변수가 설정되지 않았습니다.' 
                }, { status: 400 });
            }
            
            try {
                const genAI = new GoogleGenerativeAI(apiKey);
                const geminiModel = genAI.getGenerativeModel({ model });
                
                const result = await geminiModel.generateContent('Say "Hello! Connection test successful." in Korean.');
                const response = result.response.text();
                
                console.log(`[AI Test] Success: ${response}`);
                return NextResponse.json({ success: true, response });
            } catch (error: any) {
                console.error('[AI Test] Gemini error:', error);
                return NextResponse.json({ 
                    success: false, 
                    error: `모델 연결 실패: ${error.message}` 
                }, { status: 400 });
            }
        }
        
        if (provider === 'openai') {
            const apiKey = process.env.OPENAI_API_KEY;
            if (!apiKey) {
                return NextResponse.json({ 
                    success: false, 
                    error: 'OPENAI_API_KEY 환경변수가 설정되지 않았습니다.' 
                }, { status: 400 });
            }
            
            // OpenAI 테스트 구현 (추후)
            return NextResponse.json({ 
                success: false, 
                error: 'OpenAI 테스트는 아직 구현되지 않았습니다.' 
            }, { status: 400 });
        }
        
        if (provider === 'anthropic') {
            const apiKey = process.env.ANTHROPIC_API_KEY;
            if (!apiKey) {
                return NextResponse.json({ 
                    success: false, 
                    error: 'ANTHROPIC_API_KEY 환경변수가 설정되지 않았습니다.' 
                }, { status: 400 });
            }
            
            // Anthropic 테스트 구현 (추후)
            return NextResponse.json({ 
                success: false, 
                error: 'Anthropic 테스트는 아직 구현되지 않았습니다.' 
            }, { status: 400 });
        }
        
        return NextResponse.json({ 
            success: false, 
            error: `알 수 없는 AI 제공자: ${provider}` 
        }, { status: 400 });
        
    } catch (error: any) {
        console.error('[AI Test] Error:', error);
        return NextResponse.json({ 
            success: false, 
            error: error.message 
        }, { status: 500 });
    }
}
