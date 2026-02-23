-- ============================================
-- 사주 분석 서비스 - 초기 스키마 마이그레이션
-- 생성일: 2026-01-09
-- ============================================

-- 기존 테이블 삭제 (재설정)
DROP TABLE IF EXISTS public.fortune_cache CASCADE;
DROP TABLE IF EXISTS public.reports CASCADE;
DROP TABLE IF EXISTS public.report_sessions CASCADE;
DROP TABLE IF EXISTS public.birth_charts CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- 기존 RLS 정책 삭제
DROP POLICY IF EXISTS "Enable read access for all users" ON public.users;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.users;
DROP TABLE IF EXISTS public.users CASCADE;

-- ============================================
-- 1. profiles (사용자 프로필)
-- ============================================
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE,
    display_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================
-- 2. birth_charts (출생 정보 / 사주 원국)
-- ============================================
CREATE TABLE public.birth_charts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    
    -- 기본 정보
    name TEXT NOT NULL,
    birth_date DATE NOT NULL,
    birth_time TIME,
    birth_time_unknown BOOLEAN DEFAULT FALSE,
    gender TEXT NOT NULL CHECK (gender IN ('male', 'female')),
    calendar_type TEXT DEFAULT 'solar' CHECK (calendar_type IN ('solar', 'lunar')),
    is_leap_month BOOLEAN DEFAULT FALSE,
    
    -- 계산된 사주 4주 8자
    year_gan TEXT NOT NULL,  -- 년간 (乙, 丙, ...)
    year_ji TEXT NOT NULL,   -- 년지 (丑, 午, ...)
    month_gan TEXT NOT NULL,
    month_ji TEXT NOT NULL,
    day_gan TEXT NOT NULL,   -- 일간 (일주, 본인)
    day_ji TEXT NOT NULL,
    hour_gan TEXT,
    hour_ji TEXT,
    
    -- 십성 (Ten Gods)
    year_ten_god TEXT,       -- 년주 십성
    month_ten_god TEXT,
    hour_ten_god TEXT,
    year_ji_ten_god TEXT,    -- 년지 십성
    month_ji_ten_god TEXT,
    day_ji_ten_god TEXT,
    hour_ji_ten_god TEXT,
    
    -- 오행 분석
    element_distribution JSONB,  -- {"wood": 2, "fire": 3, "earth": 2, "metal": 1, "water": 0}
    yong_shin TEXT,              -- 용신 (필요한 오행)
    gi_shin TEXT,                -- 기신 (해로운 오행)
    
    -- 메타데이터
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- birth_charts 인덱스
CREATE INDEX idx_birth_charts_profile_id ON public.birth_charts(profile_id);
CREATE INDEX idx_birth_charts_created_at ON public.birth_charts(created_at DESC);

-- ============================================
-- 3. report_sessions (보고서 세션)
-- ============================================
CREATE TABLE public.report_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    birth_chart_id UUID NOT NULL REFERENCES public.birth_charts(id) ON DELETE CASCADE,
    
    total_parts INTEGER DEFAULT 10,
    completed_parts INTEGER DEFAULT 0,
    status TEXT DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'failed')),
    
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_report_sessions_birth_chart ON public.report_sessions(birth_chart_id);

-- ============================================
-- 4. reports (분석 보고서)
-- ============================================
CREATE TABLE public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    birth_chart_id UUID NOT NULL REFERENCES public.birth_charts(id) ON DELETE CASCADE,
    session_id UUID REFERENCES public.report_sessions(id) ON DELETE SET NULL,
    
    -- 파트 정보
    part_number INTEGER NOT NULL CHECK (part_number BETWEEN 1 AND 10),
    part_title TEXT NOT NULL,
    
    -- 내용
    content TEXT,  -- 마크다운 형식
    
    -- 월별/연간 운세용
    target_year INTEGER,
    target_month INTEGER CHECK (target_month IS NULL OR target_month BETWEEN 1 AND 12),
    
    -- 상태
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'generating', 'completed', 'failed')),
    
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    -- 중복 방지
    UNIQUE(birth_chart_id, part_number, target_year, target_month)
);

CREATE INDEX idx_reports_birth_chart ON public.reports(birth_chart_id);
CREATE INDEX idx_reports_status ON public.reports(status);

-- ============================================
-- 5. fortune_cache (운세 캐시)
-- ============================================
CREATE TABLE public.fortune_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    birth_chart_id UUID NOT NULL REFERENCES public.birth_charts(id) ON DELETE CASCADE,
    
    -- 대상 기간
    year INTEGER NOT NULL,
    month INTEGER,  -- NULL이면 연간 운세
    
    -- 계산된 데이터
    fortune_data JSONB NOT NULL,  -- 대운/세운/월운 계산 결과
    ai_analysis TEXT,             -- AI 분석 결과
    
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    expires_at TIMESTAMPTZ,       -- 캐시 만료일
    
    UNIQUE(birth_chart_id, year, month)
);

CREATE INDEX idx_fortune_cache_birth_chart ON public.fortune_cache(birth_chart_id);
CREATE INDEX idx_fortune_cache_period ON public.fortune_cache(year, month);

-- ============================================
-- RLS (Row Level Security) 정책
-- ============================================

-- profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_all" ON public.profiles
    FOR SELECT USING (true);

CREATE POLICY "profiles_insert_all" ON public.profiles
    FOR INSERT WITH CHECK (true);

CREATE POLICY "profiles_update_own" ON public.profiles
    FOR UPDATE USING (true);

-- birth_charts
ALTER TABLE public.birth_charts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "birth_charts_select_all" ON public.birth_charts
    FOR SELECT USING (true);

CREATE POLICY "birth_charts_insert_all" ON public.birth_charts
    FOR INSERT WITH CHECK (true);

CREATE POLICY "birth_charts_update_all" ON public.birth_charts
    FOR UPDATE USING (true);

-- report_sessions
ALTER TABLE public.report_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "report_sessions_select_all" ON public.report_sessions
    FOR SELECT USING (true);

CREATE POLICY "report_sessions_insert_all" ON public.report_sessions
    FOR INSERT WITH CHECK (true);

CREATE POLICY "report_sessions_update_all" ON public.report_sessions
    FOR UPDATE USING (true);

-- reports
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reports_select_all" ON public.reports
    FOR SELECT USING (true);

CREATE POLICY "reports_insert_all" ON public.reports
    FOR INSERT WITH CHECK (true);

CREATE POLICY "reports_update_all" ON public.reports
    FOR UPDATE USING (true);

-- fortune_cache
ALTER TABLE public.fortune_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "fortune_cache_select_all" ON public.fortune_cache
    FOR SELECT USING (true);

CREATE POLICY "fortune_cache_insert_all" ON public.fortune_cache
    FOR INSERT WITH CHECK (true);

-- ============================================
-- 파트 번호 참조용 코멘트
-- ============================================
COMMENT ON TABLE public.reports IS '
Part 1: 나의 사주팔자 상세분석 (사주원국 심층 해석)
Part 2: 내 인생의 황금기 (대운과 세운 분석)
Part 3: 연애운과 배우자운 (인연과 결혼 분석)
Part 4: 나의 재물운 분석 (재물과 투자 분석)
Part 5: 직업과 성공의 운명 (직업운 분석)
Part 6: 사주로 보는 건강과 체질 (건강운 분석)
Part 7: 당신을 도와줄 운명의 귀인 (귀인과 인연 분석)
Part 8: 운명을 바꾸는 방법 (개운 가이드)
Part 9: 월별 상세 운세 (월운 분석)
Part 10: 앞으로의 10년간 운명 분석 (대운 흐름)
';

-- ============================================
-- 완료!
-- ============================================
