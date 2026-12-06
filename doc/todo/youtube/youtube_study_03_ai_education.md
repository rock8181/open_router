# 영상 3 심층 분석: 모던 웹 가이던스 — 구글 크롬 팀 무료 스킬 (가이드 209개)

> 2026-12-06 스킬 설치 + 실제 검사 실행 + 코드 수정까지 완료한 심층 분석. 원문 스크립트: `youtube-transcript/builder-josh/209/transcript.md`

## 1. 영상 정보

| 항목 | 내용 |
|------|------|
| URL | https://youtube.com/shorts/HR5eKguH5fk (쇼츠) |
| 채널 | 빌더 조쉬 Builder Josh (@builderjoshkim) |
| 핵심 | 구글 크롬 팀이 만든 무료 스킬 **모던 웹 가이던스(Modern Web Guidance)** |
| 참고 가이드 | https://tuemarz.notion.site/legacy-scan-209-10-41d137c926d581b086a1e03901c4c95a |

## 2. 스크립트 전체 요약 (쇼츠 전문 기준)

> "다들 클로드 코드가 짜준 웹사이트 코드를 그대로 쓰고 있었습니다. 그런데 구글 크롬 팀은 그 코드가 자주 **옛날 방식**이라고 합니다. AI가 배운 코드에 오래된 게 많아서 **브라우저 기본 기능도 무거운 자바스크립트로 다시 짠다**는 것이죠. 그래서 크롬, 엣지, 파이어폭스 팀이 같이 만든 무료 스킬 **모던 웹 가이드**입니다. 깃허브 별이 2만 개가 넘고요. **최신 웹 방식 가이드 209개**를 클로드가 작업할 때 꺼내 읽습니다. 옛날 방식 예시 페이지에 **명령 한 줄로 검사**를 돌려보니 **바꿀 곳을 줄 번호까지 짚어주는** 걸 볼 수가 있습니다."

핵심 주장: AI가 학습한 코드는 학습 시점 이전의 레거시 패턴을 재생산한다 → 최신 웹 플랫폼 가이드를 에이전트가 작업 중에 참조하게 만들어 교정한다.

## 3. 스킬 상세 (공식 저장소 확인 완료)

| 항목 | 내용 |
|------|------|
| 저장소 | **GoogleChrome/modern-web-guidance** (별 23.4k, 2026-11-20 기준) |
| 만든 곳 | 구글 크롬 · MS 엣지 · 모질라 파이어폭스 · MDN 팀 + 웹 개발 커뮤니티 |
| 라이선스 | Apache-2.0 (무료) |
| 가이드 수 | 209개 (`npx modern-web-guidance@latest list` 실측) |
| 분야 분포 | UI 동작 40 · 성능 26 · UI 구성요소 22 · 시각 디자인 22 · 폼 19 · CSS 18 · 보안 17 · UI 기본요소 13 · HTML 8 · JS 6 · 접근성/내장AI 각 4 · UX/WebMCP 각 3 · PWA 2 · 개인정보/WebAssembly 각 1 |
| 명령어 | `search`(가이드 검색) · `retrieve`(읽기) · `legacy-scan`(레거시 코드 검사) · `install`(스킬 설치) |

## 4. 실제 실행 기록 (본 프로젝트) — 전부 실측

### 4.1 스킬 설치 (실제 실행)
```bash
npx -y modern-web-guidance@latest install
# "opencode Agent detected — installing non-interactively"
# → .\agents\skills\modern-web-guidance 설치 완료 (universal: OpenCode, Amp, Cline, Codex, Cursor +15)
# 보안 평가: Gen Safe / Socket 1 alert(gptAnomaly) / Snyk Medium — 설치 전 검토 안내 표시됨
```
- 설치 위치: `C:\work\openrouter\.agents\skills\modern-web-guidance\` ← Kilo가 프로젝트 스킬로 로딩

### 4.2 가이드 목록 확인 (실측 209개)
`npx modern-web-guidance@latest list` → 209개 사용 사례 ID+설명 출력 확인
예시: `scroll-entry-exit-effects`, `animate-to-intrinsic-sizes`, `passkeys`, `trusted-types`, `scrollytelling`…

### 4.3 레거시 검사 실행 (줄 번호까지 실제 지적됨 — 영상이 보여준 그대로)
```bash
npx modern-web-guidance@latest legacy-scan web_server/public/hero.html
```
**검사 결과 (수정 전):**
- `hero.html:15` — CDN 스타일시트에 **SRI 없음** (secure-external-subresources)
- `index.html:14` — CDN 스타일시트에 SRI 없음
- `index.html:91` — `<div role="progressbar">` → **네이티브 `<progress>`로 교체 권장** (progress)
- `ndvia.html` — 0건 (깨끗함)

### 4.4 수정 실행 (scan → fix → re-scan 루프)
수정한 파일 6개 (web_server/public + 루트 배포본 public 각 3개):
1. `hero.html`, `index.html`, `login.html` — pretendard CSS/woff2, DOMPurify CDN에
   `integrity="sha384-..." crossorigin="anonymous" referrerpolicy="no-referrer"` 추가
   - 해시는 `node:crypto`로 실제 파일을 받아 계산 (잘못된 해시면 리소스 차단되므로)
2. `index.html` — `<div class="progress-bar" role="progressbar" aria-valuenow>` →
   **네이티브 `<progress max="100" value>`** + CSS `::-webkit-progress-value` / `::-moz-progress-bar` 스타일링
   (guide: progress — "브라우저에 이미 있는 기능을 무거운 JS/커스텀 DOM으로 다시 짜지 마라"가 정확히 이 사례)
3. `app.js` — `fill.style.width` → `progress.value = percent`

### 4.5 재검사 + 회귀 확인 (실측)
```
수정 후 legacy-scan:
  hero.html  → 0 findings
  index.html → 0 findings
  login.html → 0 findings
npm test → 73/73 통과 (진행바 UI 계약 테스트 포함)
ego-browser 실측:
  PASS hero.stylesheets :: 3 sheets, pretendard=true (SRI 적용 CSS가 실제로 로드되어 폰트 적용 확인)
  PASS ndvia.page :: 정상 렌더
```
→ **영상의 주장 그대로 재현: 명령 한 줄로 검사 → 줄 번호 지적 → 수정 → 0건 확인**

### 4.6 Kilo에서의 사용법
- 설치된 스킬: `.agents/skills/modern-web-guidance/SKILL.md` — 웹 코드 작성 시 Kilo가 자동 참조
- 수동: `npx modern-web-guidance@latest search <주제>` / `retrieve <guide-id>` / `legacy-scan <경로>`
- 가이드 예시 출력: `retrieve secure-external-subresources` → Keep/Drop 기준 포함 204줄 문서

## 5. 배운 핵심 원칙

| 원칙 | 내용 |
|------|------|
| AI 코드 = 학습 시점의 코드 | 최신 플랫폼 기능을 모르고 레거시 패턴 재생산 → 최신 가이드를 컨텍스트로 공급해야 함 |
| 브라우저 내장 기능 우선 | progressbar, dialog, popover 등 네이티브 요소 + CSS로 대체 |
| 공급망 보안 | 버전 고정 CDN 리소스에는 SRI + crossorigin + referrerpolicy |
| 검사는 자동화 | 줄 번호까지 지적하는 deterministic scan을 CI/작업 흐름에 넣기 |

## 6. 이 영상에서 따올 다음 단계
- [ ] `legacy-scan`을 전체 `public/`에 돌리고 남은 파일 정리
- [ ] 스킬의 나머지 171개 가이드(38개만 스캔 대상) 중 프로젝트 관련 10개 선별 학습 (예: `trusted-types`, `passkeys`, `scroll-entry-exit-effects`)
- [ ] Vercel 재배포 후 라이브 사이트에 SRI 적용 확인 (AGENTS.md 2.3 절차)

## 7. 스터디 질문
1. 왜 AI 코딩 에이전트는 레거시 패턴을 재생산할까? (훈련 데이터 시차 + 자주 등장하는 코드의 가중치)
2. SRI가 실패하면 어떻게 되나? (리소스 차단 — 그래서 해시를 실제 파일에서 계산해야 한다)
3. 네이티브 `<progress>`가 ARIA role=progressbar보다 나은 이유는? (무료 접근성, 브라우저 일관 동작, 코드량)
4. 이 스킬의 "38개 가이드만 스캔" 한계를 어떻게 보완할까? (retrieve + search 병행 사용)
