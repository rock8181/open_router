# 2026-12-09 - Craft Anything 4단계 실습 (DCInside 갤러리 클론)

## 한 일
- PICKIT 유튜브 쇼츠(Craft Anything 4단계) 자막을 받아 방법론 정리 → `study/craft-anything/index.md`
- 대상 사이트 캡처: `https://gall.dcinside.com/board/lists/?id=internet_site` → `practice/craft-anything-dcinside/original/snapshot.html`
- 병렬 팀워크로 진행:
  - 1라운드(병렬 2에이전트): 원본 분석 → `spec/design-tokens.json` + `spec/spec.md` / 학습 문서 작성
  - 2라운드(병렬 2에이전트): 클론 제작(`site/`) / 비교·채점 스크립트(`verify/compare.js`)
  - 3라운드: 채점 90.8점 → 차이 7건(행 수, GNB, 토큰 5건) 수정 → 100점
- 로컬 정적 서버(:8099)로 클론 서빙 확인 (index/css/js 200, 없는 경로 404)

## 배운 점
- Craft Anything의 핵심은 3단계 자기검증 루프다. 생성→비교→점수→수정을 반복해야 품질이 수렴한다.
- 스크린샷 도구가 없으면 DOM 구조 + 디자인 토큰 비교로 대체 가능하다.
- 원본 CSS를 직접 받아 토큰을 뽑으면 추측이 줄어든다. 런타임 주입 다크모드 CSS는 캡처에 없어 근사했다.

## 문제
- `/api/...` 없이 HTML 245KB 한 장이라 처음엔 구조가 커 보였지만, EXCLUDE 목록(광고·스크립트·팝업·로그인 레이어)을 먼저 정해서 범위를 줄였다.
- Windows PowerShell에서 `&&` 체이닝 불가 → `;` 사용.

## 2차 작업 (오후) - Supabase 콘텐츠 교체 + ego-lite 실제 검증
- 원본 사이트 글을 이 저장소의 실제 데이터로 교체: Supabase `documents` 200건(doc 174, study 22, open_router 4) 스냅샷 → `data/documents.json`
- 병렬 2에이전트: 데이터 파이프라인(`scripts/fetch-documents.js`) / 행 생성기(`scripts/build-rows.js` + 마커 삽입)
- `build-rows.js`로 메인 목록 50행 + 개념글 리스트·이미지 캡션 + 공지·설문 행 + 우측 박스 3개를 전부 자체 데이터로 재생성 (멱등)
- ego-lite(v2.2.1) 실제 브라우저 2라운드 검증:
  - 1차: 렌더·토글·페이징·탭 통과, 그러나 우측 사이드바·공지에 원본 글 잔재 발견
  - 수정 라운드: 생성기 확장 → 잔재 문자열 10종 제거
  - 2차: 잔재 0건, 공지 [200]·26/12/09, 다크 모드 스크린샷 확인
- compare.js는 두 라운드 모두 100/100 유지

## 배운 점 (2차)
- 정적 점수 100점이어도 내용 잔재는 남을 수 있다. 실제 브라우저로 열어 보는 검증이 별도로 필요하다.
- ego-lite는 PowerShell에서 heredoc이 안 되므로 `.mjs` 파일을 만들어 `-e "await import('file:///...')"`로 실행한다.

## 다음 할 일
- AI Browser MCP가 있는 세션에서 픽셀 수준 스냅샷 비교 추가
- 다크모드 실제 팔레트 캡처(브라우저에서 런타임 CSS 확보) 후 토큰 보강
- 다른 갤러리(예: 이미지 중심 갤러리)로 같은 파이프라인 재사용해 보기
