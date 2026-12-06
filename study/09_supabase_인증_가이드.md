# 09. Supabase 인증(로그인) 가이드

학습일: 2026-12-05
방법: 문서 분석 + 직접 구현·배포
상태: 완료
링크: [바로가기](./09_supabase_인증_가이드.md)

---

## 1. 개요

Supabase Auth는 이메일/비밀번호, 소셜 로그인(Google, Kakao, GitHub 등), Magic Link, OTP 등을 지원하는 인증 서비스입니다. JWT를 발급하며, 발급된 토큰은 Postgres의 Row Level Security(RLS)와 연동되어 사용자별 데이터 접근을 DB 수준에서 강제합니다.

> 핵심: 인증(Auth)이 신원(JWT)을 발급 → DB가 JWT를 읽어 RLS로 row 단위 권한 강제.

---

## 2. 프로젝트 연동 지점

| 영역 | 경로 | 역할 |
|------|------|------|
| 환경변수 | `.env` | `SUPERBASE_URL`, `SUPERBASE_API_PUBLISHABLE_KEY`, `SUPERBASE_API_SECRET_KEY` |
| 설정(프론트) | `public/config.js` | `window.SUPABASE_CONFIG` (URL + publishable key) |
| Auth 헬퍼 | `public/auth.js` | `@supabase/supabase-js` 클라이언트 생성, 로그인/회원가입/로그아웃/CRUD |
| 로그인 UI | `public/login.html` + `login.js` | 이메일/비밀번호 로그인·회원가입 폼 |
| 메모(데이터 저장) | `public/notes.js` | 로그인 사용자별 메모 CRUD (RLS 적용) |
| 메인 페이지 | `public/index.html` | 헤더에 로그인 상태 표시 + 내 메모 모달 연동 |
| 백엔드 엔드포인트 | `web_server/src/document-routes.js` | `/api/admin/create-user` (관리자 직접 계정 생성, 이메일 레이트 리밋 우회) |

---

## 3. 인증 흐름

```
[브라우저 public/login.html]
   │  supabase-js (anon/publishable key)
   ▼
[Supabase Auth]  ← 이메일/비밀번호 검증, JWT 발급
   │
   ▼  (요청 시마다 JWT 자동 첨부)
[Supabase Postgres + RLS]  ← auth.uid()로 본인 row만 접근
```

---

## 4. 주요 기능

### 4.1 회원가입 (`signUp`)
```js
await supabase.auth.signUp({
  email, password,
  options: { data: { username } }
})
```
- 신규 사용자 생성 시 `auth.users`에 레코드 추가
- 트리거(`on_auth_user_created`)로 `public.profiles`에 프로필 자동 생성
- 무료 플랜은 이메일 인증 메일 발송에 시간당 제한 있음 (레이트 리밋)

### 4.2 로그인 (`signInWithPassword`)
```js
await supabase.auth.signInWithPassword({ email, password })
```
- 성공 시 access token 발급 (브라우저 스토리지에 자동 저장)
- 이후 API 요청에 토큰 자동 첨부

### 4.3 로그아웃 (`signOut`)
```js
await supabase.auth.signOut()
```
- 세션 정리 및 토큰 제거

### 4.4 현재 사용자 조회 (`getUser`)
```js
const { data: { user } } = await supabase.auth.getUser()
```

---

## 5. 소셜 로그인 (계획)

Supabase는 다음 소셜 로그인을 네이티브로 지원합니다:

| 공급자 | 상태 | 비고 |
|--------|------|------|
| Google | 설정 필요 | Client ID/Secret 필요 |
| Kakao | 설정 필요 | Client ID/Secret 필요 |
| Naver | 미지원 | Custom Provider로 직접 구성 필요 |

**설정 경로**: Supabase Dashboard → Authentication → Sign In / Providers → 공급자 선택 → Enable → Client ID/Secret 입력 → Save  
**Callback URL**: `https://<프로젝트-ref>.supabase.co/auth/v1/callback`

> 현재 구현: 이메일/비밀번호 로그인만 구현 완료. 소셜 로그인 버튼은 UI에 추가 필요.

---

## 6. 보안 체크리스트

- [ ] `service_role`(secret) 키는 서버 전용, 프론트에 절대 노출 금지
- [ ] `.env`는 `.gitignore`에 포함 (커밋 금지)
- [ ] 모든 사용자 테이블에 RLS 활성화 + 본인 row 정책
- [ ] 프로덕션 SMTP 설정 (무료 기본 메일은 2개/시간 제한)
- [ ] Site URL / Redirect URL에 배포 도메인 등록

---

## 7. 참고 링크

- Password-based Auth: https://supabase.com/docs/guides/auth/passwords
- Social Sign-In (Google): https://supabase.com/docs/guides/auth/social-sign-in/auth-google
- User Management: https://supabase.com/docs/guides/auth/managing-user-data
- JS 클라이언트: https://supabase.com/docs/reference/javascript/introduction