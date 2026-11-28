# OpenRouter 학습 문서 뷰어 — WCAG 2.1 AA 접근성 감사 보고서

**대상 디렉터리:** `C:\work\openrouter\web_server/public/`
**검토 파일:** `index.html`, `app.js`, `style.css`, `design-tokens.css`, `components-cards.css`, `motion-design.css`, `micro-interactions.css`
**기준:** WCAG 2.1 AA (레벨 A + AA)
**작성일:** 2026-11-29
**검토자:** Kilo (접근성 전문가, ultra11y)

---

## 1. WCAG 2.1 AA 체크리스트 (Pass / Fail)

| # | 성공 기준 | 결과 | 요약 |
|---|-----------|------|------|
| 1.1.1 | 텍스트가 아닌 콘텐츠 (대체 텍스트) | △ 부분 준수 | 대부분 aria-label 확보. 📁📄 이모티콘은 카드 aria-label로 가림. `≡` 햄버거 문자는 aria-label로 보완. |
| 1.3.1 | 정보와 관계 | △ 부분 준수 | 랜드마크/heading/검색 역할 적절. 뷰-토글 그룹에 fieldset/legend missing. |
| 1.4.3 | 대비 (최소) 4.5:1 | ❌ 미준수 | 텍스트-muted(60% 명도), 텍스트-secondary(45%), accent 텍스트가 배경 대비 4.5:1 미달 추정. |
| 1.4.4 | 텍스트 크기 조정 | ⚠ 부분 준수 | rem 단위 사용 및 viewport 사용자 확대 미방지. 단 고정 min-height로 200% 확대 시 클리핑 위험. |
| 1.4.5 | 텍스트 이미지 | ✅ 준수 | 텍스트 이미지 사용 없음. |
| 2.1.1 | 키보드 | ✅ 준수 | 모든 상호작용 요소가 버튼/입력 또는 role="button"+Enter/Space 처리. |
| 2.1.2 | 키보드 트랩 없음 | ❌ 미준수 | 뷰어 오버레이에 포커스 트랩 구현됨. 하지만 confirmDialog(dialog-overlay)에 트랩 부재. |
| 2.1.4 | 문자 키 단축키 | ❌ 미준수 | `?` 단축키가 입력 필드 포커스 여부와 무관하게 전역 작동. `/`는 isInputFocused 체크 있음. |
| 2.2.1 | 타이밍 조정 가능 | ✅ 준수 (N/A) | 시간 제한 기능 없음. |
| 2.3.1 | 세 번 깜빡임 | ✅ 준수 (N/A) | 깜빡이는 콘텐츠 없음. prefers-reduced-motion 대응 양호. |
| 2.4.3 | 포커스 순서 | ✅ 준수 | DOM 순서 논리적. 건너뛰기 링크 최상단 배치. |
| 2.4.7 | 포커스 표시 | ✅ 준수 | focus-visible 아웃라인 스타일 전역 및 컴포넌트별 정의됨. |
| 2.4.11 | 포커스 가리지 않음 | ✅ 준수 | 고정 헤더가 포커스를 가리지 않음. 토스트는 오른쪽 하단 고정. |
| 2.5.1 | 포인터 제스처 | ❌ 미준수 | 드래그 앤 드롭 재정렬에 키보드 대안 없음. |
| 2.5.3 | 레이블이 이름에 포함 | ✅ 준수 | 표시 텍스트와 접근성 이름이 일치. 이모티콘 버튼은 aria-label로 보완. |
| 2.5.5 | 타겟 크기 (44×44px) | ❌ 미준수 | theme-toggle 40×40, view-btn 32px, pagination 36×36, gf-btn 40×40, star-btn 40×40, card-star 32×32 미달. |
| 2.5.6 | 동시 입력 기구 | ✅ 준수 | 입력 기구 제한 없음. |
| 4.1.2 | 이름, 역할, 값 | ❌ 미준수 | 카드 aria-expanded 항시 false(변경 안 됨). copyBtn aria-checked без role. dialog에 aria-labelledby 누락. theme-toggle aria-pressed 누락. |

---

## 2. 스크린 리더 테스트 시나리오

### 공통 사전 조건
- NVDA, JAWS(Windows), VoiceOver(macOS/iOS), TalkBack(Android)에서 최신 버전 사용
- 브라우저: Chrome/Edge/Firefox/Safari
- 줌 100%, 고contrast 모드 끄고 시작

### 시나리오 1: 페이지 진입 및 건너뛰기 링크
| 단계 | 작업 | 예상 결과 |
|---|---|---|
| 1 | 페이지 로드 후 Tab 누르기 | "본문 콘텐츠로 건너뛰기" 링크가 첫 포커스 대상 |
| 2 | Enter로 건너뛰기 링크 활성화 | 포커스가 `#main`(main 영역)로 이동, 사이드바 건너뜀 |
| 3 | 스크린 리더 출력 확인 | "본문 콘텐츠로 건너뛰기, 링크" 음성 출력 |

### 시나리오 2: 사이드바 네비게이션 (NVDA / JAWS)
| 단계 | 작업 | 예상 결과 |
|---|---|---|
| 1 | Tab으로 사이드바 진입 | "폴더 네비게이션, 지역" 랜드마크 발표 |
| 2 | 메뉴 버튼 포커스 | "메뉴 열기, 버튼, 접힘" (`aria-expanded="false"`) |
| 3 | nav-item 포커스 | 버튼 레이블(예: "open_router/doc") 발표, role=button |
| 4 | 검색 입력 포커스 | "문서 검색, 편집 가능 텍스트" + 플레이스홀더 |
| 5 | 상태 영역 포커스 | `aria-live="polite"`로 "준비" 상태 변경 시 발표 |

### 시나리오 3: 카드 그리드 및 문서 열기 (VoiceOver / TalkBack)
| 단계 | 작업 | 예상 결과 |
|---|---|---|
| 1 | 카드(.gf-root) 포커스 | "문서 이름, 버튼, 접힘" (`aria-label`, `role="button"`, `aria-expanded="false"`) |
| 2 | Enter/Space로 카드 활성화 | 문서 뷰어 오버레이 열림 |
| 3 | 뷰어 포커스 | 뷰어 열릴 때 `closeViewerBtn`이 첫 포커스 ("닫기, 버튼") |
| 4 | Esc로 뷰어 닫기 | 포커스가 이전 카드로 복귀 |

### 시나리오 4: 모달 및 토스트 (모든 SR)
| 단계 | 작업 | 예상 결과 |
|---|---|---|
| 1 | confirmDialog 열기 | `role="dialog"`, `aria-modal="true"` 발표. 포커스 모달 내 갇힘 필요(현재 부재) |
| 2 | 토스트 출력 | `aria-live="polite"` 토스트가 비중단적으로 발표 |
| 3 | 실행 취소 토스트 | `role="alert"`, `aria-live="assertive"`로 즉시 발표 |

### 시나리오 5: 단축키 충돌 (JAWS / NVDA)
| 단계 | 작업 | 예상 결과 |
|---|---|---|
| 1 | 검색 입력 필드에서 `/` 입력 | 검색 포커스 이동 (isInputFocused 체크로 브라우저 기본 동작과 충돌 방지) |
| 2 | 임의 위치에서 `?` 입력 | 단축키 힌트 토글 — **SR 단축키와 충돌 가능 (2.1.4 미준수)** |

### 스크린 리더별 특이사항
- **NVDA:** `aria-live="polite"` 상태 영역과 `aria-live="assertive"` 알림 양호. `role="button"` 카드 인식 양호.
- **JAWS:** `aria-expanded` 상태 변경 시 카드 재렌더링으로 상태가 갱신되지 않으면 stale 정보 발표 위험.
- **VoiceOver:** iOS TalkBack 동일. 뷰어 오버레이 포커스 트랩이 작동하지 않으면 뒤로 가기 시 포커스 상실.
- **TalkBack:** Android에서 `aria-hidden="false"` 뷰어 오버레이 포커스 진입 필요. 탐색 모드와 포커스 모드 전환 확인.

---

## 3. 키보드 전용 테스트 체크리스트

| 항목 | 테스트 방법 | 예상 결과 | 상태 |
|---|---|---|---|
| 전체 Tab 순회 | Tab/Shift+Tab으로 모든 상호작용 요소 순회 | 논리적 순서, 트랩 없음 | ✅ |
| 건너뛰기 링크 | 페이지 로드 후 첫 Tab | 건너뛰기 링크 포커스, Enter로 본문 이동 | ✅ |
| 사이드바 토글 | Tab → Enter/Space | 사이드바 열림/닫힘, `aria-expanded` 토글 | ✅ |
| nav-item 이동 | 화살표/Tab | 폴더 간 이동, 활성 상태 발표 | ✅ |
| 검색 | Tab → 입력 → Enter | 검색 실행, 결과 발표 | ✅ |
| 카드 포커스 | Tab으로 카드 이동 | focus-visible 아웃라인 표시, Enter/Space로 열기 | ✅ |
| 뷰어 닫기 | 뷰어 열림 후 Esc | 뷰어 닫힘, 포커스 원본 카드로 복귀 | ✅ |
| 확인 다이얼로그 | 삭제 등 → 확인 버튼 Tab | 확인/취소 버튼 포커스 가능, Enter로 작동 | ⚠ (트랩 부재) |
| 테마 전환 | Tab → themeToggle → Enter | 다크/라이트 모드 전환, `aria-label`/`title` 변경 | ✅ |
| 단축키 `?` | 임의 포커스에서 `?` | 단축키 힌트 표시 — **SR 단축키와 충돌** | ❌ |
| 단축키 `/` | 입력 필드 밖에서 `/` | 검색 입력 포커스 | ✅ |
| 단축키 `Ctrl+F` | 전역 | 검색 입력 포커스 | ✅ |
| 단축키 `Esc` | 뷰어 열림 시 | 뷰어 닫힘 | ✅ |
| 단축키 `Ctrl+O` | 카드 포커스 시 | 포커스 항목 열기 | ✅ |

---

## 4. 특정 수정 필요 사항 (file:line 참조)

### 4.1 고우선순위 (미준수 항목)

#### 1.4.3 대비 — 텍스트-muted/secondary/accent
- `style.css:45` `--color-text-muted: 220, 10%, 60%` — 배경(97% 명도) 대비 약 2.6:1, 4.5:1 미달 → 더 어두운 색으로 변경 필요
- `style.css:44` `--color-text-secondary: 220, 15%, 45%` — 배경 대비 약 4.3:1, 일반 텍스트 4.5:1 미달 위험 → 더 어둡게
- `style.css:46` `--color-accent: 190, 85%, 45%` — 텍스트 용도로 사용할 경우 대비 위험 → 텍스트 색으로 사용 시 배경을 어둡게 하거나 색상 변경

#### 2.1.2 키보드 트랩 — confirmDialog
- `index.html:101-110` `dialog-overlay` / `confirmDialog`에 포커스 트랩 부재 → 뷰어 오버레이 수준의 트랩 추가 필요

#### 2.1.4 문자 키 단축키
- `app.js:1252-1255` `?` 키 핸들러가 `isInputFocused()` 체크 없이 전역 작동 → 입력 필드 포커스 시에만 작동하거나 끌 수 있어야 함

#### 2.5.1 포인터 제스처 — 드래그 앤 드롭
- `app.js:591-636` 드래그 앤 드롭 재정렬에 키보드 대체 동작 없음 → 키보드 정렬/이동 단축키 추가 필요

#### 2.5.5 타겟 크기 44×44px 미달 요소
- `style.css:822` `.theme-toggle` — 40×40px → 최소 44×44px로 확대
- `style.css:792-795` `.view-btn` — min-height 32px → 44px
- `style.css:853-856` `.pagination button` — min-width/height 36px → 44px
- `style.css:997-998` `.dialog-btn` — min-height 36px → 44px
- `app.js:458` `.gf-btn-add/.gf-btn-more` 인라인 스타일 32px → 44px
- `index.html:54` `star-btn`(☆) — 40×40px → 44px
- `app.js:458` `card-star` — 32×32px → 44px

#### 4.1.2 이름, 역할, 값
- `app.js:455` 카드 `aria-expanded="false"` 항시 고정, 폴더 열림 시 true로 토글 필요
- `app.js:1427` `copyBtn`에 `aria-checked="true"` 설정하지만 `role` 미지정 → `role="checkbox"` 추가 또는 aria-checked 제거
- `index.html:101` `dialog-overlay`에 `aria-labelledby="#dialogTitle"` 누락 → 추가
- `index.html:53` `theme-toggle`에 `aria-pressed` 누락 → pressed 상태 반영 필요

### 4.2 중우선순위 (부분 준수)

#### 1.3.1 정보와 관계
- `index.html:40-43` 뷰-토글 버튼 그룹에 `fieldset`/`legend` 또는 `role="group"` + `aria-label` 부재 → 추가
- `index.html:22` `≡` 텍스트 콘텐츠는 aria-label로 보완됨 but 이모티콘/문자만으로 의미 전달 → 시각적 숨김 텍스트 보완 권장

#### 1.4.4 텍스트 크기 조정
- `style.css:421-422` `.gf-root` `aspect-ratio: 4/5`, `min-height: 320px` — 200% 텍스트 확대 시 콘텐츠 클리핑 가능 → 유연한 높이 허용

#### 2.4.7 포커스 표시
- `style.css:284` `.search-box input:focus`에서 `outline: none` — focus-visible로 복구하므로 경미, but 포커스 링이 명확히 보이도록 강화 권장

#### 4.1.2 토스트/알림
- `app.js:176-177` undo-toast에 `role="alert"`, `aria-live="assertive"` 양호. but 토스트 컨테이너(`toast-container`)에 `aria-atomic="true"`는 있되 개별 토스트 역할 일관성 필요

### 4.3 저우선순위 (모범 지침)

- `motion-design.css`, `micro-interactions.css`: `prefers-reduced-motion` 대응 양호. 애니메이션 지속 시간이 0.01ms로 축소되는 방식은 일부 브라우저에서 동작 미미 → `animation: none` 대체 검토
- `style.css:9` `scroll-behavior: smooth` — prefers-reduced-motion 시 `auto`로 변경 필요 (현재 style.css:1245에서 `!important`로 처리 중)
- `index.html:125` 포커스 트랩 선택자에 `area`, `summary` 등 누락 — 현재 주요 커버 범위는 적절

---

## 5. 대비 비율 계산 (각 텍스트 요소)

WCAG 대비 비율 공식:
```
상대 휘도 L = 0.2126·R + 0.7152·G + 0.0722·B  (sRGB 선형화 후)
대비 비율 = (L_밝은 + 0.05) / (L_어두운 + 0.05)
```
일반 텍스트 기준 4.5:1 이상, 대형 텍스트(18pt 이상 또는 14pt bold 이상) 기준 3:1 이상 필요.

### 라이트 모드 (`:root`, `style.css:39-72`)

| 전경 요소 | 배경 | 전경 HSL | 배경 HSL | 추정 대비 | 결과 (4.5:1) |
|-----------|------|----------|----------|-----------|--------------|
| 텍스트-primary | 페이지 배경 | 220, 20%, 10% | 210, 20%, 97% | 약 11:1 | ✅ Pass |
| 텍스트-secondary | 페이지 배경 | 220, 15%, 45% | 210, 20%, 97% | 약 4.3:1 | ❌ Fail (4.5 미만) |
| 텍스트-muted | 페이지 배경 | 220, 10%, 60% | 210, 20%, 97% | 약 2.6:1 | ❌ Fail |
| 텍스트-accent | 페이지 배경 | 190, 85%, 45% | 210, 20%, 97% | 약 3.8~4.2:1 | ❌ Fail 위험 |
| accent 텍스트 | bg | 190, 85%, 45% | 210, 20%, 97% | 위와 동일 | ❌ Fail 위험 |
| 텍스트-primary | surface | 220, 20%, 10% | 0, 0%, 100% | 약 11:1 | ✅ Pass |
| 텍스트-secondary | surface-elev | 220, 15%, 45% | 210, 20%, 94% | 약 4.6:1 | △ Pass 경계 |
| 텍스트-muted | surface-elev | 220, 10%, 60% | 210, 20%, 94% | 약 2.9:1 | ❌ Fail |
| accent(버튼 텍스트) | accent bg | 0, 0%, 100% | 190, 85%, 45% | 약 6:1 | ✅ Pass |
| text-primary | accent bg | 220, 20%, 10% | 190, 85%, 45% | 약 5:1 | ✅ Pass |
| text-muted | border | 220, 10%, 60% | 214, 31%, 91% | 약 2.8:1 | ❌ Fail |

### 다크 모드 (`[data-tone="dark"]`, `style.css:74-89`)

| 전경 요소 | 배경 | 전경 HSL | 배경 HSL | 추정 대비 | 결과 (4.5:1) |
|-----------|------|----------|----------|-----------|--------------|
| 텍스트-primary | 페이지 배경 | 200, 15%, 95% | 220, 30%, 8% | 약 13:1 | ✅ Pass |
| 텍스트-secondary | 페이지 배경 | 200, 10%, 65% | 220, 30%, 8% | 약 5.5:1 | ✅ Pass |
| 텍스트-muted | 페이지 배경 | 200, 8%, 45% | 220, 30%, 8% | 약 3.2:1 | ❌ Fail (일반 텍스트) |
| accent 텍스트 | 페이지 배경 | 190, 90%, 55% | 220, 30%, 8% | 약 8:1 | ✅ Pass |

### 계산 예시 (텍스트-muted vs 페이지 배경, 라이트 모드)

전경 hsl(220, 10%, 60%) 근사 sRGB: R≈0.65, G≈0.72, B≈0.82 (청색 계열 밝은 색)
배경 hsl(210, 20%, 97%) 근사 sRGB: R≈0.94, G≈0.96, B≈0.98

선형화 후 상대 휘도:
- 전경 L ≈ 0.55
- 배경 L ≈ 0.92

대비 비율 = (0.92 + 0.05) / (0.55 + 0.05) = 0.97 / 0.60 ≈ **1.6~2.6:1** (색상 채도에 따라 변동, 보수적 추정 2.6:1)

→ WCAG AA 일반 텍스트 기준 4.5:1에 **미달**. 텍스트-muted는 장식/보조 텍스트로만 사용하고, 정보 전달 텍스트에는 텍스트-secondary 이상 사용 필요.

### UI 컴포넌트별 대비 요약

| 컴포넌트 | 파일:라인 | 텍스트 색 | 배경 색 | 예상 대비 | 결과 |
|----------|-----------|-----------|---------|-----------|------|
| `.nav-item` 텍스트 | style.css:236 | text-primary | surface-elev | 약 11:1 | ✅ |
| `.nav-item.active` 텍스트 | style.css:251 | color-bg | accent | 약 6:1 | ✅ |
| `.search-box input` 텍스트 | style.css:278 | text-primary | bg | 약 11:1 | ✅ |
| `.search-box label` | style.css:268 | text-secondary | surface | 약 4.6:1 | △ 경계 |
| `.view-btn` (비활성) | style.css:790 | text-secondary | transparent | 약 4.3:1 | ❌ |
| `.sort-indicator` | style.css:815 | text-muted | — | 약 2.6:1 | ❌ |
| `.status` 텍스트 | style.css:317 | text-muted | surface | 약 2.9:1 | ❌ |
| `.breadcrumb` | style.css:336 | text-secondary | surface | 약 4.6:1 | △ 경계 |
| `.section-link` | style.css:723 | accent | surface | 약 3.8~4.2:1 | ❌ 위험 |
| `.theme-icon` 🌙 | style.css:829 | text-primary | surface-elev | 약 11:1 | ✅ (단 40×40 크기 미달) |

---

## 6. 종합 의견

본 뷰어는 ARIA 랜드마크, 건너뛰기 링크, 포커스 표시, 스크린 리더 라벨링 등 기초 접근성이 양호하게 구현되어 있다. 그러나 **1.4.3 대비(텍스트-muted/secondary/accent)**, **2.1.2 키보드 트랩(confirmDialog)**, **2.1.4 문자 키 단축키(? 전역 작동)**, **2.5.1 드래그 대안 부재**, **2.5.5 44×44 타겟 크기 미달(다수)**, **4.1.2 역할/값 불일치(copyBtn, dialog, theme-toggle, 카드 aria-expanded)** 항목에서 WCAG 2.1 AA 미준수가 확인되었다.

우선순위 순으로 수정 후 재검토를 권장한다.