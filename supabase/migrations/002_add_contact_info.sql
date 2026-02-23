-- ============================================
-- 사주 분석 서비스 - 연락처 정보 추가 마이그레이션
-- 생성일: 2026-01-10
-- ============================================

-- birth_charts 테이블에 연락처 정보 컬럼 추가
ALTER TABLE public.birth_charts 
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS address TEXT;

-- 즐겨찾기 컬럼 추가 (추후 기능용)
ALTER TABLE public.birth_charts 
ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN DEFAULT FALSE;

-- 메모 컬럼 추가 (추후 기능용)
ALTER TABLE public.birth_charts 
ADD COLUMN IF NOT EXISTS memo TEXT;

-- 이름 검색을 위한 인덱스 추가
CREATE INDEX IF NOT EXISTS idx_birth_charts_name ON public.birth_charts(name);

-- 즐겨찾기 필터링을 위한 인덱스
CREATE INDEX IF NOT EXISTS idx_birth_charts_favorite ON public.birth_charts(is_favorite) WHERE is_favorite = TRUE;

-- ============================================
-- 컬럼 설명:
-- phone: 연락처 (선택)
-- email: 이메일 (선택)
-- address: 주소 (선택)
-- is_favorite: 즐겨찾기 여부
-- memo: 개인 메모
-- ============================================
