-- ============================================
-- 사주 분석 서비스 - 스키마 재설계 마이그레이션
-- 생성일: 2026-01-12
-- 
-- 변경 사항:
-- 1. birth_charts 테이블 확장 (12운성, 공망, 신살, 지장간)
-- 2. saju_analysis 테이블 신규 (대운 저장)
-- 3. yearly_fortunes 테이블 신규 (세운+월운)
-- 4. fortune_cache 테이블 폐기
-- ============================================

-- ============================================
-- 1. birth_charts 테이블 확장
-- ============================================

-- 12운성 (일간 기준)
ALTER TABLE public.birth_charts 
ADD COLUMN IF NOT EXISTS luck_star_year TEXT,
ADD COLUMN IF NOT EXISTS luck_star_month TEXT,
ADD COLUMN IF NOT EXISTS luck_star_day TEXT,
ADD COLUMN IF NOT EXISTS luck_star_hour TEXT;

COMMENT ON COLUMN public.birth_charts.luck_star_year IS '년지 12운성 (장생~양)';
COMMENT ON COLUMN public.birth_charts.luck_star_month IS '월지 12운성';
COMMENT ON COLUMN public.birth_charts.luck_star_day IS '일지 12운성';
COMMENT ON COLUMN public.birth_charts.luck_star_hour IS '시지 12운성';

-- 공망
ALTER TABLE public.birth_charts 
ADD COLUMN IF NOT EXISTS gongmang_1 TEXT,
ADD COLUMN IF NOT EXISTS gongmang_2 TEXT;

COMMENT ON COLUMN public.birth_charts.gongmang_1 IS '공망 지지 1';
COMMENT ON COLUMN public.birth_charts.gongmang_2 IS '공망 지지 2';

-- 신살 (JSONB 배열)
ALTER TABLE public.birth_charts 
ADD COLUMN IF NOT EXISTS sinsals JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.birth_charts.sinsals IS '신살 배열 [{name, positions, type, description}]';

-- 지장간 (JSONB)
ALTER TABLE public.birth_charts 
ADD COLUMN IF NOT EXISTS jijanggan JSONB;

COMMENT ON COLUMN public.birth_charts.jijanggan IS '지장간 {year: {...}, month: {...}, day: {...}, hour: {...}}';

-- 대운 기본 정보
ALTER TABLE public.birth_charts 
ADD COLUMN IF NOT EXISTS daewoon_start_age INTEGER,
ADD COLUMN IF NOT EXISTS daewoon_direction TEXT CHECK (daewoon_direction IN ('순행', '역행'));

COMMENT ON COLUMN public.birth_charts.daewoon_start_age IS '대운 시작 나이';
COMMENT ON COLUMN public.birth_charts.daewoon_direction IS '대운 순행/역행';

-- ============================================
-- 2. saju_analysis 테이블 (대운 상세)
-- ============================================
CREATE TABLE IF NOT EXISTS public.saju_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    birth_chart_id UUID NOT NULL UNIQUE REFERENCES public.birth_charts(id) ON DELETE CASCADE,
    
    -- 대운 10개 기둥
    -- [{gan, ji, tenGod, jiTenGod, luckStar, startAge, endAge}]
    daewoon_pillars JSONB NOT NULL DEFAULT '[]'::jsonb,
    
    -- 분석 버전 (알고리즘 변경 시 재계산용)
    analysis_version TEXT DEFAULT '1.0',
    
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

COMMENT ON TABLE public.saju_analysis IS '사주 분석 상세 (대운 등)';
CREATE INDEX IF NOT EXISTS idx_saju_analysis_birth_chart ON public.saju_analysis(birth_chart_id);

-- ============================================
-- 3. yearly_fortunes 테이블 (세운 + 월운)
-- ============================================
CREATE TABLE IF NOT EXISTS public.yearly_fortunes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    birth_chart_id UUID NOT NULL REFERENCES public.birth_charts(id) ON DELETE CASCADE,
    
    -- 세운 데이터
    year INTEGER NOT NULL,
    age INTEGER NOT NULL,           -- 만 나이
    korean_age INTEGER NOT NULL,    -- 한국 나이
    gan TEXT NOT NULL,              -- 천간
    ji TEXT NOT NULL,               -- 지지
    ten_god TEXT,                   -- 천간 십성
    ji_ten_god TEXT,                -- 지지 십성
    luck_star TEXT,                 -- 12운성
    
    -- 월운 12개월 (JSONB)
    -- [{month, gan, ji, tenGod, jiTenGod, luckStar}]
    monthly_fortunes JSONB DEFAULT '[]'::jsonb,
    
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    -- 사주+연도 유니크
    UNIQUE(birth_chart_id, year)
);

COMMENT ON TABLE public.yearly_fortunes IS '세운(연운) 및 월운 데이터';
CREATE INDEX IF NOT EXISTS idx_yearly_fortunes_birth_chart ON public.yearly_fortunes(birth_chart_id);
CREATE INDEX IF NOT EXISTS idx_yearly_fortunes_year ON public.yearly_fortunes(year);

-- ============================================
-- 4. fortune_cache 테이블 폐기
-- ============================================
DROP TABLE IF EXISTS public.fortune_cache CASCADE;

-- ============================================
-- RLS 정책
-- ============================================

-- saju_analysis
ALTER TABLE public.saju_analysis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "saju_analysis_select_all" ON public.saju_analysis
    FOR SELECT USING (true);
    
CREATE POLICY "saju_analysis_insert_all" ON public.saju_analysis
    FOR INSERT WITH CHECK (true);
    
CREATE POLICY "saju_analysis_update_all" ON public.saju_analysis
    FOR UPDATE USING (true);

-- yearly_fortunes
ALTER TABLE public.yearly_fortunes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "yearly_fortunes_select_all" ON public.yearly_fortunes
    FOR SELECT USING (true);
    
CREATE POLICY "yearly_fortunes_insert_all" ON public.yearly_fortunes
    FOR INSERT WITH CHECK (true);
    
CREATE POLICY "yearly_fortunes_update_all" ON public.yearly_fortunes
    FOR UPDATE USING (true);
