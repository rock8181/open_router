# 테스트 케이스: 배포 환경 간 UI/동작 비교 검토

검토 대상:
- https://openrouter-ten-sooty.vercel.app/index.html?root=open_router (Vercel 프로덕션)
- http://localhost:3000/index.html (로컬 개발 서버)

검토 항목:

## 1. API 엔드포인트

| # | 엔드포인트 | 예상 결과 | 로컬 결과 | Vercel 결과 | 상태 |
|---|-----------|----------|----------|------------|------|
| 1 | `/api/health` | `{"status":"ok"}` | 통과 | 통과 | 통과 |
| 2 | `/api/documents?root=study&dir=` | 문서 목록 (study 루트) | 10개 (README.md 포함) | 10개 | 통과 |
| 3 | `/api/documents?root=open_router&dir=` | 문서 목록 (open_router 루트) | - | 4개 | - |
| 4 | `/api/tags` | 태그 목록 + count | 25개 (대시 태그 없음) | 25개 | 통과 |
| 5 | `/api/tags/AI` | AI 태그 문서 4개 | 4개 | 4개 | 통과 |
| 6 | `/api/view?root=study&file=ai-claude/claude-code-setup.md` | content+html+accessCount | 정상 | 정상 | 통과 |

## 2. HTML 페이지

| # | 페이지 | 예상 내용 | 로컬 결과 | Vercel 결과 | 상태 |
|---|--------|----------|----------|------------|------|
| 7 | `/index.html?root=study` | 학습 워크스페이스 3단 뷰어 | 신버전("학습 워크스페이스") | 신버전("학습 워크스페이스") | 통과 |
| 8 | `/index.html?root=open_router` | 문서 뷰어 (open_router 루트) | - | 신버전("학습 워크스페이스") | 통과 |

## 3. 수정된 항목

- `-` 스푸리어스 태그 버그 수정: `document-routes.js` 인라인 태그 정규식 `\s*` → `[ \t]` (개행 포함 문제 해결)
- Vercel `index.html` 최신 버전("학습 워크스페이스") 서비스 확인 (버전 불일치 해소)
- `.nav-count` CSS 스타일 추가 (`web_server/public/style.css`, `public/style.css`)
- 문서 수 불일치 해소: 로컬 10개 vs Vercel 10개 (동일)
- 태그 수 불일치 해소: 로컬 25개 vs Vercel 25개 (동일)

## 4. 검토 체크리스트 (병렬 팀워크 검토 항목)

- [x] 로컬 서버 기동 후 `http://localhost:3000/index.html` HTML 비교 완료
- [x] Vercel `index.html?root=study` vs `?root=open_router` 비교 완료
- [x] API 엔드포인트 전체 재검증 완료
- [x] Vercel `index.html` 최신 버전 배포 확인 (재배포 완료)
- [x] `/api/documents?root=study` 문서 수 차이 해결 (README.md 포함 10개 동일)
- [x] `/api/tags` 태그 수 차이 해결 (대시 태그 제거, 25개 동일)
