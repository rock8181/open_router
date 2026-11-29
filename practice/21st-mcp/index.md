# 21st-mcp 실습 프로젝트

21st.dev MCP 분석(`../../study/01_분석_21st-mcp.md`)을 바탕으로 만든 Next.js 실습 프로젝트입니다.

## 학습 정보
- 학습일: 2026-11-29(추가)
- 방법: 코드 실행/실습
- 상태: 진행
- 분석 문서: [../../study/01_분석_21st-mcp.md](../../study/01_분석_21st-mcp.md)

## 폴더 구조
| 항목 | 설명 |
|------|------|
| `app/` | Next.js App Router 페이지/레이아웃 |
| `components/` | React 컴포넌트 (로그인 폼 등) |
| `public/` | 정적 자산 |
| `package.json` | 의존성 및 스크립트 |
| `next.config.js`, `tailwind.config.ts`, `tsconfig.json` | 빌드/설정 |
| `.mcp.json` | MCP 서버 설정 (gitignore) |

## 설계 문서
| 문서 | 설명 |
|------|------|
| [ACCESSIBILITY_PLAN.md](./ACCESSIBILITY_PLAN.md) | 접근성 계획 |
| [COLOR_TYPOGRAPHY_SYSTEM.md](./COLOR_TYPOGRAPHY_SYSTEM.md) | 색상·타이포그래피 시스템 |
| [MOTION_DESIGN.md](./MOTION_DESIGN.md) | 모션 디자인 |
| [PERFORMANCE.md](./PERFORMANCE.md) | 성능 |
| [TESTING.md](./TESTING.md) | 테스트 |
| [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md) | 통합 가이드 |
| [01_로그인폼_컴포넌트_결과.md](./01_로그인폼_컴포넌트_결과.md) | 로그인 폼 컴포넌트 결과 |

## 실행
```bash
npm install
npm run dev
```