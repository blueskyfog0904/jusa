-- 008_saju_reports.sql
-- 종합 사주 보고서 저장 테이블

CREATE TABLE IF NOT EXISTS public.saju_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    birth_chart_id UUID NOT NULL UNIQUE REFERENCES public.birth_charts(id) ON DELETE CASCADE,
    
    -- Part 1-8: 기본 분석 (개별 TEXT)
    part1_personality TEXT,      -- 나의 사주팔자 상세분석
    part2_golden_age TEXT,       -- 내 인생의 황금기
    part3_relationship TEXT,     -- 연애운과 배우자운
    part4_wealth TEXT,           -- 나의 재물운 분석
    part5_career TEXT,           -- 직업과 성공의 운명
    part6_health TEXT,           -- 건강과 체질
    part7_benefactor TEXT,       -- 운명의 귀인
    part8_guide TEXT,            -- 개운법
    
    -- Part 9: 월별 운세 (12개월)
    part9_month_01 TEXT,
    part9_month_02 TEXT,
    part9_month_03 TEXT,
    part9_month_04 TEXT,
    part9_month_05 TEXT,
    part9_month_06 TEXT,
    part9_month_07 TEXT,
    part9_month_08 TEXT,
    part9_month_09 TEXT,
    part9_month_10 TEXT,
    part9_month_11 TEXT,
    part9_month_12 TEXT,
    
    -- Part 10: 10년 운세
    part10_year_01 TEXT,  -- 현재년
    part10_year_02 TEXT,  -- +1년
    part10_year_03 TEXT,  -- +2년
    part10_year_04 TEXT,  -- +3년
    part10_year_05 TEXT,  -- +4년
    part10_year_06 TEXT,  -- +5년
    part10_year_07 TEXT,  -- +6년
    part10_year_08 TEXT,  -- +7년
    part10_year_09 TEXT,  -- +8년
    part10_year_10 TEXT,  -- +9년
    
    -- 메타데이터
    base_year INTEGER NOT NULL DEFAULT 2026,  -- 기준 연도 (월별/년별 운세)
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'generating', 'completed', 'failed')),
    progress INTEGER NOT NULL DEFAULT 0,
    total_sections INTEGER NOT NULL DEFAULT 30,
    current_section TEXT,
    error_message TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_saju_reports_birth_chart ON public.saju_reports(birth_chart_id);
CREATE INDEX IF NOT EXISTS idx_saju_reports_status ON public.saju_reports(status);

-- 컬럼 설명
COMMENT ON TABLE public.saju_reports IS '종합 사주 분석 보고서';
COMMENT ON COLUMN public.saju_reports.status IS 'pending: 대기, generating: 생성중, completed: 완료, failed: 실패';
COMMENT ON COLUMN public.saju_reports.progress IS '생성 진행률 (0-30)';
COMMENT ON COLUMN public.saju_reports.base_year IS '월별/년별 운세의 기준 연도';

-- RLS 정책
ALTER TABLE public.saju_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "saju_reports_select_all" ON public.saju_reports
    FOR SELECT USING (true);
    
CREATE POLICY "saju_reports_insert_all" ON public.saju_reports
    FOR INSERT WITH CHECK (true);
    
CREATE POLICY "saju_reports_update_all" ON public.saju_reports
    FOR UPDATE USING (true);

-- updated_at 자동 갱신 트리거
CREATE OR REPLACE FUNCTION update_saju_reports_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_saju_reports_updated_at
    BEFORE UPDATE ON public.saju_reports
    FOR EACH ROW
    EXECUTE FUNCTION update_saju_reports_updated_at();
