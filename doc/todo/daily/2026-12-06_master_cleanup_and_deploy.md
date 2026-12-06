# 2026-12-06 작업 일지

## 오늘 한 일

### 1. 마스터 브랜치 정리 및 커밋 (12개 논리적 커밋)
- **ESLint 오류 48건 전체 해결**: doc-manager.js 중복 선언 제거, nvidia-fetcher.test.js 사용 변수 접두사 `_` 추가, ui-contract.test.js 완료 체크리스트 테스트 추가 → 테스트 74/74 통과
- **Vercel 배포용 ndvia 파일 동기화**: public/ndvia.* web_server/public과 동기화, .vercelignore 신규 작성, .gitignore 빌드 아티팩트 무시 규칙 보강
- **프로젝트 스킬 13종 설치**: configure-ecc, design-md, grill-me, karpathy-guidelines, setup-matt-pocock-skills, frontend-design, modern-web-guidance, ui-ux-pro-max, web-security-architect, vercel-deploy, free-web-deploy, find-skills, ultra11y
- **유튜브 실습 데모 4종 및 학습 문서 4종 추가**: orca-bot, gortex, antigravity, github-top10 실습 페이지, study/에 분석 문서 저장, 메인 메뉴 연동, ECC 배지 표시
- **Supabase 동기화 모듈 및 GitHub Actions 워크플로우 추가**: llm-client, serpapi-fetcher, serpapi-news-fetcher 모듈, sync-study-to-supabase.js 스크립트, documents 업서트 SQL, 워크플로우 (Secrets 검증 포함)
- **Supabase 동기화 가이드 및 업서트 SQL 문서 추가**: doc/ 07~08번
- **Supabase 로그인/데이터저장, RLS, Vercel 배포, 정렬 가이드 학습 문서 추가**: study/ 09~12번, serpapi-news-integration
- **인증/메모 UI 모듈 추가**: auth.js, config.js, login.html, login.js, notes.js (public/ 및 web_server/public/ 양쪽 동기화)
- **수집 리포트 다량 추가**: doc/report/google-news/, doc/report/ndvia/ (SerpAPI/NDvia 크롤링 결과), practice/shots/ 스크린샷, doc/review/
- **스크래치/중복 파일 정리**: local-app.js, local-style.css, vercel-app.js, vercel-style2.css, vs_buildtools.exe(4.4MB), web_server/document-routes.js, web_server/supabase-docs.js, web_server/sync-docs.js 삭제, .gitignore에 무시 규칙 추가
- **vercel.json 최적화**: doc/report 빌드 제외로 100MB 업로드 제한 회피, public/ 및 API만 배포

### 2. 브랜치 동기화 및 배포
- `git push origin master` → origin/master 동기화 (3a9cc09 → c615cc2)
- `git push origin master:main` → main 브랜치 fast-forward 동기화 (37dee08 → c615cc2)
- `vercel deploy --prod --archive=tgz` → 프로덕션 배포 성공 (https://openrouter-ten-sooty.vercel.app/)

### 3. 검증
- 로컬 테스트 74/74 통과
- ESLint 오류 0건
- 정적 파일(hero.html) 200 OK 확인
- API 헬스체크 엔드포인트 이슈 있음 (추가 조사 필요)

## 배운 점
- Vercel 100MB 업로드 제한 회피: `--archive=tgz` 옵션 사용 또는 큰 디렉토리(.git, doc/report) 빌드 제외
- .vercelignore가 @vercel/node 빌드에 완전히 적용되지 않을 수 있음 → vercel.json builds에서 불필요한 디렉토리 제외 필요
- 워크트리 10개(feature/ui-homepage-v1 등) 생성되어 있으나 산출물 없음 → ECC + 디자인 스킬로 병렬 재실행 필요

## 발생한 문제
1. **Vercel API 라우트 404**: `/api/health` 등 서버리스 함수 엔드포인트 미작동 (정적 파일은 정상)
   - 원인 추정: vercel.json builds 설정에서 server.js 번들링 문제, 또는 includeFiles로 study/** 포함 시 용량 초과
   - 대응: 추후 vercel.json 단순화 또는 서버리스 함수 별도 디버깅 필요
2. **GitHub Secrets 미등록**: SUPABASE_URL, SUPABASE_API_SECRET_KEY → 워크플로우 수동 실행 불가
3. **Android CLI 빌드 환경 미완성**: linker 'link.exe' not found, VS Build Tools 설치 타임아웃

## 내일 할 일
1. Vercel API 라우트 디버깅 및 수정 (서버리스 함수 번들링 확인)
2. GitHub Secrets 등록 후 Supabase 동기화 워크플로우 수동 실행 검증
3. 워크트리 10개 브랜치 master HEAD로 리셋 (`git -C wt reset --hard master && git -C wt clean -fd`)
4. 10개 워크트리 에이전트 ECC + 디자인 스킬 상세 브리프로 병렬 실행
   - ui-homepage: web_server/public/index.html
   - ui-app: web_server/public/app.js
   - ui-hero: web_server/public/hero.html + hero.css + hero.js
   - backend: web_server/src/document-routes.js + supabase-docs.js
   - security: web_server/src/server.js
   - css: web_server/public/style.css
   - xss: web_server/public/ndvia.js + login.js + auth.js
   - a11y: web_server/public/login.html + notes.js + config.js
   - mobile: web_server/public/ndvia.html + ndvia.css
   - qa: 테스트만 (web_server/test/ui-contract.test.js + design-contract.test.js 신규)
5. 산출물 수집·병합·검증·커밋·배포