import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { getAdminSetting } from './adminSettings';

// AI 제공자 타입
export type AIProvider = 'gemini' | 'openai' | 'anthropic';

// AI 모델 설정 인터페이스
export interface AIModelConfig {
    id: string;
    name: string;
    speed: 'fastest' | 'fast' | 'medium' | 'slow';
    quality: 'medium' | 'high' | 'highest';
    costTier: 'lowest' | 'low' | 'medium' | 'high' | 'highest';
}

export interface AIProviderConfig {
    name: string;
    envKey: string;
    models: AIModelConfig[];
}

export interface AIModelsConfig {
    gemini: AIProviderConfig;
    openai: AIProviderConfig;
    anthropic: AIProviderConfig;
}

// 기본값
const DEFAULT_PROVIDER: AIProvider = 'gemini';
const DEFAULT_MODEL = 'gemini-2.0-flash';

// 캐시된 클라이언트
let cachedGeminiClient: GenerativeModel | null = null;
let cachedConfig: { provider: AIProvider; model: string } | null = null;

/**
 * AI 설정 조회
 */
export async function getAISettings(): Promise<{ provider: AIProvider; model: string; temperature: number; maxTokens: number }> {
    const provider = await getAdminSetting<string>('ai_provider', DEFAULT_PROVIDER) as AIProvider;
    const model = await getAdminSetting<string>('ai_model', DEFAULT_MODEL);
    const temperature = await getAdminSetting<number>('ai_temperature', 0.7);
    const maxTokens = await getAdminSetting<number>('ai_max_tokens', 4096);
    
    return { provider, model, temperature, maxTokens };
}

/**
 * AI 모델 설정 목록 조회
 */
export async function getAIModelsConfig(): Promise<AIModelsConfig | undefined> {
    return await getAdminSetting<AIModelsConfig>('ai_models_config', undefined);
}

/**
 * Gemini 모델 인스턴스 가져오기 (동적)
 */
export async function getGeminiModel(): Promise<GenerativeModel> {
    const settings = await getAISettings();
    
    // 캐시 확인 (같은 모델이면 재사용)
    if (cachedGeminiClient && cachedConfig?.provider === 'gemini' && cachedConfig?.model === settings.model) {
        return cachedGeminiClient;
    }
    
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not configured');
    }
    
    const genAI = new GoogleGenerativeAI(apiKey);
    cachedGeminiClient = genAI.getGenerativeModel({ 
        model: settings.model,
        generationConfig: {
            temperature: settings.temperature,
            maxOutputTokens: settings.maxTokens,
        }
    });
    cachedConfig = { provider: 'gemini', model: settings.model };
    
    console.log(`[AI] Gemini model initialized: ${settings.model}`);
    return cachedGeminiClient;
}

/**
 * 스트리밍 지원 AI 컨텐츠 생성
 */
export async function generateAIContentStream(prompt: string) {
    const settings = await getAISettings();
    
    if (settings.provider === 'gemini') {
        const model = await getGeminiModel();
        return model.generateContentStream(prompt);
    }
    
    // OpenAI 지원 (추후 구현)
    if (settings.provider === 'openai') {
        throw new Error('OpenAI provider not yet implemented. Please use Gemini.');
    }
    
    // Anthropic 지원 (추후 구현)
    if (settings.provider === 'anthropic') {
        throw new Error('Anthropic provider not yet implemented. Please use Gemini.');
    }
    
    throw new Error(`Unknown AI provider: ${settings.provider}`);
}

/**
 * 일반 AI 컨텐츠 생성 (비스트리밍)
 */
export async function generateAIContent(prompt: string) {
    const settings = await getAISettings();
    
    if (settings.provider === 'gemini') {
        const model = await getGeminiModel();
        return model.generateContent(prompt);
    }
    
    throw new Error(`Provider ${settings.provider} not yet implemented`);
}

/**
 * 캐시 무효화
 */
export function invalidateAICache() {
    cachedGeminiClient = null;
    cachedConfig = null;
}
