# DCInside 클론 자기검증 보고서 (compare.js)

원본 스냅샷과 클론을 비교해 0~100점 유사도를 계산하는 무의존성(Node.js 표준 라이브러리만 사용) 검증 도구입니다.

## 실행 방법

```powershell
# 기본 경로 (original/snapshot.html, site/index.html, spec/design-tokens.json)
node practice/craft-anything-dcinside/verify/compare.js

# JSON 출력 (기계 판독용)
node practice/craft-anything-dcinside/verify/compare.js --json

# 경로 지정
node practice/craft-anything-dcinside/verify/compare.js `
  --original practice/craft-anything-dcinside/original/snapshot.html `
  --clone    practice/craft-anything-dcinside/site/index.html
```

종료 코드: `0` = 85점 이상, `1` = 85점 미만, `2` = 원본/클론 파일 없음 또는 인자 오류.

## 채점 공식

```
총점(100) = 구간 커버리지(30) + 구조 일치(30) + 디자인 토큰(40)
```

| 구간 | 배점 | 계산 |
| --- | --- | --- |
| 1. 구간 커버리지 | 30 | 스펙에서 CLONE으로 분류한 11개 구간(헤더, GNB, 최근방문 바, 갤러리 타이틀, 개념/이슈 박스, 툴바, 게시판 리스트, 하단 버튼/페이징/검색, 로그인 박스, 우측 콘텐츠 박스, 푸터)을 클론 HTML의 핵심 셀렉터/클래스/ID로 탐지. `적중 수 / 11 × 30` |
| 2. 구조 일치 | 30 | 6개 지표(게시글 행 수, 리스트 컬럼 수, 카테고리 탭 수, 페이징 항목 수, GNB 항목 수, 우측 사이드바 박스 수)를 원본/클론에서 세고, 지표별 `min(클론,원본) / max(클론,원본)`의 평균 × 30 |
| 3. 디자인 토큰 | 40 | `spec/design-tokens.json`의 `colors`·`typography` 값을 클론 HTML + 클론 폴더의 CSS 파일에서 탐색. `일치 수 / 검사 대상 수 × 40` |

토큰 비교 정규화:
- 색상: 소문자 비교, `#fff` → `#ffffff`처럼 3자리 헥스를 6자리로 확장.
- 크기: 값에 포함된 `12px` 같은 px 단위를 개별 검사.
- 폰트: 따옴표·공백·`+`를 제거하고 첫 번째 폰트 패밀리를 비교(버전/괄호 설명은 제거).
- 설명문·복합값처럼 리터럴이 아닌 값은 `SKIP`으로 집계에서 제외.

## 합격 기준

**85점 이상**이면 PASS(exit 0). 클론이 아직 없으면 점수를 내지 않고 안내 메시지와 함께 exit 2로 종료합니다.

## 현재 결과 (2026-12-09)

| 실행 | 점수 | 결과 |
| --- | --- | --- |
| 자기검증: 원본 vs 원본 | **100 / 100** | PASS (exit 0) — 스코어러 자체 검증 |
| 실제 클론 (site/index.html) | — | **클론 대기 중** — 파일 없음, exit 2 |
| 부분 클론 스모크 테스트 (헤더·GNB·표 1행만) | **9.6 / 100** | FAIL (exit 1) — 변별력 확인 |

자기검증 상세: 구간 30/30, 구조 30/30(행 53, 컬럼 6, 탭 3, 페이징 17, GNB 14, 사이드바 3), 토큰 40/40(88/88 일치).

클론이 완성되면 위 기본 명령을 다시 실행해 점수를 갱신합니다.
