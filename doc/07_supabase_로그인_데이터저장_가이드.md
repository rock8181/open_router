# Supabase 로그인 + 데이터 저장 연동 가이드

작성일: 2026-12-05
대상 프로젝트: openrouter (Express + 정적 프론트 `public/`, Vercel 배포)
목표: Supabase Auth(이메일/비밀번호)로 로그인 기능을 붙이고, 사용자별 데이터를 Postgres에 저장(RLS로 본인 데이터만 접근)한다.

---

## 1. 왜 Supabase인가

- **Auth**: 이메일/비밀번호, Magic Link, OTP, 소셜(Google/GitHub), SSO 지원. JWT 발급·갱신 자동.
- **Database**: Postgres 기반. `auth.users`와 내 테이블을 FK로 연결.
- **RLS(Row Level Security)**: "내 row만 조회/수정"을 DB가 강제. 앱 코드 필터 누락으로 인한 데이터 유출 원천 차단.
- **Storage**: 프로필 사진 등 파일 업로드.
- **무료 플랜**: 실습/소규모에 충분.

> 핵심 원칙: 인증(Auth)이 "신원(JWT)"을 발급 → DB가 그 JWT를 읽어 RLS로 row 단위 권한을 강제.

---

## 2. 현재 프로젝트 구조 (연동 지점)

```
openrouter/
├─ web_server/src/server.js   # Express API (/api/*)
├─ public/                    # 정적 프론트 (hero.html, index.html, app.js ...)
├─ vercel.json                # /api/* → server.js 라우팅
└─ .env                       # 환경변수 (gitignore 대상)
```

- 프론트는 빌드 없는 바닐라 JS(`public/app.js`) → `@supabase/supabase-js` CDN 스크립트로 손쉽게 추가 가능.
- 백엔드는 Express → `service_role` 키로 Admin API 사용(선택), RLS 우회 키는 **절대 프론트에 노출 금지**.

---

## 3. 전체 아키텍처

```
[Browser public/app.js]
   │  supabase-js (publishable/anon key)
   ▼
[Supabase Auth]  ── JWT 발급
   │
   ▼  (요청마다 JWT 자동 첨부)
[Supabase Postgres + RLS]  ← auth.uid()로 본인 row만
```

- 프론트: `anon`(publishable) 키 + 사용자 로그인 → JWT로 RLS 적용.
- 백엔드(선택): `service_role` 키는 서버 전용. RLS 우회되므로 서버에서 직접 권한 검사.

---

## 4. 내가(사용자) 해야 할 것 — Supabase 콘솔 작업

> 이 부분은 AI Browser로 `https://supabase.com/dashboard`에 띄워 두고 실시간으로 확인합니다.

1. **회원가입/로그인**: https://supabase.com/dashboard 접속 (GitHub 계정 간편 로그인 권장).
2. **프로젝트 생성**: `New project` → 이름(예: `openrouter-auth`), DB Password 설정(강력한 비밀번호), Region 선택(가까운 리전), Create.
   - ⏳ 프로비저닝 1~2분 소요.
3. **API 키 확인**: 프로젝트 Settings → `API` (또는 `Connect`).
   - `Project URL` (예: `https://xxxx.supabase.co`)
   - `anon` / `publishable` 키 (프론트에서 사용)
   - `service_role` 비밀 키 (백엔드에서만 사용 — **공개 금지**)
4. **Auth 설정**:
   - Authentication → Providers → Email 활성화(기본 true).
   - Authentication → URL Configuration:
     - `Site URL`: `http://localhost:3000` (로컬), 배포 시 `https://openrouter-ten-sooty.vercel.app`
     - `Redirect URLs`: 로그인 후 돌아올 경로 등록.
   - (실습 편의) 이메일 확인이 번거로우면 Authentication → Providers → Email에서 "Confirm email"을 끄거나, 테스트 유저를 Dashboard → Authentication → Users에서 직접 생성.
5. **테이블 생성**: Dashboard → SQL Editor → 아래 5절 SQL 실행.
6. **(선택) Storage**: 프로필 사진을 쓸 경우 Storage → New bucket(예: `avatars`), RLS 정책 추가.
7. **키/설정 값을 `.env`에 기록** (아래 6절). `.env`는 커밋 금지.

---

## 5. DB 스키마 (SQL Editor에서 실행)

```sql
-- 1) 프로필 테이블: auth.users와 1:1
create table public.profiles (
  id uuid not null references auth.users on delete cascade,
  username text unique,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);

-- 2) 사용자 데이터 예시 테이블 (본인 데이터만)
create table public.notes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  content text,
  created_at timestamptz not null default now()
);
create index notes_user_id_idx on public.notes(user_id);

-- 3) RLS 활성화
alter table public.profiles enable row level security;
alter table public.notes    enable row level security;

-- 4) profiles 정책: 본인 row만 조회/수정
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- 5) notes 정책: 본인 row만 CRUD
create policy "notes_select_own" on public.notes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "notes_insert_own" on public.notes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "notes_update_own" on public.notes
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "notes_delete_own" on public.notes
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 6) 신규 가입 시 profiles 자동 생성 트리거
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, new.raw_user_meta_data ->> 'username');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

> `service_role`은 RLS를 우회하므로 서버에서만 사용하고, anon/authenticated에는 위처럼 최소 권한만 부여한다.

---

## 7. 환경변수 (`.env`, 커밋 금지)

```env
# 프론트에서 사용 (공개 가능)
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=sb_publishable_xxx

# 백엔드 전용 (절대 공개 금지)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...   # service_role
```

Vercel 배포 시 Settings → Environment Variables에 동일 키 등록.

---

## 8. 프론트 연동 (바닐라 JS, `public/`)

`public/index.html` `<head>`에 추가:

```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
```

`public/auth.js` (신규):

```js
const supabase = window.supabase.createClient(
  window.ENV.SUPABASE_URL,
  window.ENV.SUPABASE_ANON_KEY
);

// 회원가입
async function signUp(email, password, username) {
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { username } }
  });
  if (error) throw error;
  return data;
}

// 로그인
async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

// 로그아웃
async function signOut() {
  await supabase.auth.signOut();
}

// 현재 사용자
async function currentUser() {
  const { data } = await supabase.auth.getUser();
  return data.user;
}

// 데이터 저장 (RLS가 자동으로 본인 row만 허용)
async function addNote(title, content) {
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from('notes').insert({ user_id: user.id, title, content });
  if (error) throw error;
}

// 내 데이터 조회
async function listNotes() {
  const { data, error } = await supabase.from('notes').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}
```

> 키는 `window.ENV`로 주입하거나, 정적이라면 `public/config.js`에 두고 `.gitignore`로 제외. (정적 사이트 특성상 anon 키는 어차피 노출되므로, RLS로 방어하는 것이 핵심.)

---

## 9. 백엔드 연동 (선택, `web_server/src/`)

`service_role`로 Admin/서버 로직을 할 때만 사용. 예: 사용자 목록/통계.

```js
const { createClient } = require('@supabase/supabase-js');
const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

// 예: 전체 사용자 수 (서버 전용)
app.get('/api/admin/user-count', requireAdmin, async (req, res) => {
  const { data, error } = await admin.auth.admin.listUsers();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ count: data.users.length });
});
```

`web_server`에 패키지 설치:

```bash
npm --prefix web_server install @supabase/supabase-js
```

---

## 10. 보안 체크리스트

- [ ] `service_role` 키는 서버 전용, 프론트/레포에 노출 금지.
- [ ] `.env`는 `.gitignore`에 포함(현재 포함됨) — 커밋 금지.
- [ ] 모든 사용자 테이블에 RLS 활성화 + 본인 row 정책.
- [ ] 비밀번호 최소 8자, (Pro 플랜) 유출 비밀번호 차단.
- [ ] `auth.users` FK는 반드시 `on delete cascade`.
- [ ] 프로덕션 SMTP 설정(무료 기본 메일은 2개/시간 제한).
- [ ] Site URL / Redirect URL에 배포 도메인 등록.

---

## 11. 테스트 절차 (AI Browser로 검증)

1. 로컬 서버 기동: `npm start` (web_server, `http://localhost:3000`).
2. AI Browser로 `http://localhost:3000/index.html` 열기.
3. 회원가입 → 로그인 → `notes` 추가 → 조회 → 로그아웃 → 재로그인 후 데이터 유지 확인.
4. 콘솔 에러 없음 확인, RLS 동작(다른 계정 데이터 미노출) 확인.
5. 배포 후 라이브 URL(`https://openrouter-ten-sooty.vercel.app/`)에서 동일 검증.

---

## 12. 남은 작업 (TODO)

- [ ] Supabase 프로젝트 생성 및 키 발급 (사용자)
- [ ] `.env`에 키 등록
- [ ] `public/auth.js`, 로그인/회원가입 UI(`public/login.html`) 작성
- [ ] `public/index.html`에 supabase-js CDN + config 추가
- [ ] (선택) `web_server`에 `@supabase/supabase-js` 설치 및 Admin API
- [ ] AI Browser 전체 UI 검증 및 배포

---

## 참고 링크

- Password-based Auth: https://supabase.com/docs/guides/auth/passwords
- User Management(프로필/트리거): https://supabase.com/docs/guides/auth/managing-user-data
- RLS: https://supabase.com/docs/guides/auth/the-supabase-way-to-build
- JS 클라이언트: https://supabase.com/docs/reference/javascript/introduction