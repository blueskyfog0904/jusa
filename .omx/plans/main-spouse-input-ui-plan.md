# Main 페이지 배우자 입력 UI 확장 계획

## Context
사용자 요청: 메인 페이지 사주 입력 UI에 `배우자` 체크박스를 추가하고, 안내 문구 `배우자가 있을 경우 체크해주세요`를 표시한다. 체크 시 배우자 사주 입력 폼을 사용자 정보 영역 옆(또는 아래)에서 입력할 수 있어야 한다.

현재 구조 기준:
- 입력 UI: `src/components/InputForm.tsx`
- 입력 제출/상태 전파: `src/app/page.tsx` (`handleAnalyze`, `birthData` 상태)
- 분석 API 진입점: `src/app/api/analyze/route.ts`
- 리포트 렌더/저장 경로: `src/components/FullReportView.tsx`, `src/app/api/report/save/route.ts`

---

## Work Objectives
1. 사용자 입력 폼에 배우자 on/off 토글 + 배우자 입력 섹션을 추가한다.
2. 배우자 입력값을 메인 페이지 상태 및 제출 payload에 안정적으로 포함한다.
3. 분석/리포트 경로에서 배우자 필드가 들어와도 기존 기능이 깨지지 않도록 처리한다.
4. 기존 단일 사용자 입력/리포트 흐름을 회귀 없이 유지한다.

---

## Guardrails
### Must Have
- 배우자 체크박스 + 안내 문구가 명확히 노출될 것
- 체크 시에만 배우자 입력 필드가 열릴 것
- 배우자 필드 값이 제출 payload에 포함될 것(옵션 필드)
- 배우자 미체크 상태에서 기존 분석 흐름이 기존과 동일하게 동작할 것

### Must NOT Have
- 배우자 정보 입력을 필수로 강제하지 않기
- 기존 API 필수 파라미터(name, birthDate, gender 등) 계약을 깨지 않기
- 기존 리포트 렌더 및 저장 버튼 동작에 회귀를 만들지 않기

---

## 상태 구조 변경 포인트 (요청 Deliverable #2)
1. `InputForm` 내부 로컬 상태
   - `hasSpouse: boolean`
   - `spouse` 객체(예: `name, year, month, day, hour, minute, gender, calendarType, isLeapMonth, timeUnknown`)
2. `InputForm -> onSubmit` payload 확장
   - `hasSpouse`
   - `spouseData` (hasSpouse=true일 때만 유효 값)
3. `src/app/page.tsx` 상태/타입 확장
   - 기존 `BirthData`에 `spouseData?`(옵셔널) 추가
   - `handleAnalyze`에서 API 전송 payload와 리포트용 상태를 함께 확장
4. API 수신 모델(`src/app/api/analyze/route.ts`) 확장
   - body 파싱에 `hasSpouse`, `spouseData`를 optional로 수용

---

## 제출/리포트 생성 영향 경로 (요청 Deliverable #3)
1. 제출 경로
   - `InputForm.handleSubmit` -> `page.tsx handleAnalyze` -> `POST /api/analyze`
   - 영향: payload 스키마 확장 및 optional 검증 추가
2. 리포트 화면 경로
   - `page.tsx (birthData state)` -> `FullReportView` props
   - 영향: 필요 시 리포트 헤더/소개에서 배우자 표시용 데이터 전달 가능
3. 리포트 저장 경로
   - `FullReportView.handleSaveToCloud` -> `POST /api/report/save`
   - 영향: spouseData 저장 정책 결정 전까지는 optional passthrough 또는 무시 처리 필요
4. DB 저장 경로
   - 현재 `analyze`는 `birth_charts`, `saju_reports` 중심으로 저장
   - 영향: 배우자 영구 저장이 필요하면 마이그레이션(컬럼/JSONB) 설계가 추가되어야 함

---

## Task Flow (구현 순서 + Acceptance Criteria)

### 1) 입력 UI 확장 (`src/components/InputForm.tsx`)
- 작업
  - 배우자 체크박스 및 안내 문구 추가
  - 배우자 입력 섹션(사용자 입력 필드 재사용 또는 공용 서브컴포넌트화) 추가
  - 반응형: 모바일은 아래 배치, 넓은 화면은 옆/2열 배치
- Acceptance Criteria
  - [ ] `배우자가 있을 경우 체크해주세요` 문구가 체크박스 근처에 표시된다.
  - [ ] 체크 OFF일 때 배우자 입력 영역이 숨겨진다.
  - [ ] 체크 ON일 때 배우자 입력 영역이 표시되고 입력 가능하다.

### 2) 폼 검증/제출 payload 확장 (`src/components/InputForm.tsx`)
- 작업
  - 배우자 ON일 때만 배우자 필드 검증(필수/시간 모름 처리 포함)
  - onSubmit payload에 `hasSpouse`, `spouseData` 포함
- Acceptance Criteria
  - [ ] 배우자 OFF이면 기존 payload와 호환되며 분석 요청이 정상 전송된다.
  - [ ] 배우자 ON이면 spouseData가 포함되어 전송된다.
  - [ ] 배우자 ON + 필수값 누락 시 사용자 경고 후 제출이 차단된다.

### 3) 메인 페이지 상태/타입 연결 (`src/app/page.tsx`)
- 작업
  - `BirthData` 인터페이스 및 `setBirthData` 저장 구조에 spouseData 옵션 반영
  - `handleAnalyze`가 확장 payload를 그대로 `/api/analyze`에 전달
  - 리포트 렌더 조건에서 spouseData 존재/미존재 모두 안전 처리
- Acceptance Criteria
  - [ ] 콘솔/타입 에러 없이 기존 report 진입(`step='report'`)이 유지된다.
  - [ ] 배우자 ON/OFF 모두에서 `FullReportView` 렌더가 깨지지 않는다.

### 4) 분석/리포트 API 경로 호환 처리
- 작업
  - `src/app/api/analyze/route.ts`: spouseData optional 파싱, 기본 분석 로직 비회귀 보장
  - `src/components/FullReportView.tsx`, `src/app/api/report/save/route.ts`: 배우자 필드 유입 시 무시 또는 passthrough 정책 명시
- Acceptance Criteria
  - [ ] 배우자 필드 포함 요청에서 `/api/analyze`가 4xx/5xx 없이 응답한다.
  - [ ] 배우자 필드 미포함 요청도 기존과 동일 응답을 반환한다.
  - [ ] 저장 버튼 동작이 기존처럼 성공/실패 피드백을 제공한다.

### 5) 회귀 점검 및 QA 체크리스트
- 작업
  - 핵심 시나리오 수동 검증: (a) 배우자 OFF, (b) 배우자 ON+정상값, (c) 배우자 ON+누락값
  - 탭 이동/리셋/다시분석 버튼 동작 확인
- Acceptance Criteria
  - [ ] 3개 핵심 시나리오가 모두 통과한다.
  - [ ] 기존 단일 사용자 분석 흐름에 UI/동작 회귀가 없다.

---

## Success Criteria
- 체크박스 + 안내문구 + 배우자 입력 UI 노출 조건이 명확히 동작한다.
- 상태 구조가 `hasSpouse + spouseData`로 확장되어 제출/리포트 경로에서 안전하게 처리된다.
- 기존 사용자(배우자 미입력) 흐름은 완전 호환된다.

---

## Analyst Gap Check (Metis 관점 요약)
- 미정 의사결정: 배우자 데이터 영구 저장(DB) 여부
- 미정 의사결정: 배우자 정보를 AI 프롬프트/리포트 본문에 반영할지 여부
- 권장: 이번 범위는 UI+payload+호환 처리까지 우선 완료, 저장/분석 반영은 후속 티켓으로 분리
