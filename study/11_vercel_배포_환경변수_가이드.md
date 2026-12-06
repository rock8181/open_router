# 11. Vercel 배포 + 환경변수 가이드

학습일: 2026-12-05
방법: 문서 분석 + 직접 배포
상태: 완료
링크: [바로가기](./11_vercel_배포_환경변수_가이드.md)

---

## 1. 개요

본 프로젝트는 Express 기반 웹 서버(`web_server/`)와 정적 프론트엔드(`public/`)로 구성되어 있으며, Vercel에 프로덕션 배포되었습니다. Supabase 환경변수를 Vercel에 등록하여 배포된 사이트에서도 동일하게 동작하도록 설정했습니다.

**배포 URL**: https://openrouter-ten-sooty.vercel.app/

---

## 2. 프로젝트 구조 (배포 대상)

```
openrouter/
├─ web_server/
│  ├─ src/server.js          # Express API (@vercel/node 서버리스 함수)
│  ├─ src/document-routes.js # 문서 API (Supabase 연동)
│  ├─ src/supabase-docs.js   # Supabase 문서 CRUD 헬퍼
│  └─ public/                # 정적 프론트 (HTML/CSS/JS)
├─ public/                   # 정적 프론트 (Vercel static 배포용, 위와 동기화)
├─ vercel.json               # 라우팅 설정
└─ .env                      # 환경변수 (로컬 전용, 커밋 금지)
```

---

## 3. vercel.json 라우팅

```json
{
  "version": 2,
  "builds": [
    { "src": "public/**", "use": "@vercel/static" },
    { "src": "doc/report/**", "use": "@vercel/static" },
    {
      "src": "web_server/src/server.js",
      "use": "@vercel/node",
      "config": { "includeFiles": ["study/**", "open_router/**"] }
    }
  ],
  "routes": [
    { "src": "/", "status": 302, "headers": { "location": "/hero.html" } },
    { "src": "/api/(.*)", "dest": "/web_server/src/server.js" },
    { "src": "/(.+)", "dest": "/public/$1", "check": true }
  ]
}
```

- `/api/*` 요청 → Express 서버(`web_server/src/server.js`)
- 정적 파일 → `public/` 폴더에서 직접 서빙

---

## 4. 환경변수 설정 (Vercel Dashboard 또는 CLI)

Vercel에 등록해야 할 환경변수 (3가지):

| 변수 | 값 | 타입 | 용도 |
|------|-----|------|------|
| `SUPERBASE_URL` | `https://gevxrauppwzowskzhxct.supabase.co` | Secret | Supabase 프로젝트 URL |
| `SUPERBASE_API_PUBLISHABLE_KEY` | `sb_publishable_...` | Config | 프론트에서 사용 (공개 가능) |
| `SUPERBASE_API_SECRET_KEY` | `sb_secret_...` | Secret | 백엔드 서버 전용 (절대 공개 금지) |

### CLI로 설정 (수행 완료)

```bash
echo "https://gevxrauppwzowskzhxct.supabase.co" | vercel env add SUPERBASE_URL production
echo "sb_publishable_..." | vercel env add SUPERBASE_API_PUBLISHABLE_KEY production --type config
echo "sb_secret_..." | vercel env add SUPERBASE_API_SECRET_KEY production --type secret
```

> `.env` 파일의 값과 동일하게 등록합니다. `.env`는 `.gitignore`에 포함되어 Git에 커밋되지 않습니다.

---

## 5. 배포 절차

### 5.1 로컬 검증 (완료)

```bash
cd web_server
node src/server.js          # http://localhost:3000 기동
curl http://localhost:3000/api/health   # {"status":"ok"}
curl "http://localhost:3000/api/documents?root=doc"   # 문서 목록 163개
```

### 5.2 Vercel 배포 (완료)

```bash
vercel deploy --prod
```

배포 결과:
- Production URL: `https://openrouter-ten-sooty.vercel.app`
- 배포 상태: READY

### 5.3 배포 후 검증 (완료)

```bash
curl https://openrouter-ten-sooty.vercel.app/api/health
# → {"status":"ok", ...}

curl "https://openrouter-ten-sooty.vercel.app/api/documents?root=doc"
# → 163개 문서 목록 (Supabase DB에서 조회)

curl "https://openrouter-ten-sooty.vercel.app/api/view?root=doc&file=02_vercel_deploy_guide.md"
# → 문서 본문 + HTML 반환
```

---

## 6. 동기화된 파일 (로컬 ↔ Vercel)

배포 전 다음 파일을 `web_server/public/`과 루트 `public/`에 동기화했습니다:

- `config.js` — Supabase 설정
- `auth.js` — Auth 헬퍼
- `login.js` — 로그인 폼 로직
- `notes.js` — 메모 CRUD
- `login.html` — 로그인/회원가입 UI
- `index.html` — 메인 페이지 (헤더 유저 메뉴 + 내 메모 모달)
- `style.css` — 스타일 (인증 영역 + 메모 모달 추가)
- `app.js` — 메인 앱 (멀티 루트 지원: doc/study/open_router)

---

## 7. 참고 링크

- Vercel 배포 가이드: https://vercel.com/docs
- Vercel Environment Variables: https://vercel.com/docs/concepts/projects/environment-variables
- Supabase + Vercel: https://supabase.com/docs/guides/auth/server-side-rendering