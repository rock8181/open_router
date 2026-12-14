# DESIGN.md

OpenRouter 학습 저장소의 디자인 시스템. 브랜드 이름은 "조용한 독서실"이며, 문서를 오래 읽는 사람을 위한 한국어 학습 사이트다.
구현은 `web_server/public/tokens.css`(배포 사본 `public/tokens.css`)에 있다.

## 1. 브랜드 성격

- **읽기 중심**: 화면의 주인공은 글이지 장식이 아니다. 제목과 본문은 Noto Serif KR, 조작 요소는 Pretendard.
- **차분함**: 채도 높은 색을 쓰지 않는다. 따뜻한 종이 바탕과 잉크 텍스트 위에 흙빛(clay) 강조를 아주 드물게 얹는다.
- **정보 밀도**: 여백으로 구획하고, 괘선(1px)으로 묶는다. 상자와 그림자를 남발하지 않는다.
- **접근성**: 44px 터치, 본문 4.5:1 대비, 키보드 포커스는 항상 보인다.

## 2. 원칙

1. 강조색은 한 화면에 한두 번. 링크·현재 위치·핵심 버튼에만 쓴다.
2. 색만으로 의미를 전달하지 않는다(아이콘·굵기·밑줄을 함께 쓴다).
3. 깊이는 그림자보다 색 단계(바탕 → 표면 → 표면 대체)로 만든다.
4. 모서리는 절제: 카드 lg(14px), 컨트롤 md(10px), 칩은 full.
5. 움직임은 짧게(150–220ms). `prefers-reduced-motion`에서 모두 끈다.

## 3. 색상

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| `--bg` | #faf8f4 | #16130f | 페이지 바탕 |
| `--surface` | #ffffff | #1e1a15 | 카드·헤더 표면 |
| `--surface-alt` | #f2eee7 | #262119 | 보조 표면·표 줄무늬 |
| `--ink` | #211d18 | #f0eae1 | 본문·제목 |
| `--ink-soft` | #4a4239 | #cdc4b6 | 보조 텍스트 |
| `--muted` | #756b5e | #a89d8d | 메타·캡션 |
| `--faint` | #a39a8c | #7a7164 | 비활성·장식 |
| `--border` | #e2dbd0 | #332d24 | 괘선·구분선 |
| `--border-strong` | #c9bfb0 | #4a4236 | 입력·버튼 테두리 |
| `--accent` | #b4552f | #e08a63 | 강조(흙빛) |
| `--accent-strong` | #8a3a1f | #f0a884 | 링크·호버 텍스트 |
| `--accent-soft` | #f6e7de | #3a2a20 | 배지·선택 배경 |
| `--on-accent` | #fffaf6 | #1a120c | 강조색 위 텍스트 |
| `--success` | #2f6b4f | #7fbf9a | 성공 |
| `--warning` | #9a6b1f | #d9a85c | 경고 |
| `--danger` | #a13328 | #e6867a | 오류 |

강조색은 clay/terracotta 계열이다. 파랑·보라 같은 브랜드 색을 새로 도입하지 않는다.

## 4. 타이포그래피

- `--font-ui`: Pretendard Variable → system-ui 폴백. 화면 조작, 내비, 버튼, 표.
- `--font-read`: Noto Serif KR → Nanum Myeongjo 폴백. 제목, 읽기 본문, 인용.
- `--font-mono`: 수치·코드·키보드 표시(코드 블록은 예외적으로 JetBrains Mono 허용).

| 토큰 | 크기 | 용도 |
|---|---|---|
| `--text-2xs` | 11px | 배지, 각주 |
| `--text-xs` | 12px | 캡션, 날짜 |
| `--text-sm` | 13px | 보조 UI, 표 헤더 |
| `--text-base` | 15px | UI 본문, 버튼 |
| `--text-md` | 17px | 읽기 본문 |
| `--text-lg` | 20px | 리드 문단 |
| `--text-xl` | 24px | 카드 제목 |
| `--text-2xl` | 28px | 섹션 제목 |
| `--text-3xl` | 34px | 페이지 제목 |
| `--text-4xl` | 40px | 히어로 제목 |

행간: 제목 1.25(`--leading-tight`), UI 1.45, 본문 1.65, 읽기 1.85. 자간: 제목 -0.02em, 본문 0, 캡션 +0.04em.

## 5. 간격·모서리·그림자·모션

- 간격은 4px 기반: `--space-1`(4) ~ `--space-16`(64), `--space-20`(80), `--space-24`(96). 페이지 좌우 여백 `--page-gutter`, 섹션 사이 `--section-gap`.
- 읽기 폭은 `--measure`(68ch)를 넘기지 않는다.
- 모서리: `--radius-xs` 4 / `sm` 6 / `md` 10 / `lg` 14 / `xl` 20 / `full` 9999.
- 그림자: `--shadow-1`(은은한 카드) ~ `--shadow-3`(떠 있는 패널). 다크에서는 테두리로 대신한다.
- 모션: `--dur-fast` 150ms, `--dur-base` 180ms, `--dur-slow` 220ms, `--ease-out`.

## 6. 컴포넌트 규칙

- **버튼 primary**: `--accent` 배경, `--on-accent` 글자, `--radius-md`, 최소 높이 44px, 좌우 18px. 호버는 `--accent-strong`.
- **버튼 ghost**: 투명 배경, `--border-strong` 1px 테두리, `--ink` 글자. 보조 행동에만.
- **카드**: `--surface` + 1px `--border` + `--radius-lg` + 24px 안쪽 여백. 그림자는 떠 있는 경우에만.
- **칩/배지**: `--accent-soft` 배경, `--accent-strong` 글자, `--radius-full`, 11–12px, 2px 10px.
- **입력**: `--surface`, 1px `--border`, `--radius-sm`, 최소 44px, 포커스 시 `--focus-ring`.
- **표**: 괘선만 쓴다. 헤더 13px 600 `--muted`, 행 10px 12px, 숫자는 `font-variant-numeric: tabular-nums`.
- **링크**: 읽기 본문 안에서는 `--accent-strong` + 밑줄. 내비게이션 링크는 `--ink`를 상속하고 현재 항목만 강조.
- **내비게이션**: 상단 바는 `--surface` + 아래쪽 1px 괘선. 현재 위치는 `--accent-soft` 알약 또는 2px 밑줄.
- **포커스 링**: `:focus-visible`에만 `--focus-ring`(3px, offset 2px). 마우스 클릭에는 그리지 않는다.

## 7. 접근성

- 본문 텍스트 4.5:1 이상, 큰 제목·비텍스트 3:1 이상.
- 모든 상호작용 요소 최소 44×44px(`--tap-target`).
- 페이지마다 본문으로 건너뛰는 스킵 링크를 첫 요소로 둔다.
- 애니메이션은 `prefers-reduced-motion: reduce`에서 제거한다.
- 상태는 색 + 텍스트(또는 아이콘)로 함께 표시한다.

## 8. 페이지 적용 노트

- **hub.html**: 카드 그리드가 주인공. 강조는 섹션 라벨과 현재 도구 카드에만.
- **index.html (문서 뷰어)**: 본문은 `--font-read` + `--measure`, 목차·툴바는 `--font-ui`. 코드 블록만 mono.
- **hero.html**: 큰 세리프 제목 하나, 강조색은 CTA 한 곳. 배경 장식은 최소.
- **ndvia.html**: 데이터 리포트. 표와 수치에 tabular-nums, 다크 테마 기본 지원 유지.
- **practice/index.html**: 목록. 언어/난이도는 칩으로, 링크 카드는 카드 규칙을 따른다.
- **login.html**: 단일 좁은 카드(최대 420px), 폼 필드는 입력 규칙, 오류는 `--danger`.

## 9. 사용

```html
<link rel="stylesheet" href="tokens.css">
```

기존 페이지가 이미 쓰는 `--bg`, `--surface`, `--ink`, `--muted`, `--accent`, `--border`, `--focus` 이름과 호환된다. 다크 모드는 `data-theme="dark"`(또는 `data-tone="dark"`)로 켜고, `data-theme="light"`는 시스템 다크 설정보다 우선한다.
