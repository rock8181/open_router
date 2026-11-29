# bonuschip.app 배포 기록

## 1. 배포 개요

| 항목 | 내용 |
|------|------|
| 대상 페이지 | bonuschip.app 기반 성과급 계산기 단일 페이지 |
| 배포 플랫폼 | Vercel |
| 배포 일자 | 2026-11-29 |
| 배포자 | Kilo (AI agent) |
| 저장소 | C:\work\openrouter |

## 2. 배포 이력

### 1차 배포 (성급, 미완료)
- 일시: 2026-11-29 04:34 경
- 내용: 간소화된 계산기 페이지 (bonus.html, bonus.css, bonus.js)를 public/에 배치하고 루트(/)에 연결
- 문제: bonuschip.app의 모든 기능을 분석하지 않고 구현함. 사용자 피드백으로 인해 재분석 및 재구현 결정.
- URL: https://openrouter-ten-sooty.vercel.app

### 2차 배포 (계획 중)
- 일시: 2026-11-29 이후
- 내용: bonuschip.app 전체 기능 분석 기반의 완성형 계산기 페이지
- 경로: /bonus (기존 hero.html 보존)
- 문서: /doc/bonuschip/ 에 분석 문서 6개 작성

## 3. 배포 명령어

```bash
# Vercel CLI 로그인
vercel login

# 프로덕션 배포
vercel --prod --yes

# 배포 확인
vercel inspect <deployment-url>
```

## 4. 현재 상태

- [x] 1차 배포 완료 (간소화 버전)
- [ ] 2차 배포 예정 (완성형, /bonus 경로)
- [ ] 문서화 완료 (/doc/bonuschip/ 6개 파일)

## 5. 참고 문서

- `01_site_overview.md`: 사이트 개요
- `02_feature_analysis.md`: 기능별 상세 분석
- `03_ui_design_analysis.md`: UI/UX 디자인 분석
- `04_tech_stack.md`: 기술 스택 분석
- `05_implementation_plan.md`: 구현 계획
- `06_deployment_record.md`: 배포 기록 (본 문서)
