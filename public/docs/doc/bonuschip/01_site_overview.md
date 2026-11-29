# bonuschip.app 사이트 분석 개요

## 1. 기본 정보

| 항목 | 내용 |
|------|------|
| 사이트 | https://bonuschip.app/ |
| 사이트명 | 보너스칩 BonusCHIP |
| 설명 | 삼성전자 DS와 SK하이닉스 성과급을 연봉으로 환산해 5년 총보상과 지급 시점을 보여 주는 계산기. 성과급 기반 대출 한도와 반도체 주가·업황도 함께 제공. |
| 빌드 도구 | Astro (정적 사이트 생성기) |
| 언어 | 한국어 (ko-KR) |
| 테마 | 다크/라이트 테마 전환 (localStorage 저장) |
| 분석 일자 | 2026-11-29 |
| 분석 출처 | https://bonuschip.app/ 전체 HTML 소스 분석 |

## 2. 핵심 가치 제안

- **반도체 호황 5년, 우리 통장엔?** — 연봉 8,000만 원 기준 5년 총보상 61.7억 원 예시 제시
- 성과급 계산, 대출 한도, 주가와 업황, 제도 해설을 한 곳에서 제공
- 회사별 (삼성전자 DS / SK하이닉스) 서로 다른 성과급 구조 반영

## 3. 메인 페이지 구조 (하단부터 상단까지)

```
<site-header>           - 브랜드, 테마 전환, 공유 버튼
<home-tools>            - 4개 메인 툴 네비게이션 (홈, DSR, 주가, 가이드)
<main id="main-content">
  <MultiYearScenarioCalculator>   - 5년 총보상 계산기 (핵심)
  <HopePanel>                  - 반도체 업황 사이클 전망 (HOPE)
  <LiquidityChartPanel>        - 지급 시점 현금 흐름 차트
  <MonthlyPayImpact>           - 월 실수령액 영향 분석
</main>
<home-link-list>         - 관련 링크 카드 (GHIP, 연봉 순위, DSR 주담대)
<home-blog>             - 최신 반도체 주식 블로그
<home-blog>             - 보너스 가이드
<home-reading>          - 보너스 reading 자료 (표, 비교, 세금 등)
<site-footer>           - 푸터 링크
```

## 4. 분석 문서 목록

| 파일 | 내용 |
|------|------|
| `01_site_overview.md` | 사이트 개요 (본 문서) |
| `02_feature_analysis.md` | 기능별 상세 분석 |
| `03_ui_design_analysis.md` | UI/UX 디자인 분석 |
| `04_tech_stack.md` | 기술 스택 분석 |
| `05_implementation_plan.md` | 구현 계획 |
| `06_deployment_record.md` | 배포 기록 |
