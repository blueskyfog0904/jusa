-- 007_advanced_analysis_columns.sql
-- 합충형파해, 오행 분포, 납음오행 컬럼 추가
-- 이미 존재하는 컬럼은 건너뜀

-- birth_charts 테이블에 새 컬럼 추가 (존재하지 않는 경우만)
DO $$ 
BEGIN
    -- relations (합충형파해)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'birth_charts' AND column_name = 'relations') THEN
        ALTER TABLE birth_charts ADD COLUMN relations JSONB;
    END IF;
    
    -- element_distribution (오행 분포)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'birth_charts' AND column_name = 'element_distribution') THEN
        ALTER TABLE birth_charts ADD COLUMN element_distribution JSONB;
    END IF;
    
    -- element_missing (부족 오행)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'birth_charts' AND column_name = 'element_missing') THEN
        ALTER TABLE birth_charts ADD COLUMN element_missing TEXT[];
    END IF;
    
    -- element_excessive (과다 오행)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'birth_charts' AND column_name = 'element_excessive') THEN
        ALTER TABLE birth_charts ADD COLUMN element_excessive TEXT[];
    END IF;
    
    -- napeum_year (년주 납음)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'birth_charts' AND column_name = 'napeum_year') THEN
        ALTER TABLE birth_charts ADD COLUMN napeum_year TEXT;
    END IF;
    
    -- napeum_day (일주 납음)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'birth_charts' AND column_name = 'napeum_day') THEN
        ALTER TABLE birth_charts ADD COLUMN napeum_day TEXT;
    END IF;
END $$;

-- 컬럼 설명 추가
COMMENT ON COLUMN birth_charts.relations IS '합충형파해 분석 결과 (육합, 삼합, 반합, 방합, 육충, 삼형, 자형, 파, 해, 천간합)';
COMMENT ON COLUMN birth_charts.element_distribution IS '오행 분포 {wood, fire, earth, metal, water}';
COMMENT ON COLUMN birth_charts.element_missing IS '부족한 오행 배열';
COMMENT ON COLUMN birth_charts.element_excessive IS '과다한 오행 배열';
COMMENT ON COLUMN birth_charts.napeum_year IS '년주 납음오행 이름';
COMMENT ON COLUMN birth_charts.napeum_day IS '일주 납음오행 이름';
