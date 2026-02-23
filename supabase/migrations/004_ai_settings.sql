-- Migration: 004_ai_settings.sql
-- AI 모델 설정 데이터 추가

-- 1. 기존 CHECK 제약조건 삭제 (ai 카테고리 추가를 위해)
ALTER TABLE public.admin_settings 
DROP CONSTRAINT IF EXISTS admin_settings_category_check;

-- 2. 새로운 CHECK 제약조건 추가 (ai 카테고리 포함)
ALTER TABLE public.admin_settings 
ADD CONSTRAINT admin_settings_category_check 
CHECK (category IN ('manse', 'prompt', 'system', 'ai'));

-- 3. AI 설정 데이터 삽입

-- 현재 AI 제공자
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('ai_provider', '"gemini"', '현재 사용 중인 AI 제공자 (gemini, openai, anthropic)', 'ai')
ON CONFLICT (key) DO NOTHING;

-- 현재 AI 모델
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('ai_model', '"gemini-2.0-flash"', '현재 사용 중인 AI 모델', 'ai')
ON CONFLICT (key) DO NOTHING;

-- AI 모델 설정 목록
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('ai_models_config', '{
  "gemini": {
    "name": "Google Gemini",
    "envKey": "GEMINI_API_KEY",
    "models": [
      {"id": "gemini-2.0-flash", "name": "Gemini 2.0 Flash", "speed": "fastest", "quality": "high", "costTier": "low"},
      {"id": "gemini-2.0-flash-lite", "name": "Gemini 2.0 Flash Lite", "speed": "fastest", "quality": "medium", "costTier": "lowest"},
      {"id": "gemini-1.5-pro", "name": "Gemini 1.5 Pro", "speed": "medium", "quality": "highest", "costTier": "high"},
      {"id": "gemini-1.5-flash", "name": "Gemini 1.5 Flash", "speed": "fast", "quality": "high", "costTier": "low"}
    ]
  },
  "openai": {
    "name": "OpenAI",
    "envKey": "OPENAI_API_KEY",
    "models": [
      {"id": "gpt-4o", "name": "GPT-4o", "speed": "fast", "quality": "highest", "costTier": "high"},
      {"id": "gpt-4o-mini", "name": "GPT-4o Mini", "speed": "fastest", "quality": "high", "costTier": "low"},
      {"id": "gpt-4-turbo", "name": "GPT-4 Turbo", "speed": "medium", "quality": "highest", "costTier": "high"},
      {"id": "gpt-3.5-turbo", "name": "GPT-3.5 Turbo", "speed": "fastest", "quality": "medium", "costTier": "lowest"}
    ]
  },
  "anthropic": {
    "name": "Anthropic Claude",
    "envKey": "ANTHROPIC_API_KEY",
    "models": [
      {"id": "claude-3-5-sonnet-20241022", "name": "Claude 3.5 Sonnet", "speed": "fast", "quality": "highest", "costTier": "medium"},
      {"id": "claude-3-5-haiku-20241022", "name": "Claude 3.5 Haiku", "speed": "fastest", "quality": "high", "costTier": "low"},
      {"id": "claude-3-opus-20240229", "name": "Claude 3 Opus", "speed": "slow", "quality": "highest", "costTier": "highest"}
    ]
  }
}', 'AI 제공자별 모델 설정 목록', 'ai')
ON CONFLICT (key) DO NOTHING;

-- AI 응답 설정
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('ai_temperature', '0.7', 'AI 응답 온도 (0.0-2.0, 낮을수록 일관성, 높을수록 창의성)', 'ai')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.admin_settings (key, value, description, category) VALUES
('ai_max_tokens', '4096', 'AI 최대 응답 토큰 수', 'ai')
ON CONFLICT (key) DO NOTHING;

