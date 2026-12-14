---
tags:
  - 학습
  - 목차
  - 전체
---

# 학습 자료 목차 (study/)

Claude 스터디, MCP(Model Context Protocol) 및 관련 유틸리티 분석 자료 모음입니다.

## 구성 원칙
- 학습 문서만 보관하고, 실습 코드는 별도 `practice/` 폴더로 분리합니다.
- 각 항목에 학습일, 방법, 상태를 기록합니다. (날짜는 실제 공부 날짜로 수정해 주세요)

## 문서 목록
| # | 문서 | 학습일 | 방법 | 상태 | 링크 |
|---|------|--------|------|------|------|
| 01 | [01_분석](./01_분석.md): Claude 분석 종합 개요 (OpenRouter 상위 5위 팀 에이전트 분석) | 2026-11-29(추가) | 문서·이미지 분석 | 완료 | [바로가기](./01_분석.md) |
| 02 | [01_분석_claude-mem](./01_분석_claude-mem.md): Claude-Mem 장기 메모리 계층 분석 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./01_분석_claude-mem.md) |
| 03 | [01_분석_claude-code-setup](./01_분석_claude-code-setup.md): Claude Code Setup 자동화 추천 분석 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./01_분석_claude-code-setup.md) |
| 04 | [01_분석_elephant-goldfish](./01_분석_elephant-goldfish.md): Elephant-Goldfish 모델 분석 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./01_분석_elephant-goldfish.md) |
| 05 | [01_분석_freellmapi](./01_분석_freellmapi.md): FreeLLAMAPI 무료 LLM API 분석 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./01_분석_freellmapi.md) |
| 06 | [01_분석_orca-bot](./01_분석_orca-bot.md): Orca Bot 멀티 에이전트 분석 및 보안·Windows 실습 가이드 | 2026-11-29(추가) | 문서 분석 + Windows 실습 | 문서 완료 / 실습 미검증 | [바로가기](./01_분석_orca-bot.md) |
| 07 | [01_분석_21st-mcp](./01_분석_21st-mcp.md): 21st.dev MCP 분석 문서 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./01_분석_21st-mcp.md) |
| 08 | [01_분석_connect_other_agents](./01_분석_connect_other_agents.md): Connect other coding agents (Claude Code, Codex, Pi, DeepSeek Harness, Hermes) 연동 가이드 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./01_분석_connect_other_agents.md) |
| 09 | [09_supabase_인증_가이드](./09_supabase_인증_가이드.md): Supabase Auth(이메일/비밀번호 로그인, 소셜 로그인 계획) | 2026-12-05 | 문서 분석 + 직접 구현·배포 | 완료 | [바로가기](./09_supabase_인증_가이드.md) |
| 10 | [10_supabase_데이터베이스_RLS_가이드](./10_supabase_데이터베이스_RLS_가이드.md): Supabase Postgres + RLS(행 수준 보안), 문서 동기화 | 2026-12-05 | 문서 분석 + 직접 구현·배포 | 완료 | [바로가기](./10_supabase_데이터베이스_RLS_가이드.md) |
| 11 | [11_vercel_배포_환경변수_가이드](./11_vercel_배포_환경변수_가이드.md): Vercel 프로덕션 배포 + Supabase 환경변수 등록 | 2026-12-05 | 직접 배포 | 완료 | [바로가기](./11_vercel_배포_환경변수_가이드.md) |
| 12 | [12_전체_아키텍처_요약](./12_전체_아키텍처_요약.md): Supabase+Vercel 전체 아키텍처, 데이터 흐름, 보안 설계, 검증 결과 | 2026-12-05 | 문서 분석 + 직접 구현·배포 | 완료 | [바로가기](./12_전체_아키텍처_요약.md) |
| 13 | [13_실제_화면_검증_원칙과_디버깅_사례](./13_실제_화면_검증_원칙과_디버깅_사례.md): API 200 OK와 화면 렌더링의 차이, 연쇄 4중 버그(JS 구문 오류·인코딩 손상·레이스 컨디션) 추적기록 | 2026-12-05 | 브라우저 실제 화면 검증 + 디버깅 | 완료 | [바로가기](./13_실제_화면_검증_원칙과_디버깅_사례.md) |
| 13 | [app-build-deploy/](./app-build-deploy/index.md): 웹앱 전면개편·Vercel 배포·Tauri 2(Rust) 안드로이드 APK 빌드·CI 디버깅 7회·ego-browser 자동화 (6편) | 2026-12-05 | 실전 리팩터링 + CI 디버깅 | 완료 (APK 빌드 성공) | [바로가기](./app-build-deploy/index.md) |
| 14 | [craft-anything/](./craft-anything/index.md): Craft Anything 4단계 클로닝 방법론 (분석→제작→자기검증→수정 루프)과 DCInside 클론 실습 매핑 | 2026-12-09 | 영상 분석 + 직접 구현 | 완료 (유사도 100/100) | [바로가기](./craft-anything/index.md) |
| - | [01_분석image.png](./01_분석image.png): 관련 UI 화면 캡처 | - | - | - | [바로가기](./01_분석image.png) |

> 분석 문서에 딸린 실행 코드(예: 21st MCP Next.js 프로젝트)는 `practice/` 폴더로 이관 완료했으며, 이 폴더에는 분석 문서만 남깁니다. 실습 코드는 [`practice/index.md`](../practice/index.md)를 참조하세요.
