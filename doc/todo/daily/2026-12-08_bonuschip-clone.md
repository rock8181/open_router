# 2026-12-08 bonuschip 복제 사이트 구축

## 오늘 한 일

- `find-skills`로 REA(`morluto/rea@reverse-engineer-anything`) 스킬 검색·설치 (`~/.agents/skills/reverse-engineer-anything`).
- REA 방식(실제 브라우저로 원본 사이트 관찰)으로 bonuschip.app 정찰: ego-browser로 원본 페이지 스냅샷/DOM 계측/액션 실행.
- 원본 기능 인벤토리(F-01~F-27)와 액션 시나리오(AS-01~AS-09) 문서화 → `doc/bonuschip/07_feature_inventory.md`.
- `doc/bonuschip/site/`에 정적 복제 사이트 구현 (HTML/CSS/JS 모듈, 4000 포트 로컬 서버).
  - 병렬 서브에이전트: CSS 확장, 코어 JS(calc/storage/ui/main). 패널 JS(hope/liquidity/monthly)는 산출물 누락으로 직접 작성.
- ego-browser 검증: 데스크톱 전체 기능, 모바일 390×844 뷰포트.
- `web-design-guidelines` 스킬로 UI 검사 후 수정 (입력 name/autocomplete, scroll-margin, touch-action, 탭 타깃, overscroll, URL 상태 동기화).

## 배운 점

- 원본 사이트는 Astro + React 아일랜드 구조로, 영업이익·연봉·주가·PSU 등 다수 입력이 서로 연결된 계산기다.
- ego-browser는 TaskSpace 단위로 탭을 유지하므로 같은 목표의 여러 라운드에서 재사용해야 한다.
- `replaceState` 동기화는 저장보다 먼저(입력 즉시) 해야 새로고침 시 URL 파라미터가 최신값을 덮어쓰지 않는다.

## 발생한 문제

- 패널 JS 서브에이전트가 완료를 보고했지만 파일이 없었음 → 직접 작성으로 해결.
- ego 스크립트에서 `page.fill`은 재렌더로 DOM이 교체되면 "element is not connected"로 실패 → 입력 이벤트 dispatch 방식으로 검증.

## 내일 할 일

- [ ] 원본 대비 세부 금액 모델 보정 (월급 공제, 유동성 세후 계수).
- [ ] 직급표 연봉 프리셋, 증권사 목표가 목록 등 미구현 항목 검토.
- [ ] 커밋 및 배포 여부 결정 (사용자 요청 시).

## 검증 결과

- `doc/bonuschip/08_verification_report.md` 참고: 데스크톱·모바일 전 항목 통과, 한계 4건 문서화.
