# bonuschip.app 기술 스택 분석

## 1. 프레임워크 및 빌드 도구

| 항목 | 내용 |
|------|------|
| 프레임워크 | **Astro** (정적 사이트 생성기) |
| 빌드 출력 | 정적 HTML + 섬세한 JS 하이드레이션 (Astro Islands) |
| 라우팅 | 파일 기반 라우팅 (`/`, `/dsr`, `/stocks`, `/ghip`, `/guides`, `/blog` 등) |
| CSS | CSS 변수 (Custom Properties) 기반 디자인 시스템 |

## 2. 프론트엔드 아키텍처

### 2.1 Astro Islands 패턴
메인 페이지는 여러 독립적인 Astro Island로 구성됨:

| Island 컴포넌트 | URL | 역할 | 하이드레이션 시점 |
|-----------------|-----|------|------------------|
| MultiYearScenarioCalculator | `/_astro/MultiYearScenarioCalculator.6QpRxMZw.js` | 5년 총보상 계산기 (핵심) | `client:load` |
| HopePanel (HopeParts) | `/_astro/HopeParts.CIfOo2Gb.css` | 반도체 업황 전망 | (CSS만) |
| InstallAppCard | `/_astro/InstallAppCard.C2gf3LEK.js` | PWA 설치 카드 | `client:idle` |

### 2.2 모듈 프리로드 (modulepreload)
HTML 헤드에 다수의 모듈 프리로드 링크가 포함됨:
- `rolldown-runtime.BWaJ3C7D.js`
- `react-core.BTWEq6J0.js`
- `client.DrSZnO_2.js` (Astro 클라이언트 런타임)
- 개별 컴포넌트 JS (MultiYearScenarioCalculator, compensationFacade, monthlyPayImpact, samsungMemoryScenario, forecastPublisherSummary, ModalSheet, stockTrend, inputPersistence, hopePreset, hopeCircuit, simpleAfterTaxEstimate, inAppBrowser 등)

## 3. 컴포넌트 구조 (추정)

```
/_astro/
  client.DrSZnO_2.js           # Astro 클라이언트 런타임
  rolldown-runtime.BWaJ3C7D.js  # Rolldown 번들러 런타임
  react-core.BTWEq6J0.js        # React 코어 (섬 하이드레이션용)
  
  MultiYearScenarioCalculator.6QpRxMZw.js   # 5년 총보상 계산기 메인
  compensationFacade.B6aZ5cBo.js             # 보상 파사드
  monthlyPayImpact.BgFvmqaL.js               # 월 실수령액 영향
  samsungMemoryScenario.CgyVamKF.js          # 삼성 메모리 시나리오
  forecastPublisherSummary.4CGNCxLe.js       # 전망사 요약
  stockTrend.DLlQJ7U9.js                     # 주가 트렌드
  inputPersistence.BL-flYOH.js               # 입력 영속성
  hopePreset.C5VTbwOl.js                     # HOPE 프리셋
  hopeCircuit.CDr4U4rg.js                    # HOPE 회로
  simpleAfterTaxEstimate.DBKmrDe6.js         # 단순 세후 추산
  inAppBrowser.Dybg9dNJ.js                   # 인앱 브라우저
  NumericField.module.Cb-LnfAx.js            # 숫자 입력 필드
  amountFormats.RiiswrBv.js                  # 금액 포맷팅
  useShareImageFlow.DGpsSpFP.js              # 공유 이미지 플로우
  ModalSheet.QzW8xzfE.js                     # 모달 시트
  site-controls.C0ZcaHYd.js                  # 사이트 컨트롤
  inputRules.DCwh92Q4.js                     # 입력 규칙
  bodyScrollLock.DR1i3sgN.js                 # 바디 스크롤 록
```

## 4. CSS 파일

| 파일 | 역할 |
|------|------|
| `/_astro/index.CtvKNoer.css` | 메인 인덱스 스타일 |
| `/_astro/RestoreGate.BqZvgsey.css` | 복구 게이트 스타일 |
| `/_astro/useShareImageFlow.DsYb290v.css` | 공유 이미지 플로우 스타일 |
| `/_astro/HopeParts.CIfOo2Gb.css` | HOPE 컴포넌트 스타일 |
| 인라인 스타일 | 테마 색상, 입력 필드 스타일 등 |

## 5. 메타 태그 및 SEO

| 태그 | 내용 |
|------|------|
| title | 보너스칩 | 삼성전자·SK하이닉스 성과급과 집, 반도체 지표 |
| description | 삼성전자 DS와 SK하이닉스 성과급을 연봉으로 계산해 5년 총보상과 지급 시점을 보여 줍니다. 성과급을 넣은 대출 한도와 반도체 주가·업황도 함께 봅니다. |
| canonical | https://bonuschip.app/ |
| og:type | website |
| og:locale | ko_KR |
| og:site_name | 보너스칩 BonusCHIP |
| og:title | 반도체 호황 5년, 우리 통장엔? | 보너스칩 BonusCHIP |
| og:description | 성과급 계산, 대출 한도, 주가와 업황, 제도 해설을 한곳에서 봅니다. |
| og:url | https://bonuschip.app/ |
| og:image | https://bonuschip.app/social/bonuschip-og-light-v2.png (1200x630) |
| twitter:card | summary_large_image |
| naver-site-verification | b46bd0cecde89936ecc6df9404f09a669e81810a |
| msvalidate.01 | D724AF33C109BD2A6D5338AE90267E2B |
| robots | index, follow |
| referrer | no-referrer |
| application-name | 반도체 보너스 |
| apple-mobile-web-app-title | 반도체 보너스 |

## 6. 분석 및 추적

| 서비스 | 내용 |
|--------|------|
| Google Analytics | G-BSVTBGP84M (pageview-only 모드) |
| Google AdSense | ca-pub-4135131829006284 |
| 데이터 수집 범위 | 페이지 뷰만, 개인정보 미수집 (allow_google_signals: false, allow_ad_personalization_signals: false) |

## 7. 보안 헤더 (CSP)

```
Content-Security-Policy:
  default-src 'self';
  img-src 'self' data: blob: https://www.google-analytics.com https://region1.google-analytics.com;
  connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com;
  font-src 'self';
  frame-src 'none';
  object-src 'none';
  base-uri 'none';
  form-action 'self';
  script-src 'self' https://www.googletagmanager.com 'sha256-...';
  style-src 'self' 'sha256-...';
```

## 8. PWA 및 모바일

| 파일 | 설명 |
|------|------|
| /favicon.png | 파비콘 |
| /manifest.webmanifest | 웹 앱 매니페스트 |
| /apple-touch-icon.png | iOS 터치 아이콘 |
| theme-color | 다크/라이트 미디어 쿼리별 테마 색상 |

## 9. RSS 피드

| URL | 설명 |
|-----|------|
| /rss.xml | 보너스칩 성과급 가이드 RSS |

## 10. 기타 페이지 경로 (참조)

| 경로 | 설명 |
|------|------|
| /dsr | DSR 주담대 계산기 |
| /stocks | 반도체 주가 차트 |
| /ghip | 다른 회사 성과급 계산기 |
| /guides | 보너스 가이드 목록 |
| /calculation-guide | 계산 근거 가이드 |
| /changelog | 변경 이력 |
| /blog | 블로그 |
| /about | 소개 |
| /terms | 이용약관 |
| /privacy | 개인정보처리방침 |
| /contact | 연락처 |
| /ghip/living-calculators | 생활 계산기 |
