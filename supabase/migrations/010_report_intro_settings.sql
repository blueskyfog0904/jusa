-- 보고서 소개글 설정 추가

INSERT INTO public.admin_settings (category, key, value, description)
VALUES 
    ('report', 'report_intro_content', to_jsonb(E'안녕하세요, {name}님.\n\n귀하의 사주 분석 결과를 전해드리게 되어 기쁩니다.\n이 보고서가 귀하의 삶에 작은 도움이 되기를 바랍니다.'::text), '보고서 소개글 본문'),
    ('report', 'report_intro_font_size', to_jsonb('15'::text), '소개글 폰트 크기 (pt)'),
    ('report', 'report_intro_font_bold', to_jsonb('false'::text), '소개글 폰트 굵게 여부 (true/false)'),
    ('report', 'report_intro_alignment', to_jsonb('LEFT'::text), '소개글 정렬 (LEFT, CENTER, RIGHT, JUSTIFIED)'),
    ('report', 'report_intro_line_height', to_jsonb('1.5'::text), '소개글 줄 간격')
ON CONFLICT (key) DO NOTHING;
