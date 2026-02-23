-- Migration: 009_report_settings.sql
-- 보고서 설정을 위한 admin_settings 카테고리 추가 및 기본 데이터

-- 1. 기존 CHECK 제약조건 삭제
ALTER TABLE public.admin_settings 
DROP CONSTRAINT IF EXISTS admin_settings_category_check;

-- 2. 새로운 CHECK 제약조건 추가 ('report' 카테고리 포함)
ALTER TABLE public.admin_settings 
ADD CONSTRAINT admin_settings_category_check 
CHECK (category IN ('manse', 'prompt', 'system', 'ai', 'report'));

-- 3. 보고서 관련 설정 데이터 삽입

-- 표지 이미지 URL (기본값: 없음)
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('report_cover_image', 'null', '사주 보고서 표지 이미지 URL', 'report')
ON CONFLICT (key) DO NOTHING;

-- 보고서 제목 템플릿
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('report_title_template', '"사주 분석 보고서"', '보고서 표지 제목 템플릿', 'report')
ON CONFLICT (key) DO NOTHING;

-- 고객명 표시 템플릿
INSERT INTO public.admin_settings (key, value, description, category) VALUES
('report_name_template', '"{name} 님"', '보고서 표지 고객명 표시 템플릿', 'report')
ON CONFLICT (key) DO NOTHING;

-- 4. Storage Bucket 설정 (report-assets)
INSERT INTO storage.buckets (id, name, public)
VALUES ('report-assets', 'report-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policy: 누구나 조회 가능
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'report-assets' );

-- Storage Policy: 인증된 사용자(관리자)만 업로드/수정/삭제 가능
-- (여기서는 간단히 인증된 모든 사용자에게 권한 부여, 실제 배포 시 관리자 체크 권장)
CREATE POLICY "Authenticated Upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'report-assets' );

CREATE POLICY "Authenticated Update"
ON storage.objects FOR UPDATE
TO authenticated
USING ( bucket_id = 'report-assets' );

CREATE POLICY "Authenticated Delete"
ON storage.objects FOR DELETE
TO authenticated
USING ( bucket_id = 'report-assets' );
