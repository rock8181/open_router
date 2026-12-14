# gstack을 Kilo Code에서 쓰기 위한 설치 가이드

> 참고 영상: [14만명이 찜한 바이브코딩 필수 설치템 gstack](https://www.youtube.com/watch?v=kIXokld3180) (채널: 세비아 AI) · 전사본: `youtube-transcript/ai/14-gstack-claude-anthropic-github-gstack-vibecoding/transcript.md`
> 작성일: 2026-12-13 · 상태: 설치 완료(파일 검증), Kilo 재시작 후 사용 가능

## 1. 요약

영상에서 소개한 **gstack**(Garry Tan이 만든 MIT 라이선스 에이전트 스킬 모음)을 Kilo Code에서 쓸 수 있게 설치했다.
gstack 공식 setup은 Kilo 호스트를 직접 지원하지 않으므로, Kilo와 가장 가까운 **OpenCode 호스트**로 설치한 뒤 생성된 스킬 폴더를 Kilo의 전역 스킬 디렉터리(`~/.agents/skills`)로 복사했다.

- 저장소: <https://github.com/garrytan/gstack> (MIT, 기본 브랜치 `main`)
- 설치 버전: `1.111.0.0` (2026-12-13 기준)
- Kilo에서 쓰는 방법: 슬래시 명령 없이 **작업을 자연어로 요청**하면 Kilo가 스킬 설명(description)을 보고 해당 스킬을 로드한다. 예: "이 브랜치 diff 리뷰해줘" → `review`, "이 사이트 QA 테스트해줘" → `qa`.

## 2. gstack이란

영상 요약 그대로 "아이디어든 코드든 배포든 맡기면 개발 팀처럼 역할을 나눠서 처리"하는 스킬 모음이다. 핵심은 **자기 작업을 스스로 검사하는 방식**: 만든 사이트를 실제 브라우저로 열고 버튼을 눌러 보고, 버그를 고친 뒤 정말 고쳐졌는지 다시 확인하고 나서 저장한다. 8개월 만에 GitHub 별 14만 개를 받았고(조회 시 143,789), 무료·오픈소스다.

## 3. 이번 설치 구성

| 항목 | 값 |
|------|-----|
| gstack 체크아웃 | `C:\Users\rock8\gstack` (shallow clone, `main`) |
| 설치 호스트 | `opencode` (experimental, global) — `./setup --host opencode --yes --no-browser` |
| OpenCode 스킬(원본) | `C:\Users\rock8\.config\opencode\skills\gstack-*` |
| Kilo 전역 스킬(복사본) | `C:\Users\rock8\.agents\skills\gstack-*` |
| Bun 런타임 | `npm install -g bun` → `bun 1.4.5` |
| gstack 설정/상태 | `C:\Users\rock8\.gstack\` (`owner.md` 초기 노트 포함) |
| 버전 | `1.111.0.0` |

### Kilo에 설치된 스킬 12개

| 폴더 | frontmatter name | 용도 |
|------|------------------|------|
| `gstack` | `gstack` | 라우터: 전체 스킬 목록·경로 안내 |
| `gstack-office-hours` | `office-hours` | 새 아이디어를 반문하고 디자인 문서로 정리 |
| `gstack-autoplan` | `autoplan` | CEO·디자인·DX·엔지니어링 계획 리뷰를 한 번에 |
| `gstack-plan-ceo-review` | `plan-ceo-review` | 문제를 다시 정의하고 더 나은 제품안 찾기 |
| `gstack-plan-eng-review` | `plan-eng-review` | 아키텍처·데이터 흐름·엣지 케이스·테스트 계획 고정 |
| `gstack-review` | `review` | diff에서 CI는 통과하지만 프로덕션에서 터질 버그 찾기 |
| `gstack-qa` | `qa` | 실제 브라우저로 사이트·API·CLI를 테스트하고 버그 재현·수정·재검증 |
| `gstack-ship` | `gstack-ship` | 테스트·다중 리뷰어 패널·문서 점검 후 PR 생성 |
| `gstack-careful` | `careful` | 파괴적 명령 경고 |
| `gstack-freeze` | `freeze` | 수정 가능 경계 고정 |
| `gstack-unfreeze` | `unfreeze` | `freeze` 해제 |
| `gstack-upgrade` | `gstack-upgrade` | gstack 업그레이드 |

## 4. 설치 절차 (재현용)

PowerShell 기준. Git Bash가 필요하다(설정 스크립트가 bash다).

```powershell
# 1. Bun 준비 (gstack setup이 요구)
npm install -g bun

# 2. gstack 체크아웃
git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git C:\Users\rock8\gstack

# 3. OpenCode 호스트로 설치 (Kilo와 가장 가까운 호스트)
& "C:\Program Files\Git\bin\bash.exe" -c "cd /c/Users/rock8/gstack && ./setup --host opencode --yes --no-browser"

# 4. 생성된 스킬을 Kilo 전역 스킬 디렉터리로 복사
Copy-Item -Recurse -Force "C:\Users\rock8\.config\opencode\skills\gstack*" "C:\Users\rock8\.agents\skills\"

# 5. Kilo(CLI/VS Code 확장) 재시작 후 스킬 목록 확인
```

`--no-browser`는 Chromium 부트스트랩을 건너뛴다. 브라우저가 필요한 스킬(`qa`, `browse`, `design-review` 등)은 첫 실행 때 Chromium을 설치하거나 `./setup`을 다시 플래그 없이 실행하면 된다.

## 5. Kilo에서 사용하기

Kilo는 `~/.agents/skills/<name>/SKILL.md`의 frontmatter `name`·`description`을 읽고, 대화 내용이 설명과 맞으면 스킬을 로드한다. gstack의 `/review` 같은 **슬래시 명령은 OpenCode·Claude Code·Codex 전용**이고, Kilo에서는 아래처럼 자연어로 요청하면 된다.

| 하고 싶은 일 | 요청 예시 | 로드될 스킬 |
|--------------|-----------|-------------|
| 기존 코드 리뷰 | "이 브랜치 변경사항 리뷰해줘", "PR 리뷰해줘" | `review` |
| 배포 전 점검·PR | "테스트 돌리고 PR 만들어줘" | `gstack-ship` |
| 웹사이트·API QA | "http://localhost:3000 QA 테스트해줘" | `qa` |
| 새 아이디어 정리 | "이 아이디어 비판적으로 검토하고 기획 문서로 정리해줘" | `office-hours` |
| 계획 다각도 리뷰 | "이 계획을 CEO·엔지니어링 관점에서 리뷰해줘" | `autoplan` |
| 위험한 명령 방지 | "삭제 명령 실행 전에 확인해줘" | `careful` |

전체 목록은 `~/.agents/skills/gstack/SKILL.md`(라우터)에서 확인할 수 있다. 더 많은 스킬(디자인, 브라우저, 릴리스, iOS 등)은 체크아웃에서 `./setup --host opencode --pack design` 같은 방식으로 팩을 추가한 뒤 다시 복사하면 된다.

## 6. 업데이트

1. 업데이트: `C:\Users\rock8\gstack`에서 `/gstack-upgrade` 스킬 절차를 따르거나 다시 `./setup --host opencode --yes --no-browser`를 실행한다.
2. Kilo 동기화: 위 4단계 `Copy-Item`을 다시 실행한다(복사본은 자동 갱신되지 않는다).
3. Kilo 재시작.

## 7. 제약과 주의사항

- **런타임 의존**: 복사된 스킬은 `GSTACK_ROOT`를 `C:\Users\rock8\.config\opencode\skills\gstack`에서 찾는다(해당 폴더에 `bin/`·`lib/`가 있음). OpenCode 설치 폴더를 지우면 Kilo 스킬이 동작하지 않으니 남겨 둔다.
- **훅 미지원**: gstack의 파괴적 명령 차단·스킬 계약 훅은 Claude Code/Codex용이다. Kilo에서는 `careful`·`freeze` 스킬이 **권고** 수준으로만 동작한다.
- **외부(second-model) 리뷰**: 다른 호스트 CLI(Claude Code 또는 Codex)가 설치·로그인돼 있어야 한다. 없으면 단일 모델로 폴백된다.
- **gbrain**: 미설치라 brain 관련 블록은 생성되지 않았다(토큰 오버헤드 없음).
- **개인정보**: gstack은 기본적으로 업데이트 확인과 second-model 리뷰 시 코드를 외부로 보낼 수 있다. 텔레메트리는 기본 꺼짐. 민감 코드는 `docs/privacy.md` 설정을 확인한다.
- 스타터 노트 `C:\Users\rock8\.gstack\owner.md`는 프로젝트 컨텍스트 파일에 붙여 쓰는 용도다.

## 8. 검증 기록

| 항목 | 결과 | 증거 |
|------|------|------|
| gstack setup | 통과 | `Install summary: opencode experimental global installed 1.111.0.0 ~/.config/opencode/skills` |
| Kilo 스킬 복사 | 통과 | `~/.agents/skills`에 `gstack*` 폴더 12개 |
| frontmatter 유효성 | 통과 | 12개 모두 `name`·`description` 존재, 이름 중복 없음 |
| browse 바이너리 | 통과 | `C:\Users\rock8\gstack\browse\dist\browse.exe` 빌드됨 |
| Chromium | 생략 | `--no-browser`로 설치 안 함(첫 브라우저 스킬 실행 시 설치 가능) |
| Kilo 세션에서 실제 로드 | 미검증 | 설치 전에 시작된 세션이라 스킬 목록에 반영되지 않음 → Kilo 재시작 후 확인 필요 |

## 9. 다음 할 일

- Kilo를 재시작하고 `/review` 또는 "이 diff 리뷰해줘"로 실제 로드·동작 확인
- 필요하면 `--pack design`, `--pack browser` 추가 설치 후 재복사
- 브라우저 스킬을 쓸 경우 Chromium 설치(`./setup` 플래그 없이 재실행 또는 `bin/gstack-browser-ensure`)

## 참고 링크

- gstack 저장소: <https://github.com/garrytan/gstack>
- 호스트별 설치 문서: <https://github.com/garrytan/gstack/blob/main/docs/hosts.md>
- 평가 결과: <https://github.com/garrytan/gstack-evals>
- Kilo 스킬 위치 규칙: `AGENTS.md`(이 저장소) · Kilo 설정 스킬 참고
