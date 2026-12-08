# HANDOFF.md

## Goal
bonuschip.app 기반 삼성전자·SK하이닉스 5년 총보상 계산기 정적 복제본 구축 및 데스크톱·모바일 검증 완료

## Status
- [x] REA 스킬(`morluto/rea@reverse-engineer-anything`) 설치 및 분석 문서 6개 검토
- [x] 원본 사이트 ego-browser 정찰(F-01~F-27 인벤토리, AS-01~AS-09 액션 시나리오)
- [x] 로컬 복제본 구축: index.html + CSS 4종 + JS 모듈 8종(calc/storage/ui/main/hope/liquidity/monthly) + server.js
- [x] 데스크톱 검증 (ego-browser round-03): 기능 27/27 통과, 영속성(pagehide flush) 포함
- [x] 모바일 검증 (round-04, 390×844 DPR2): 가로 오버플로 없음, 테이블 내 스크롤, 터치 상호작용 정상
- [x] web-design-guidelines 검사 후 수정: 입력 name/autocomplete, scroll-margin, touch-action, 탭 타깃, overscroll, URL 상태 동기화
- [ ] 원본 대비 금액 모델 정밀 보정 (월급 공제 계수, 유동성 세후)
- [ ] 미구현 항목 검토: 직급표 연봉 프리셋, 증권사 목표가, 이미지 공유, 블로그/가이드 상세

## Current state
- 로컬 서버 실행 중: `node doc/bonuschip/site/server.js` → http://localhost:4000/
- `doc/bonuschip/site/`에 정적 파일 27개 (HTML/CSS/JS/server)
- `doc/bonuschip/07_feature_inventory.md` 기능 인벤토리 문서화
- `doc/bonuschip/08_verification_report.md` 검증 결과 문서화
- `doc/todo/daily/2026-12-08_bonuschip-clone.md` 일일 기록
- 플래너: `doc/todo/`에 일일·주간·월간 기록 규칙 준수

## Blockers and open questions
- 원본 산식 비공개 → 근사 모델 사용 한계: 월급 공제(−172/−431/−615/−610/−595→−570), 유동성 세후 계수(0.54→실제 관측값 차이)
- 미구현: 직급표 연봉 프리셋(펼침 트리거→프리셋 칩), 증권사 목표가 목록, PSU 이미지, 블로그/가이드 상세 페이지
- URL 상태 동기화: `history.replaceState` 즉시 실행 전 commit된 `saveInputs`와 경합 발생 시 새로고침 전 URL 파라미터가 이전 입력을 덮어쓸 가능성 있음 (flushSave 로직 적용 완료)

## Next steps
1. 원본 대비 금액 모델 보정: 월급 공제(−570·−595 등 → 실제 관측값)와 유동성 세후 계수 재조정
2. 미구현 항목 중 우선순위 2~3개 선택해 구현하거나 링크 대체
3. `git add` + `git commit -m "kilo: bonuschip clone v0.1"` + `git push origin master`
4. 필요 시 Vercel 배포(`vercel deploy --prod`)

## Key files
- `doc/bonuschip/site/index.html` — HTML 계약(정확한 ID/class 이름), PSU_row, legend-dot 등 신규 요소 포함
- `doc/bonuschip/site/css/theme.css` — 다크 기본/라이트 오버라이드 토큰
- `doc/bonuschip/site/css/base.css` — focus-visible, reduced-motion, touch-action, 스크롤 마진
- `doc/bonuschip/site/css/layout.css` — division picker, toggle rows, five-year head, table scrolling
- `doc/bonuschip/site/css/components.css` — all new classes (division/toggle/buttons/share/yearly-op/breakdown/hope/stock/liquidity/monthly/reading)
- `doc/bonuschip/site/js/calc.js` — TAX_RATE 0.46, SALARY_GROWTH 1.04, COMPANIES, DIVISION_MODIFIER, DEFAULT_OPS, computeAnnual/computePlan
- `doc/bonuschip/site/js/storage.js` — versioned (v1) localStorage persistence, 30일 최대 연령
- `doc/bonuschip/site/js/ui.js` — formatManwon/formatEok, setCompanyAccent, updateHero/YearlyTable/FiveYearSummary
- `doc/bonuschip/site/js/main.js` — state 관리, URL-then-storage restore, op input delegated event, 300ms debounced save, pagehide flush, panel render, window.__bonuschipPlan
- `doc/bonuschip/site/js/hope.js` — targetPrice/slider 동기화, mode(receive/owned), psuCheck, judgePrice, stock-table render
- `doc/bonuschip/site/js/liquidity.js` — payout 2027~2033, mode gross/net, SVG stacked bars, legend, table, details
- `doc/bonuschip/site/js/monthly.js` — selectedYear 27~31, monthlyGross/pension/health/care/employment/incomeTax/deduction/net, headline, details
- `doc/bonuschip/site/server.js` — Node http 정적 서버, 4000 포트
- `doc/bonuschip/07_feature_inventory.md` — F-01~F-27 + AS-01~AS-09
- `doc/bonuschip/08_verification_report.md` — 검증 결과 요약
- `doc/todo/daily/2026-12-08_bonuschip-clone.md` — 일일 기록

## Verification
- 데스크톱: `ego-browser nodejs verify/round-03.mjs` → 27/27 기능 통과, 콘솔 오류 없음, 영속성(pagehide flush) 즉시 복원
- 모바일: `ego-browser nodejs verify/round-04.mjs` → 390×844 DPR2, 가로 오버플로 없음, 테이블 내 스크롤, 터치 상호작용 정상
- guidelines: `web-design-guidelines` 스킬 후 7항목 수정 완료
- 원본 대조: 2026 총보상 일치, 하이닉스/DS공통 차이 근사치 일치, 입력값 영속성 즉시 복원 확인
