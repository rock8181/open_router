# 2026-12-13 - FreeLLMAPI 검토·도입 계획

## 한 일
- 유튜브 영상 "클로드 코드 거의 무제한 무료로 쓰는 법" 자막 수집 (`youtube-transcript/untitled/untitled/`)
- FreeLLMAPI 대표 repo 확인: `tashfeenahmed/freellmapi` (MIT, TypeScript, 스타 64,951 / 포크 9,707, 87 providers·1,313 endpoints, "Personal experimentation only")
- 계획 문서 작성: `doc/09_FreeLLMAPI_검토_도입_계획.md` (P0~P6 단계, 게이트 G0~G3, 리스크 표, 검증 방법)

## 배운 점
- 영상은 마케팅 톤이라 GitHub 원문과 대조가 필요하다 (영상 "7곳" vs README "87 providers").
- 무료 크레딧을 묶는 도구는 기술 문제보다 약관·데이터 노출 문제가 먼저다 → 게이트 G1을 P1에 둠.

## 문제
- 영상 고정 댓글의 링크는 직접 볼 수 없어 GitHub 검색으로 대표 repo를 특정했다.

## 다음 할 일
- P0/P1 실행: README·소스·약관 검토 후 G1 판정
- G1 통과 시 P2 격리 환경에서 기능 실험
