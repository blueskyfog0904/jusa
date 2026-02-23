-- 011_report_toc.sql
-- 보고서 목차 설정 및 프롬프트 동적화

-- 1. saju_reports 테이블에 sections JSONB 컬럼 추가
ALTER TABLE public.saju_reports 
ADD COLUMN IF NOT EXISTS sections JSONB DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.saju_reports.sections IS '동적 섹션 데이터 (key: content)';

-- 2. 기본 프롬프트 데이터 삽입 (기존 reportGenerator.ts의 하드코딩된 프롬프트를 DB로 이동)

-- Part 1: 성격 (prompt_personality) - 이미 존재할 수 있으므로 ON CONFLICT UPDATE
INSERT INTO public.admin_settings (category, key, value, description) VALUES
('prompt', 'prompt_personality', 
'"${ctx}\n\n위 사주 정보를 바탕으로 **Part 1: 나의 사주팔자 상세분석**을 작성해주세요.\n\n다음 항목을 포함해야 합니다:\n1. 일주(${ctx.match(/일주: (\S+)/)?.[1]})의 핵심 기질과 성격\n2. 년주/월주/시주가 성격에 미치는 영향\n3. 오행 분포에 따른 균형/불균형 분석\n4. 성장 환경과 가정사 추론\n5. 강점과 보완점\n\n분량: 약 1500-2000자\n형식: 마크다운, 소제목 사용"', 
'성격 및 기질 분석 프롬프트')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Part 2: 황금기 (prompt_golden_age)
INSERT INTO public.admin_settings (category, key, value, description) VALUES
('prompt', 'prompt_golden_age', 
'"${ctx}\n\n[대운 정보]\n${extra?.daewoon ? `시작 나이: ${extra.daewoon.startAge}세, 방향: ${extra.daewoon.direction}` : ''정보 없음''}\n\n위 정보를 바탕으로 **Part 2: 내 인생의 황금기**를 작성해주세요.\n\n다음 항목을 포함:\n1. 인생의 고점과 저점 시기 (구체적 연도)\n2. 부와 성공이 예약된 황금기\n3. 조심해야 할 인생의 암흑기\n4. 각 시기별 조언\n\n분량: 약 1200-1500자"', 
'인생의 황금기 및 대운 분석 프롬프트')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Part 3: 연애/결혼 (prompt_relationship)
INSERT INTO public.admin_settings (category, key, value, description) VALUES
('prompt', 'prompt_relationship', 
'"${ctx}\n\n**Part 3: 연애운과 배우자운**을 작성해주세요.\n\n분석 포인트:\n1. 연애 성향과 연애운 (일지, 재성/관성 분석)\n2. 이상적인 배우자상\n3. 결혼 적기와 결혼운\n4. 결혼 생활 전망과 조언\n\n분량: 약 1200-1500자"', 
'연애운 및 배우자운 분석 프롬프트')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Part 4: 재물 (prompt_wealth)
INSERT INTO public.admin_settings (category, key, value, description) VALUES
('prompt', 'prompt_wealth', 
'"${ctx}\n\n**Part 4: 나의 재물운 분석**을 작성해주세요.\n\n분석 포인트:\n1. 타고난 재물운 (정재/편재 분석)\n2. 재물 축적 방식과 투자 성향\n3. 재물운이 좋은 시기와 주의할 시기\n4. 재물 관리 조언\n\n분량: 약 1000-1200자"', 
'재물운 및 투자 조언 프롬프트')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Part 5: 직업 (prompt_career)
INSERT INTO public.admin_settings (category, key, value, description) VALUES
('prompt', 'prompt_career', 
'"${ctx}\n\n**Part 5: 직업과 성공의 운명**을 작성해주세요.\n\n분석 포인트:\n1. 적성과 추천 직업 분야\n2. 직장운 vs 사업운\n3. 성공을 위한 전략\n4. 피해야 할 직종\n\n분량: 약 1000-1200자"', 
'직업운 및 성공 전략 프롬프트')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Part 6: 건강 (prompt_health)
INSERT INTO public.admin_settings (category, key, value, description) VALUES
('prompt', 'prompt_health', 
'"${ctx}\n\n**Part 6: 건강과 체질**을 작성해주세요.\n\n분석 포인트:\n1. 타고난 체질과 건강 특성\n2. 주의해야 할 건강 문제 (약한 오행 기반)\n3. 건강 관리 방법과 개선 조언\n\n분량: 약 800-1000자"', 
'건강 및 체질 분석 프롬프트')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Part 7: 귀인 (prompt_benefactor)
INSERT INTO public.admin_settings (category, key, value, description) VALUES
('prompt', 'prompt_benefactor', 
'"${ctx}\n\n**Part 7: 운명의 귀인**을 작성해주세요.\n\n분석 포인트:\n1. 귀인(도움을 주는 사람)의 특성\n2. 귀인을 만나는 시기\n3. 귀인을 만나는 방법과 조언\n4. 주의해야 할 인연\n\n분량: 약 1000-1200자"', 
'귀인 분석 프롬프트')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Part 8: 개운법 (prompt_guide)
INSERT INTO public.admin_settings (category, key, value, description) VALUES
('prompt', 'prompt_guide', 
'"${ctx}\n\n**Part 8: 개운법 - 운명을 바꾸는 방법**을 작성해주세요.\n\n분석 포인트:\n1. 용신 활용법 (부족한 오행 보충)\n2. 행운의 색상, 숫자, 방위\n3. 좋은 습관과 마음가짐\n4. 피해야 할 것들\n\n분량: 약 1000-1200자"', 
'개운법 및 조언 프롬프트')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;


-- 3. 목차 설정 (report_toc_config) 초기 데이터 삽입
-- JSON 배열 형태로 순서와 매핑 정보를 저장
INSERT INTO public.admin_settings (category, key, value, description) VALUES
('report', 'report_toc_config', 
'[
    {"id": "part1", "title": "나의 사주팔자 상세분석", "promptId": "prompt_personality"},
    {"id": "part2", "title": "내 인생의 황금기", "promptId": "prompt_golden_age"},
    {"id": "part3", "title": "연애운과 배우자운", "promptId": "prompt_relationship"},
    {"id": "part4", "title": "나의 재물운 분석", "promptId": "prompt_wealth"},
    {"id": "part5", "title": "직업과 성공의 운명", "promptId": "prompt_career"},
    {"id": "part6", "title": "건강과 체질", "promptId": "prompt_health"},
    {"id": "part7", "title": "운명의 귀인", "promptId": "prompt_benefactor"},
    {"id": "part8", "title": "개운법", "promptId": "prompt_guide"}
]', 
'보고서 목차 및 프롬프트 매핑 설정')
ON CONFLICT (key) DO NOTHING;
