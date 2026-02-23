-- 보고서 폰트 배율 설정 추가

INSERT INTO public.admin_settings (category, key, value, description)
VALUES (
    'report',
    'report_font_scale',
    to_jsonb(1.5),
    '보고서 전체 폰트 스케일 배율 (기본 1.5)'
)
ON CONFLICT (key) DO NOTHING;
