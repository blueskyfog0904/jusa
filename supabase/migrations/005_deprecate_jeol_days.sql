-- Migration: 005_deprecate_jeol_days.sql
-- 절입일 데이터 deprecation 처리
-- 이제 solarTermsAstro.ts 모듈에서 astronomia 기반 정밀 계산을 사용함

-- jeol_days 데이터의 description을 DEPRECATED로 업데이트
UPDATE public.admin_settings
SET 
    description = '[DEPRECATED] 월별 절입일 및 절기명 - solarTermsAstro.ts로 대체됨 (astronomia VSOP87 기반 정밀 계산)',
    updated_at = NOW()
WHERE key = 'jeol_days';

-- 참고: 데이터는 삭제하지 않음 (하위 호환성 및 백업용)
-- 향후 완전 마이그레이션 후 삭제 고려 가능
