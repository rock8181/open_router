# 일일 학습 기록 — 2026-12-05 (토요일)

| 항목 | 내용 |
|------|------|
| 날짜 | 2026-12-05 |
| 요일 | 토요일 |
| 작업 주제 | NVIDIA API LLM 수집 웹 서버 재구축 (테스트 기반) |
| 상태 | 완료 |

---

## 1. 오늘 한 일

### A. NVIDIA LLM 수집 웹 서버 전면 재구축 (web_server/)

이전 구현의 문제점을 테스트 기반으로 전부 재설계:

| 문제 | 조치 |
|------|------|
| HTML 엔티티(`&#x2d;` 등)가 파일명/내용에 그대로 남음 | `decodeEntities` 추가 (named/numeric/hex 엔티티 디코딩) |
| `readDoc`/`deleteDoc` 경로 탐색 취약점 | `validateFilename()` — `..`, 절대경로, `/`, `\`, 비-.md 차단 + `DOC_DIR` 내부 확인 |
| 문서 경로 하드코딩(`C:\work\...`) | `NVIDIA_DOCS_DIR` 환경변수로 오버라이드 가능, 기본값은 프로젝트 루트 기준 |
| 마크다운 미렌더링(정규식 간이 파서) | `marked` 사용, 서버 사이드 렌더링 후 `html` 필드로 반환 |
| 중복 수집 | 제목 정규화(엔티티 디코딩 + 소문자화) 기반 dedup — 같은 문서 재수집 시 skip |
| 프론트엔드 삭제 버그(제목으로 파일명 추정) | `reader.dataset.filename`으로 원본 파일명 추적 |
| 테스트 0건 | `node --test` 기반 43개 테스트 작성, 전부 통과 |

### B. 정기 자동 수집 (node-cron)

- `NVIDIA_CRON` 환경변수로 주기 설정 (기본 `0 * * * *` = 매시간 정각, `off`로 비활성화)
- `startScheduler()` — cron 표현식 검증(`cron.validate`), 잘못된 값이면 명시적 에러
- 실제 검증: `NVIDIA_CRON=* * * * *`로 기동 → 1분 주기로 자동 수집 동작 확인
  - 1차 실행: 8건 신규 수집
  - 2차 실행: 0건 신규 / 8건 skip (중복 방지 동작 확인)
- 기본값(매시간)으로 재기동 완료 — `http://localhost:3001`

### C. API 명세

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/health` | 헬스체크 |
| GET | `/api/status` | 수집 상태 (lastRun, lastResult, schedule, isRunning) |
| GET | `/api/docs` | 문서 목록 (최신순, title/summary 파싱 포함) |
| GET | `/api/docs/:filename` | 문서 조회 (marked로 HTML 렌더링) |
| POST | `/api/collect` | 수동 수집 (이미 실행 중이면 409) |
| DELETE | `/api/docs/:filename` | 문서 삭제 |
| GET | `/ndvia` | 보고서 뷰어 페이지 |

### D. 프론트엔드 (public/ndvia.html/.css/.js)

- 다크 테마 SPA, 카드 그리드 + 검색/정렬 + 리더(본문/삭제)
- 상태 배지(대기/수집 중/수집됨/오류), 30초 폴링, ESC로 리더 닫기
- XSS: 서버 렌더링 HTML만 innerHTML 삽입, 나머지는 textContent

## 2. 검증 결과

| 항목 | 결과 |
|------|------|
| `npm test` (node --test) | **43/43 통과** |
| `/api/health`, `/api/status`, `/api/docs` | 200 OK |
| `/api/collect` 수동 수집 | 8건 저장 성공 |
| dedup (재수집 시) | 0건 신규 / 8건 skip |
| 경로 탐색 공격 (`../../../package.json`) | 400 차단 |
| cron 정기 수집 (1분 주기 테스트) | 자동 실행 확인 |
| `/ndvia` 뷰어 페이지 | HTTP 200, 마크다운 → HTML 렌더링 정상 |
| 뷰어에서 문서 열기/삭제/검색/정렬 | API 레벨 검증 완료, 브라우저 UI 확인은 AI Browser 필요 |

## 3. 배운 점 / 메모

- 서브에이전트 병렬 작업은 모듈별 독립 작업에는 효과적이나, API 계약을 명시하지 않으면 병합 시 어긋남 — 이후에는 계약을 먼저 확정할 것
- `node --test`는 Node 24에서 별도 의존성 없이 테스트 가능 (`node --test` 자동 탐색)
- node-cron 3.x의 `cron.validate()`로 표현식 사전 검증 가능

## 4. 내일/다음 할 일

- AI Browser(VS Code 확장)로 `/ndvia` 실제 UI 클릭 검증 (버튼, 검색, 삭제, ESC)
- 수집 대상 소스 확대 검토 (블로그 RSS/JSON 피드)
- `doc/report/ndvia/` 문서를 인덱스로 정리하는 문서화
