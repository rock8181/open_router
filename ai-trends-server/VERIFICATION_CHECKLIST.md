# ai-trends-server 검증 체크리스트 (DoD)

AGENTS.md의 14개 체크리스트는 기존 문서 뷰어 전용이므로, 이 프로젝트는 아래 항목을 스프린트 완료 조건으로 사용한다.

| # | 검증 항목 | 방법 | 기대 결과 |
|---|---|---|---|
| 1 | 서버 기동 | `npm start` | `http://127.0.0.1:5001` listen, cron 로그 출력 |
| 2 | 헬스체크 | `GET /api/health` | `{status:"ok", timestamp, uptime}` |
| 3 | 단위/통합 테스트 | `npm test` | 전체 통과 |
| 4 | E2E 스크립트 | `npm run e2e` | 10/10 통과 |
| 5 | 실제 수집 | `POST /api/collect` | 소스별 saved/fetched 반환, 저장소 증가 |
| 6 | 중복 제거 | 같은 수집 2회 | 2회차 saved 0 |
| 7 | 목록/필터/검색 | `/api/items?source=&tag=&q=&limit=&offset=` | 필터 조합별 total 정확 |
| 8 | 상세/에러 계약 | `/api/items/:id` | 존재 200, 미존재 404, limit=0 → 400 |
| 9 | 대시보드 렌더 | ego-browser로 `/` | 카드 목록 + 메타 표시, 콘솔 오류 없음 |
| 10 | 검색·태그·소스 필터 | ego-browser | 결과 수/메타 텍스트 즉시 반영 |
| 11 | 다크 모드 | ego-browser | `data-theme` 전환 + 유지(localStorage) |
| 12 | 읽음/북마크 | ego-browser | 카드 클래스 + `ai-trends-view` localStorage 저장 |
| 13 | AI 요약 | ego-browser + API | LLM 설정 시 요약, 미설정 시 503 안내 토스트 |
| 14 | 상태 페이지 | ego-browser `/status.html` | 소스/저장소 통계 표시 |
| 15 | 모바일 (390px) | ego-browser CDP 모바일 에뮬레이션 | `scrollWidth == clientWidth` (가로 오버플로 없음) |
| 16 | PWA | ego-browser | `navigator.serviceWorker.getRegistration()` 존재 |
| 17 | 보안 | 수동/테스트 | CSP·nosniff 헤더, 키가 응답·클라이언트에 없음 |
| 18 | 레이트 리밋 | 테스트 | 한도 초과 시 429 + Retry-After |

## 2026-12-09 실행 결과

- 1~8, 17~18: `npm test` 27/27, `npm run e2e` 10/10 통과
- 5~6: 실수집 2,559건 저장, 2회차 신규 0건
- 9~16: ego-browser 실검증 완료 (데스크톱·모바일 390px 오버플로 없음, SW 등록됨)
- 13: `LLM_MODEL` 미설정 상태이므로 503 안내 경로만 검증됨 (모델 설정 시 성공 경로는 단위 테스트로 mock 검증)
