# 테스트 케이스: 배포 환경 간 UI/동작 비교 검토

검토 대상:
- https://openrouter-ten-sooty.vercel.app/index.html?root=open_router (Vercel 프로덕션)
- http://localhost:3000/index.html (로컬 개발 서버)

검토 항목:

## 1. API 엔드포인트

| # | 엔드포인트 | 예상 결과 | 로컬 결과 | Vercel 결과 | 상태 |
|---|-----------|----------|----------|------------|------|
| 1 | `/api/health` | `{"status":"ok"}` | 통과 | 통과 | 통과 |
| 2 | `/api/documents?root=study&dir=` | 문서 목록 (study 루트) | 9개 (README.md 포함) | 8개 | ⚠️ 차이 |
| 3 | `/api/documents?root=open_router&dir=` | 문서 목록 (open_router 루트) | - | 4개 | - |
| 4 | `/api/tags` | 태그 목록 + count | 23개 | 20개 | ⚠️ 차이 |
| 5 | `/api/tags/AI` | AI 태그 문서 4개 | 4개 | 4개 | 통과 |
| 6 | `/api/view?root=study&file=ai-claude/claude-code-setup.md` | content+html+accessCount | 정상 | 정상 | 통과 |

## 2. HTML 페이지

| # | 페이지 | 예상 내용 | 로컬 결과 | Vercel 결과 | 상태 |
|---|--------|----------|----------|------------|------|
| 7 | `/index.html?root=study` | 학습 워크스페이스 3단 뷰어 | 신버전("학습 워크스페이스") | 구버전("학습 문서 뷰어") | ⚠️ 버전 불일치 |
| 8 | `/index.html?root=open_router` | 문서 뷰어 (open_router 루트) | - | 구버전("학습 문서 뷰어") | - |

## 3. 알려진 문제

- Vercel `index.html`이 최신 버전("학습 워크스페이스")이 아닌 구버전("학습 문서 뷰어")을 서비스함 (캐시 또는 배포 경로 문제)
- `/api/documents?root=study` 로컬 9개 vs Vercel 8개 (README.md 누락)
- `/api/tags` 로컬 23개 vs Vercel 20개 (태그 수 차이)

## 4. 검토 체크리스트 (병렬 팀워크 검토 항목)

- [x] 로컬 서버 기동 후 `http://localhost:3000/index.html` HTML 비교 완료
- [x] Vercel `index.html?root=study` vs `?root=open_router` 비교 완료
- [x] API 엔드포인트 전체 재검증 완료
- [ ] Vercel `index.html` 최신 버전 배포 확인 (재배포 또는 캐시 무효화)
- [ ] `/api/documents?root=study` 문서 수 차이 (README.md) 해결
- [ ] `/api/tags` 태그 수 차이 해결
