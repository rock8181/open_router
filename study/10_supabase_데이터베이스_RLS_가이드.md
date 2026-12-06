# 10. Supabase 데이터베이스 + RLS 가이드

학습일: 2026-12-05
방법: 문서 분석 + 직접 구현·배포
상태: 완료
링크: [바로가기](./10_supabase_데이터베이스_RLS_가이드.md)

---

## 1. 개요

Supabase는 Postgres 기반 데이터베이스를 제공합니다. 인증(Auth)과 데이터베이스가 연동되어, `auth.users`와 사용자 테이블을 외래 키(FK)로 연결하고 Row Level Security(RLS)로 사용자별 데이터 격리를 DB 수준에서 강제합니다.

> 핵심 원칙: 앱 코드에서 사용자 필터를 누락하면 데이터 유출이 발생할 수 있으므로, RLS 정책을 DB에 한 번 작성하면 모든 요청에 대해 DB가 강제 적용합니다.

---

## 2. 테이블 스키마

### 2.1 profiles (사용자 프로필, 1:1)

```sql
create table public.profiles (
  id uuid not null references auth.users on delete cascade,
  username text unique,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
```

### 2.2 documents (문서 저장, Supabase DB 동기화용)

```sql
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  root text not null,
  path text not null,
  title text,
  content text,
  html text,
  tags text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (root, path)
);
```

- `/doc` 폴더의 163개 마크다운 파일을 이 테이블에 동기화
- `scripts/sync-docs.js`로 파일 읽기 → `marked`로 HTML 변환 → Supabase upsert

---

## 3. RLS (Row Level Security) 정책

### 3.1 활성화

```sql
alter table public.profiles enable row level security;
alter table public.notes    enable row level security;
alter table public.documents enable row level security;
```

### 3.2 본인 데이터만 접근 (profiles/notes)

```sql
-- 조회: 본인 row만
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

-- 수정: 본인 row만
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- notes도 동일하게 user_id 기반으로 본인 데이터만 CRUD
```

### 3.3 documents (인증된 사용자 전체 조회 가능)

```sql
create policy "documents_select_auth" on public.documents
  for select to authenticated using (true);
```

- 문서는 인증된 사용자라면 누구나 조회 가능 (공개 문서 아카이브 성격)
- 삽입/수정/삭제는 `service_role` 키(서버 전용)로만 수행

---

## 4. 권한 부여 (GRANT)

RLS만 활성화하면 충분하지 않고, 테이블 권한도 명시적으로 부여해야 합니다.

```sql
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.notes to authenticated;
grant usage on sequence public.notes_id_seq to authenticated;
grant select, insert, update, delete on public.documents to service_role;
grant select, insert, update, delete on public.documents to authenticated;
```

---

## 5. 신규 가입 시 프로필 자동 생성 (트리거)

```sql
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

- 사용자 회원가입 시 `auth.users`에 레코드가 생성되면 자동으로 `profiles`에도 행 생성
- `raw_user_meta_data`에서 회원가입 시 전달한 `username` 등을 가져옴

---

## 6. 프론트에서 데이터 CRUD (auth.js)

```js
// 내 메모 추가 (user_id는 현재 로그인 사용자 ID 자동 매핑)
async function addNote(title, content) {
  const { data: { user } } = await client.auth.getUser();
  const { error } = await client.from('notes').insert({
    user_id: user.id, title, content
  });
  if (error) throw error;
}

// 내 메모 조회 (RLS가 자동으로 본인 row만 반환)
async function listNotes() {
  const { data, error } = await client.from('notes')
    .select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}
```

- `client.from('notes')` 호출 시 Supabase가 자동으로 JWT의 `auth.uid()`를 적용
- 다른 사용자의 row는 절대 조회되지 않음 (RLS 강제)

---

## 7. 검증 결과

| 항목 | 결과 |
|------|------|
| 테이블 생성 | 성공 (`documents`, `profiles`, `notes`) |
| RLS 적용 | 성공 (본인 데이터만 조회/수정) |
| 문서 동기화 | 163개 파일 Supabase DB에 삽입 완료 |
| API 조회 (`/api/view?root=doc`) | 200 OK, 본문+HTML 반환 |
| Vercel 배포 후 조회 | 200 OK 정상 |

---

## 8. 참고 링크

- Row Level Security: https://supabase.com/docs/guides/auth/row-level-security
- User Management (프로필/트리거): https://supabase.com/docs/guides/auth/managing-user-data
- Data API: https://supabase.com/docs/reference/javascript/select