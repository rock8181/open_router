---
name: vercel-deploy-verify
description: "This project's verified Vercel production deploy and post-deploy verification workflow, with a mistake-prevention checklist. Use when deploying the OpenRouter document viewer / practice site to Vercel, when checking a live deployment (openrouter-ten-sooty.vercel.app), when adding a new static folder or API route to vercel.json, or when a live page or API returns 404/308/401 after deploy."
metadata:
  origin: project
---

# Vercel 배포·검증 (이 프로젝트 전용)

로컬 3000포트 검증 → `vercel.json` 확인 → 프로덕션 배포 → 라이브 URL 검증까지, 이 저장소에서 실제로 검증된 절차만 담는다. 배포 전에 이 체크리스트를 순서대로 확인하면 대부분의 실수를 막을 수 있다.

## 0. 고정 정보

| 항목 | 값 |
|------|-----|
| 로컬 서버 | `node web_server/src/server.js` → http://localhost:3000 |
| 프로덕션 URL | https://openrouter-ten-sooty.vercel.app |
| Vercel 프로젝트 | `openrouter` (`rock8181-7841` 계정, `.vercel/project.json`에 링크) |
| 문서 뷰어 | `/index.html?root=<study|doc|open_router>` |
| API 함수 | `/api/<name>` → `api/<name>.js` (서버리스) |

## 1. 배포 전 체크리스트

- [ ] **로컬 서버 기동 확인** — 3000포트가 이미 떠 있으면 재사용: `(Invoke-WebRequest -UseBasicParsing http://localhost:3000/api/health).Content`
  - `EADDRINUSE`면 이미 실행 중인 서버 사용 (express.static은 디스크 파일을 즉시 반영)
  - 죽어 있으면 `node web_server/src/server.js`를 백그라운드로 재기동
- [ ] **로컬 페이지 확인** — 바뀐 정적 페이지가 HTTP 200인지
- [ ] **로컬 API 확인** — `/api/health`, `/api/documents?root=doc`, `/api/view?root=doc&file=...`
- [ ] **JS 문법** — 인라인 스크립트는 UTF-8로 추출 후 `node --check`
  ```powershell
  $html = Get-Content -Raw -Encoding UTF8 practice\foo\index.html
  $js = [regex]::Match($html, '(?s)<script>(.*?)</script>').Groups[1].Value
  [System.IO.File]::WriteAllText("$env:TEMP\kilo\check.js", $js, [System.Text.UTF8Encoding]::new($false))
  node --check "$env:TEMP\kilo\check.js"
  ```
- [ ] **vercel.json 문법** — `node -e "JSON.parse(require('fs').readFileSync('vercel.json','utf8'))"`
- [ ] **로그인·링크** — `vercel whoami` / `Test-Path .vercel\project.json`
- [ ] **git status 확인** — 배포는 커밋이 아니라 **로컬 작업 트리**를 업로드한다. 미커밋 변경도 함께 배포됨

## 2. vercel.json 규칙 (이 프로젝트에서 검증됨)

```jsonc
"builds": [
  { "src": "public/**",   "use": "@vercel/static" },
  { "src": "practice/**", "use": "@vercel/static" },   // 새 정적 폴더는 build 추가 필수
  { "src": "doc/report/**", "use": "@vercel/static" },
  { "src": "api/*.js",    "use": "@vercel/node" }
],
"routes": [
  { "src": "/practice",   "dest": "/practice/index.html" },  // 디렉터리 인덱스 명시
  { "src": "/practice/",  "dest": "/practice/index.html" },
  { "src": "/practice/(.+)", "dest": "/practice/$1" },        // (.+) 사용: (.*)는 빈 캡처로 루프 위험
  { "src": "/api/(health|documents|view|search|tags|recent|favorites)", "dest": "/api/$1.js" },
  { "src": "/api/(.*)", "dest": "/api/$1" }
]
```

- **routes는 위에서부터 먼저 매칭**된다. 구체 경로를 catch-all(`/public/$1`)보다 먼저 둔다.
- `"check": true`는 목적지 파일이 실제로 존재할 때만 그 라우트를 적용한다.
- 서버리스 함수는 `/api/health` → `api/health.js` 매핑이 필요하다. 매핑이 없으면 404.
- `trailingSlash: false`라서 `/practice/`는 308로 `/practice`에 정규화될 수 있다. 두 형태 모두 라우트에 넣는다.

## 3. 배포

```powershell
vercel deploy --prod --yes
```

- 성공 출력: `Production https://<deployment>.vercel.app` + `Aliased https://openrouter-ten-sooty.vercel.app`
- 실제 서비스 주소는 **Aliased** 도메인이다. deployment URL은 배포마다 바뀐다.
- 긴 작업이면 백그라운드 프로세스로 돌리고 그 사이 다른 작업을 병렬로 처리해도 된다.

## 4. 배포 후 검증 (필수, 생략 금지)

```powershell
$base = 'https://openrouter-ten-sooty.vercel.app'

# 1) 루트 리다이렉트: / → /hero.html
(Invoke-WebRequest -UseBasicParsing "$base/" -MaximumRedirection 5).BaseResponse.ResponseUri

# 2) 정적 페이지
foreach ($p in @('practice/index.html', 'practice/trend-survivor/index.html', 'hero.html')) {
  $r = Invoke-WebRequest -UseBasicParsing "$base/$p" -TimeoutSec 20
  "$p : $($r.StatusCode) ($($r.RawContentLength) bytes)"
}

# 3) API + Supabase 데이터
(Invoke-RestMethod "$base/api/health").status
(Invoke-RestMethod "$base/api/documents?root=doc").total
(Invoke-RestMethod "$base/api/view?root=doc&file=todo/youtube/youtube_study_08_ai_games.md").path
```

- 파일 크기를 로컬과 비교하면 오래된 배포를 잡아낼 수 있다.
- Supabase에 저장한 학습 문서는 라이브 `/api/documents?root=doc` 목록에 포함되어야 한다.
- 브라우저 도구(AI Browser MCP)가 있으면 VS Code 내장 브라우저로도 실제 화면을 확인한다. 없으면 위 HTTP 검증으로 대체하고 그 사실을 보고한다.

## 5. 자주 하는 실수 → 예방법

| 실수 | 증상 | 예방 |
|------|------|------|
| 새 정적 폴더를 `builds`에 추가 안 함 | 라이브에서 404 | `practice/**` 같은 build 항목 확인 |
| API `.js` 라우트 누락 | `/api/health` 404 | `(health|documents|view|...)` → `/api/$1.js` 매핑 |
| `/practice/`를 Invoke-WebRequest로 검사 | PS 5.1에서 308 오류 | `/practice/index.html` 직접 확인 |
| PowerShell 5.1로 UTF-8 파일 읽기 | 한글 깨짐, JS 문법 오류로 오판 | 항상 `Get-Content -Raw -Encoding UTF8` |
| `documents` 테이블 upsert | `no unique or exclusion constraint matching the ON CONFLICT specification` | (root, path) 유니크 제약이 없으므로 **select 후 update/insert** |
| env 이름 불일치 | Supabase 미설정으로 폴백 | `SUPABASE_URL`/`SUPERBASE_URL`, `SUPABASE_API_SECRET_KEY`/`SUPERBASE_API_SECRET_KEY` 둘 다 지원 |
| 배포 보호(Vercel Authentication) | 외부 fetch 401 | `vercel curl <url>` 사용 |
| 미커밋 변경까지 배포 | 의도치 않은 파일 반영 | 배포 전 `git status --short` 확인 |
| 시크릿 노출 | 로그/문서에 키 | `.env` 값은 절대 출력·커밋하지 않는다 |

## 6. 롤백

```powershell
vercel ls                    # 최근 배포 목록
vercel promote <deployment-url>
```

또는 Vercel 대시보드 → Deployments → 이전 배포 → Promote to Production.
