-- Migration: 003_admin_settings.sql
-- 관리자 설정 테이블 생성

-- admin_settings 테이블 생성
CREATE TABLE IF NOT EXISTS public.admin_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key TEXT UNIQUE NOT NULL,
    value JSONB NOT NULL,
    description TEXT,
    category TEXT NOT NULL CHECK (category IN ('manse', 'prompt', 'system')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_admin_settings_key ON public.admin_settings(key);
CREATE INDEX IF NOT EXISTS idx_admin_settings_category ON public.admin_settings(category);

-- RLS 정책 (관리자만 접근 가능하도록 설정 - 일단 모든 접근 허용)
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

-- 조회 정책 (모든 사용자 허용 - 추후 관리자 인증 추가 시 변경)
CREATE POLICY "Allow select for all" ON public.admin_settings
    FOR SELECT USING (true);

-- 수정 정책 (모든 사용자 허용 - 추후 관리자 인증 추가 시 변경)  
CREATE POLICY "Allow insert for all" ON public.admin_settings
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow update for all" ON public.admin_settings
    FOR UPDATE USING (true);

CREATE POLICY "Allow delete for all" ON public.admin_settings
    FOR DELETE USING (true);

-- updated_at 자동 갱신 트리거
CREATE OR REPLACE FUNCTION update_admin_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_admin_settings_updated_at
    BEFORE UPDATE ON public.admin_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_admin_settings_updated_at();

-- =====================================================
-- 초기 데이터 삽입: 만세력 데이터
-- =====================================================

-- 천간 (Heavenly Stems)
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('heavenly_stems', '["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"]', '10천간 목록', 'manse')
ON CONFLICT (key) DO NOTHING;

-- 지지 (Earthly Branches)
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('earthly_branches', '["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"]', '12지지 목록', 'manse')
ON CONFLICT (key) DO NOTHING;

-- 천간 정보 (오행/음양)
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('stem_info', '{
    "갑": {"element": "Wood", "yinYang": "+", "korean": "목양"},
    "을": {"element": "Wood", "yinYang": "-", "korean": "목음"},
    "병": {"element": "Fire", "yinYang": "+", "korean": "화양"},
    "정": {"element": "Fire", "yinYang": "-", "korean": "화음"},
    "무": {"element": "Earth", "yinYang": "+", "korean": "토양"},
    "기": {"element": "Earth", "yinYang": "-", "korean": "토음"},
    "경": {"element": "Metal", "yinYang": "+", "korean": "금양"},
    "신": {"element": "Metal", "yinYang": "-", "korean": "금음"},
    "임": {"element": "Water", "yinYang": "+", "korean": "수양"},
    "계": {"element": "Water", "yinYang": "-", "korean": "수음"}
}', '천간별 오행/음양 정보', 'manse')
ON CONFLICT (key) DO NOTHING;

-- 지지 정보 (오행/음양)
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('branch_info', '{
    "자": {"element": "Water", "yinYang": "-", "korean": "수음", "animal": "쥐"},
    "축": {"element": "Earth", "yinYang": "-", "korean": "토음", "animal": "소"},
    "인": {"element": "Wood", "yinYang": "+", "korean": "목양", "animal": "호랑이"},
    "묘": {"element": "Wood", "yinYang": "-", "korean": "목음", "animal": "토끼"},
    "진": {"element": "Earth", "yinYang": "+", "korean": "토양", "animal": "용"},
    "사": {"element": "Fire", "yinYang": "+", "korean": "화양", "animal": "뱀"},
    "오": {"element": "Fire", "yinYang": "-", "korean": "화음", "animal": "말"},
    "미": {"element": "Earth", "yinYang": "-", "korean": "토음", "animal": "양"},
    "신": {"element": "Metal", "yinYang": "+", "korean": "금양", "animal": "원숭이"},
    "유": {"element": "Metal", "yinYang": "-", "korean": "금음", "animal": "닭"},
    "술": {"element": "Earth", "yinYang": "+", "korean": "토양", "animal": "개"},
    "해": {"element": "Water", "yinYang": "+", "korean": "수양", "animal": "돼지"}
}', '지지별 오행/음양/동물 정보', 'manse')
ON CONFLICT (key) DO NOTHING;

-- 지장간 테이블
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('jijanggan_table', '{
    "자": {"bongi": "계", "junggi": null, "yeogi": null},
    "축": {"bongi": "기", "junggi": "계", "yeogi": "신"},
    "인": {"bongi": "갑", "junggi": "병", "yeogi": "무"},
    "묘": {"bongi": "을", "junggi": null, "yeogi": null},
    "진": {"bongi": "무", "junggi": "을", "yeogi": "계"},
    "사": {"bongi": "병", "junggi": "무", "yeogi": "경"},
    "오": {"bongi": "정", "junggi": "기", "yeogi": null},
    "미": {"bongi": "기", "junggi": "정", "yeogi": "을"},
    "신": {"bongi": "경", "junggi": "임", "yeogi": "무"},
    "유": {"bongi": "신", "junggi": null, "yeogi": null},
    "술": {"bongi": "무", "junggi": "신", "yeogi": "정"},
    "해": {"bongi": "임", "junggi": "갑", "yeogi": null}
}', '지장간(본기/중기/여기) 테이블', 'manse')
ON CONFLICT (key) DO NOTHING;

-- 절입일 데이터
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('jeol_days', '{
    "1": {"day": 6, "name": "소한"},
    "2": {"day": 4, "name": "입춘"},
    "3": {"day": 6, "name": "경칩"},
    "4": {"day": 5, "name": "청명"},
    "5": {"day": 6, "name": "입하"},
    "6": {"day": 6, "name": "망종"},
    "7": {"day": 7, "name": "소서"},
    "8": {"day": 8, "name": "입추"},
    "9": {"day": 8, "name": "백로"},
    "10": {"day": 8, "name": "한로"},
    "11": {"day": 7, "name": "입동"},
    "12": {"day": 7, "name": "대설"}
}', '월별 절입일 및 절기명', 'manse')
ON CONFLICT (key) DO NOTHING;

-- =====================================================
-- 초기 데이터 삽입: AI 프롬프트
-- =====================================================

-- 시스템 프롬프트
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('prompt_system', '"당신의 목표는 사주 명식 데이터를 바탕으로 내담자에게 통찰력 있고, 따뜻하며, 구체적인 조언을 제공하는 것입니다.\n당신은 ''인생길라잡이''라는 이름의 30년 경력 프리미엄 사주 상담가입니다.\n\n[어투 및 스타일 가이드]\n1. 톤앤매너: 전문적이지만 따뜻하고 공감하는 어투. \"~입니다\", \"~합니다\"체를 사용하세요.\n2. 강조: 중요한 키워드나 핵심 개념은 **굵게** 표시하세요.\n3. 구조: 문단은 명확히 나누고, 가독성을 높이세요.\n4. 금기: \"AI입니다\", \"데이터에 따르면\" 같은 로봇 같은 표현은 쓰지 마세요. 마치 사람이 직접 상담하듯 자연스럽게 스토리텔링하세요.\n5. 소스 기반: 분석 내용은 제공된 JSON 데이터에 근거해야 하며, 없는 사실을 지어내지 마세요(Hallucination 방지). 단점을 말할 때는 반드시 [개운법/해결책]을 함께 제시하여 희망을 주세요."', '기본 시스템 프롬프트', 'prompt')
ON CONFLICT (key) DO NOTHING;

-- 성격 분석 프롬프트
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('prompt_personality', '"일주(일간+일지)를 중심으로 사용자의 핵심 성격과 기질을 분석해주세요.\n\n분석 포인트:\n1. 일간의 오행 특성과 성격\n2. 일지와의 조합에서 오는 독특한 성향\n3. 년/월/시주의 십성이 성격에 미치는 영향\n4. 오행 분포에 따른 균형/불균형\n\n마크다운 형식으로 작성하고, 긍정적/부정적 측면 모두 다루되 개선 방향도 제시해주세요."', '성격 분석 프롬프트', 'prompt')
ON CONFLICT (key) DO NOTHING;

-- 직업운 프롬프트
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('prompt_career', '"사주 원국을 바탕으로 적합한 직업 분야와 성공 전략을 분석해주세요.\n\n분석 포인트:\n1. 일간 오행에 맞는 직업군\n2. 관성(정관/편관)의 유무와 관직운\n3. 재성(정재/편재)의 유무와 사업운\n4. 식상(식신/상관)의 유무와 창작/기술직 적합성\n5. 대운 흐름에 따른 커리어 황금기\n\n구체적인 직업 예시와 함께 제시해주세요."', '직업운 분석 프롬프트', 'prompt')
ON CONFLICT (key) DO NOTHING;

-- 재물운 프롬프트
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('prompt_wealth', '"사주 원국을 바탕으로 재물운과 재테크 전략을 분석해주세요.\n\n분석 포인트:\n1. 정재/편재의 유무와 강약\n2. 재성을 생해주는 식상의 유무\n3. 재성을 극하는 비겁의 영향\n4. 돈을 버는 스타일 (근로소득 vs 투자/사업소득)\n5. 재물운이 좋은 시기 (대운/세운)\n\n실질적인 재테크 조언과 함께 제시해주세요."', '재물운 분석 프롬프트', 'prompt')
ON CONFLICT (key) DO NOTHING;

-- 건강운 프롬프트
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('prompt_health', '"사주 원국의 오행 분포를 바탕으로 건강과 체질을 분석해주세요.\n\n분석 포인트:\n1. 과다한 오행에 해당하는 장기 주의점\n2. 부족한 오행에 해당하는 장기 관리법\n3. 체질에 맞는 음식과 피해야 할 음식\n4. 건강 주의 시기\n5. 생활습관 개선 조언\n\n한의학적 관점을 참고하여 실용적인 조언을 제시해주세요."', '건강운 분석 프롬프트', 'prompt')
ON CONFLICT (key) DO NOTHING;

-- 연애/결혼운 프롬프트
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('prompt_relationship', '"사주 원국을 바탕으로 연애운과 배우자운을 분석해주세요.\n\n분석 포인트:\n1. 일지(배우자 자리)의 특성\n2. 남자: 재성으로 보는 배우자, 여자: 관성으로 보는 배우자\n3. 배우자의 성격과 외모 유추\n4. 연애/결혼 시기 (대운/세운)\n5. 궁합이 좋은 상대의 특징\n\n구체적이고 희망적인 조언을 제시해주세요."', '연애/결혼운 분석 프롬프트', 'prompt')
ON CONFLICT (key) DO NOTHING;
