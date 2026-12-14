# 2026-12-06 작업 일지 — Supabase DB 문서 뷰어 Vercel 배포 및 검증

## 오늘 한 일

### 1. 프론트엔드 API 경로 Supabase 경로로 전환 (public/app.js)
- `loadDocuments()`: `/data/documents/${root}/index.json` → `/api/documents.js?root=...` (Supabase REST API)
- `openDocument()`: `/data/documents/${root}/docs/${safeFileName(file)}.json` → `/api/view.js?root=...&file=...` (Supabase REST API)
- `copyDocument()` (2개 함수): 동일하게 `/api/view.js`로 변경
- 모든 정적 JSON 파일 의존성 제거, Supabase DB 기반 문서 조회로 단일화

### 2. Vercel 라우팅 및 빌드 설정 수정 (vercel.json)
- `builds`: `api/(.*)` → `@vercel/node` 추가 (서버리스 함수 번들링)
- `routes`: `/api/(.*)` → `/api/$1` 라우트를 정적 파일 캐치올보다 상위에 배치 (서버리스 함수 우선 처리)
- `/(.+\\.(html|css|js|json|md|...))` → `/public/$1` 정적 파일 라우트 유지 (check: true)
- `/api/health.js` 등 `.js` 접미사 URL로 서버리스 함수 접근 가능 확인

### 3. .vercelignore에 api 디렉터리 명시 포함
- `!api/**/*` 추가로 `@vercel/node` 빌드 대상 누락 방지

### 4. 커밋 및 푸시 (63cfe68)
- `git add vercel.json public/app.js .vercelignore`
- `git commit -m "feat: Supabase DB 문서 뷰어 Vercel 배포를 위한 API 경로 수정..."`
- `git push origin master` 성공

### 5. Vercel 배포 시도 (차단됨)
- `vercel deploy --prod` → 무료 플랜 일일 API 배포 한도(100회) 초과로 배포 불가
- `vercel deploy` (preview) → 동일한 한도로 차단
- Git 푸시로 Vercel Git 연동 배포 시도 → 워크플로우 미설정으로 자동 배포되지 않음

## 배운 점
- Vercel `@vercel/node` 서버리스 함수는 `.js` 접미사 URL(`/api/health.js`)로 직접 접근 가능
- `vercel.json` `builds`와 `routes`가 함께 있을 때, `routes`의 `check: true`가 서버리스 함수 경로를 가로막을 수 있음 → `/api/(.*)` 라우트를 정적 파일 라우트보다 상위에 배치 필요
- `api/(.*)` 빌드 패턴이 `api/**`보다 안정적 (원본 작동 구성과 일치)

## 발생한 문제
1. **Vercel 일일 배포 한도 초과**: `api-deployments-free-per-day` (100회/일) 도달 → 배포 및 검증 불가
2. **GitHub Actions 워크플로우 부재**: `.github/workflows/` 없음 → git push로 자동 배포 트리거 불가

## 내일 할 일
1. Vercel 배포 한도 재설정 후 `vercel deploy --prod` 실행
2. AI Browser 확장으로 라이브 사이트 검증 (https://openrouter-ten-sooty.vercel.app/)
   - `/api/health.js`, `/api/documents.js?root=study`, `/api/view.js?root=study&file=...` 엔드포인트 200 OK
   - 14개 기능 체크리스트 전체 통과 (문서 목록, 상태 뱃지, 진도율, 3단 뷰어, 완료 토글, 다크 모드, 태그 필터, 정렬, 메모, 체크리스트, ToC, 코드 복사)
3. 검증 결과 `doc/todo/daily/`에 기록 후 커밋·푸시
