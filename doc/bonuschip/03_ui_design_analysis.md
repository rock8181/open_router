# bonuschip.app UI/UX 디자인 분석

## 1. 디자인 컨셉

| 요소 | 내용 |
|------|------|
| 테마 | 다크 모드 기본 (라이트 모드 전환 가능) |
| 기본 색상 | --color-background: #0e0e0f (다크), #18181b (라이트) |
| 포인트 색상 | 회사별 액센트 색상 (삼성전자: 파랑계열, SK하이닉스: 핑크계열) |
| 폰트 | 시스템 산서프 (Geist Sans 계열, Korean fallback) |
| 숫자 표기 | tabular-nums, lining-nums (금액 정렬용) |
| 레이아웃 | 카드 기반, 섹션별 구분 |

## 2. 색상 시스템 (CSS 변수 추정)

```
--color-background:   #0e0e0f (다크) / #18181b (라이트)
--color-ink:          #ffffff / #0e0e0f
--color-muted:        #71717a / #a1a1aa
--color-line:         #27272a / #f4f4f5
--color-line-strong:  #3f3f46 / #e4e4e7
--color-error:        #ef4444
--color-company-accent: 회사별 동적 변경 (삼성전자 파랑 / SK하이닉스 핑크)
```

## 3. 입력 필드 디자인 (NumericField)

- 밑줄 스타일: 배경에 선 그라데이션으로 underline 표현
- 포커스 시: 회사 액센트 색상으로 underline 확장 (1px → 2px)
- 포커스-시블: outline 2px, border-radius .35rem
- 숫자 정렬: 우측 정렬, tabular-nums
- 단위 표시: 우측에 작은 글씨로 단위 (원, 만 원, 조 원 등)
- 사용자 입력 상태: data-input-origin="userAssumption" 등으로 입력 원본 구분

## 4. 카드 컴포넌트 패턴

### 4.1 기본 카드 (_card_gd3mi_11)
- 배경: var(--color-card)
- 테두리: 1px solid var(--color-border)
- 그림자: 레이어드 섀도우 (ambient + direct)
- 둥근 모서리: var(--radius-lg)

### 4.2 영웅 결과 카드 (_hero_17uqp_146)
- 상단 테두리 강조: 4px solid (회사 액센트 색상)
- 결과 값: 큰 글씨 (8.6억 원), compact/long 두 가지 표기 형식
- 메트릭: 연봉 대비 배수, 세후 총액

### 4.3 5년 총보상 카드 (_fiveYearModuleHeader_17uqp_1698)
- 총액 강조: 61.5억 원
- 평균: 12.3억 원
- 세후 총액: 31.9억 원

## 5. 인터랙션 패턴

### 5.1 드로어/디스클로저 (_disclosure_dl2ww_34)
- details/summary 기반 접기/펼치기
- 체크マーク (chevron) 회전 애니메이션
- aria-expanded로 접근성 지원

### 5.2 토글 버튼
- aria-pressed="true/false" 상태 관리
- 회사 탭, 값 탭, 모드 선택 등에 사용

### 5.3 슬라이더
- range input 기반
- 양 끝값 표시 (최소/최대)
- 현재 값 표시

### 5.4 공유 버튼
- aria-haspopup="dialog" 다이얼로그 트리거
- SVG 공유 아이콘

## 6. 접근성 (a11y)

| 항목 | 구현 |
|------|------|
| 스킵 링크 | <a class="skip-link" href="#main-content">본문 콘텐츠로 건너뛰기</a> |
| ARIA 라벨 | 모든 버튼, 입력, 탭에 aria-label/aria-labelledby |
| 역할 속성 | role="tablist", role="tab", role="tabpanel", role="region", role="img", role="status" |
| 라이브 영역 | aria-live="polite" (동적 결과 업데이트 알림) |
| 시각 숨김 | .visually-hidden 클래스 (스크린 리더 전용 텍스트) |
| 키보드 네비게이션 | tabindex="0" 맞춤 요소, enterKeyHint="done" |

## 7. 애니메이션

- 뷰 트랜지션: @view-transition { navigation: auto }
- 페이지 reveal: IntersectionObserver 기반 fade-in + translateY
- prefers-reduced-motion: 애니메이션 비활성화 옵션

## 8. 응답형 디자인

- 그리드: 모바일 1열, 데스크톱 2열 (768px breakpoint)
- 카드 크기: min(420px, 92vw) 등 유연한 최대 폭
- 폰트 크기: clamp() 유동 타이포그래피

## 9. 데이터 시각화

- SVG 차트: OPI/TAI/PSU 지급 시점 면적 차트
- Canvas: 차트.js 기반 (선택적)
- 다크 테마 고려: 선 색상, 그리드 색상 조정

## 10. 영속성 (Persistence)

- localStorage 키: `bonuschip:calculator-inputs`
- 저장 항목: 회사, 연봉, 성과급, 대출 포함 여부 등
- 버전 관리: data version 1, 만료 30일 (2592000000ms)
- 복구: 페이지 로드 시 저장된 입력 자동 복원 (data-restoring-inputs)
