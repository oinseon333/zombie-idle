# 카카오 · 구글 로그인 켜는 방법

키를 넣기 전에는 게임이 **게스트 전용**으로 돌아가요. 아래 5단계를 마치면 카카오와 구글 로그인, 클라우드 저장이 켜집니다. 모두 무료 등급으로 할 수 있어요.

## 1. Supabase 프로젝트 만들기
1. https://supabase.com 에 가입한 뒤 **New project**를 누릅니다. 지역은 Seoul(Northeast Asia)을 고르세요.
2. **Project Settings → API**에서 두 값을 복사해 둡니다.
   - `Project URL` (예: `https://abcd1234.supabase.co`)
   - `anon public` 키

## 2. 저장 테이블 만들기
**SQL Editor**에 아래 내용을 붙여넣고 **Run**을 누릅니다.

```sql
create table public.saves (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;
create policy "own select" on public.saves for select using (auth.uid() = user_id);
create policy "own insert" on public.saves for insert with check (auth.uid() = user_id);
create policy "own update" on public.saves for update using (auth.uid() = user_id);
```

이 규칙(RLS) 덕분에 각자 **자기 저장 데이터만** 읽고 쓸 수 있어요. anon 키가 공개되어도 괜찮은 이유입니다.

## 3. 카카오 설정
1. https://developers.kakao.com → **내 애플리케이션 → 애플리케이션 추가하기**
2. **앱 키**에서 `REST API 키`를 복사합니다.
3. **카카오 로그인**을 활성화하고, Redirect URI에 다음 주소를 등록합니다.
   `https://<프로젝트>.supabase.co/auth/v1/callback`
4. **카카오 로그인 → 보안**에서 Client Secret을 만들고 활성화한 뒤 복사합니다.
5. **동의항목**에서 닉네임과 프로필 사진을 켭니다.
   - 이메일은 비즈 앱 전환이 필요할 수 있어요.
   - Supabase가 이메일을 요구하면 Supabase 카카오 설정의 안내를 따르세요.
6. Supabase **Authentication → Providers → Kakao**를 켜고 REST API 키와 Client Secret을 넣습니다.

## 4. 구글 설정
1. https://console.cloud.google.com → **API 및 서비스 → OAuth 동의 화면**을 작성합니다. 외부 사용자로 두면 됩니다.
2. **사용자 인증 정보 → OAuth 클라이언트 ID**를 만듭니다. 유형은 웹 애플리케이션입니다.
   - 승인된 리디렉션 URI: `https://<프로젝트>.supabase.co/auth/v1/callback`
3. 클라이언트 ID와 보안 비밀을 Supabase **Authentication → Providers → Google**에 넣습니다.

## 5. 주소 등록과 키 넣기
1. Supabase **Authentication → URL Configuration**에서 다음 두 곳을 설정합니다.
   - Site URL: `https://oinseon333.github.io/zombie-idle/`
   - Redirect URLs에도 같은 주소를 추가합니다.
2. `docs/src/config.js`를 열어 1단계에서 복사한 두 값을 넣고 커밋합니다.

```js
window.CONFIG = {
  SUPABASE_URL: 'https://abcd1234.supabase.co',
  SUPABASE_ANON_KEY: 'eyJ...',
};
```

끝입니다. 시작 화면의 카카오와 Google 버튼이 바로 동작합니다.
