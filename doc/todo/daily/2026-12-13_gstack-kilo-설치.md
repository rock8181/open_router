# 2026-12-13 - gstack Kilo 설치

## 한 일
- 유튜브 영상 "14만명이 찜한 바이브코딩 필수 설치템 gstack" 자막 수집 (`youtube-transcript/ai/14-gstack-claude-anthropic-github-gstack-vibecoding/`)
- gstack 저장소 확인: `garrytan/gstack` (MIT, 스타 143,789, 버전 1.111.0.0, Garry Tan/YC)
- `npm install -g bun`으로 Bun 1.4.5 설치, `C:\Users\rock8\gstack`에 shallow clone
- Git Bash에서 `./setup --host opencode --yes --no-browser` 실행 (Kilo 호스트가 없어 OpenCode 호스트 사용)
- `~/.config/opencode/skills/gstack-*` 12개를 Kilo 전역 스킬 `~/.agents/skills/`로 복사
- frontmatter 검증: 12개 모두 `name`·`description` 존재, 이름 중복 없음
- 가이드 문서 작성: `doc/10_gstack_Kilo_설치_가이드.md`, `doc/index.md` 목차 추가

## 배운 점
- gstack은 호스트별로 스킬을 렌더링한다. Kilo는 `~/.agents/skills/<name>/SKILL.md`를 읽으므로 OpenCode 렌더 결과를 복사하면 된다.
- 복사된 스킬은 `GSTACK_ROOT`를 `~/.config/opencode/skills/gstack`에서 찾는다 → OpenCode 설치 폴더를 지우면 안 된다.
- Kilo에서는 `/review` 슬래시 명령 대신 자연어 요청으로 스킬이 로드된다.
- gstack 훅(파괴적 명령 차단·스킬 계약)은 Claude Code/Codex 전용이라 Kilo에서는 권고 수준이다.

## 문제
- `bun`이 없어 setup을 바로 실행할 수 없었다 → npm으로 전역 설치해 해결.
- PowerShell에서 Git Bash 스크립트를 실행해야 했다(`& "C:\Program Files\Git\bin\bash.exe" -c ...`).
- Chromium은 `--no-browser`로 생략했다(브라우저 스킬 첫 실행 시 설치 가능).
- 설치 전에 시작된 Kilo 세션이라 실제 스킬 로드 여부는 아직 확인하지 못했다.

## 다음 할 일
- Kilo 재시작 후 "이 diff 리뷰해줘" 등으로 gstack 스킬 로드 확인
- 필요하면 `--pack design` / `--pack browser` 추가 설치 후 재복사
