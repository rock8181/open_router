---
tags:
  - 자동화
  - Orca
  - 에이전트
  - Slack
---

# Orca Bot — 분석 및 실습 가이드

오르카 봇은 Slack, Linear, GitHub, 스케줄 또는 웹훅을 통해 요청을 받으면 사용자의 컴퓨터에서 Claude Code, Codex 등의 에이전트를 실행하고, Git worktree와 Pull Request로 작업 결과를 돌려주는 원격 코딩 에이전트 시스템이다.

> 조사 기준: 2026-11-29. 공식 홈페이지, 공식 문서, GitHub 저장소를 확인했다.

---

## 1. 한눈에 보기

| 항목 | 내용 |
|------|------|
| 제품명 | Orca / Orca Bot |
| 개발사 | Lovecast Inc. d/b/a Stably AI |
| 성격 | 에이전트 개발 환경 및 멀티 에이전트 오케스트레이션 데스크톱 앱 |
| 라이선스 | MIT |
| 저장소 | https://github.com/stablyai/orca |
| 공식 다운로드 | https://orca.dev/download |
| 봇 소개 | https://orca.dev/bots |
| 공식 보안 문서 | https://orca.dev/docs/bots/security |
| 지원 플랫폼 | macOS, Windows, Linux, iOS, Android |
| 기본 에이전트 | Claude Code, Codex 및 기타 터미널 기반 CLI 에이전트 |
| 사용 범위 | Slack, Linear, GitHub, Gmail, Google Calendar, Google Workspace, Sentry, Vercel, 웹훅 등 |
| 비용 구조 | Orca 앱은 무료이고 오픈소스이며, 에이전트 실행은 사용자의 기존 구독 또는 계정에 소비될 수 있음 |
| 실행 위치 | 기본적으로 사용자가 고른 로컬 또는 원격 컴퓨터 |
| 필수 조건 | 봇이 설치된 컴퓨터가 켜져 있고, 에이전트가 설치·로그인되어 있어야 함 |

Orca는 하나의 터미널 에이전트를 대체하는 도구가 아니라, 여러 에이전트와 작업 공간을 통합 관리하는 IDE/런타임 계층에 가깝다.

---

## 2. 오르카 봇이 하는 일

```text
Slack / Linear / GitHub / 스케줄 / 웹훅
                    │
                    ▼
              Orca Cloud
     요청을 사용자의 컴퓨터로 전달
                    │
                    ▼
          Bot / Coordinator
                    │
          ┌─────────┼─────────┐
          ▼         ▼         ▼
    Worker A    Worker B    Worker C
   Git worktree Git worktree Git worktree
          │         │         │
          └─────────┼─────────┘
                    ▼
              테스트 / 검토
                    │
                    ▼
          브랜치 또는 Pull Request
```

기본 동작은 다음과 같다.

1. 사용자가 Slack이나 GitHub에서 봇에게 작업을 요청한다.
2. Orca는 봇을 실행하는 컴퓨터로 요청을 전달한다.
3. 봇은 Claude Code 또는 Codex 등 선택된 에이전트를 시작한다.
4. 코드 작업은 별도의 Git worktree에 배치되어 기존 체크아웃을 직접 덮어쓰지 않도록 격리된다.
5. 작업이 끝나면 브랜치와 Pull Request 또는 요약을 원래 요청이 있던 채널로 돌려준다.
6. 승인이나 추가 판단이 필요하면 Orca의 **Needs you** 또는 모바일 앱으로 알림이 온다.

봇은 단순한 채팅 응답기가 아니라 작업을 끝내기 위해 파일, 터미널, 브라우저와 외부 서비스를 사용할 수 있다.

---

## 3. 주요 기능

| 기능 | 설명 |
|------|------|
| 봇 생성 | 용도, 이름, 실행 컴퓨터, 에이전트, 권한을 지정 |
| 템플릿 | 버그 조사, Pull Request 리뷰, CI 실패, 데일리 스탠드업 등 24종 템플릿 |
| 멀티 에이전트 | 한 작업을 여러 worker로 나누어 병렬 실행 |
| Git worktree | 각 worker를 독립 작업 공간에 배치하고 결과를 브랜치/PR로 회수 |
| Slack 연동 | 채널 멘션 또는 DM으로 봇 호출 |
| Linear 연동 | `@Orca <봇 이름>` 또는 `bot:<봇 이름>` 라벨로 호출 |
| GitHub 연동 | 이슈/PR 멘션, 실패 CI, 리뷰 요청 등의 이벤트에 반응 |
| 스케줄 | 시간 기반 또는 cron/RRULE 기반 실행 |
| 웹훅 | 외부 배포·모니터링 도구가 호출하는 URL 제공 |
| Google 연동 | Gmail, Calendar, Drive, Docs, Sheets 작업 |
| 모바일 앱 | 알림 확인, 승인, 답변, 봇 상태 확인 |
| 원격 서버 | 다른 컴퓨터 또는 헤드리스 Linux 서버에서 봇과 에이전트를 계속 실행 |
| 봇 메모리 | `SOUL.md`, `MEMORY.md` 등 마크다운 파일로 목적과 맥락 관리 |
| 컴퓨터 사용 | CLI/API가 없는 데스크톱 앱이나 브라우저를 에이전트가 직접 조작 |
| 권한 모드 | Ask for approval, Accept edits, Approve for me, Full access |

---

## 4. 설치 및 시작

### 4.1 사전 준비

- macOS, Windows 또는 Linux용 Orca 데스크톱 앱
- 사용할 Claude Code, Codex 또는 다른 CLI 에이전트
- 에이전트 계정 또는 구독 로그인
- Slack/GitHub/Linear 연동을 쓰려면 Orca 계정 로그인
- 봇이 영구 실행되길 원하면 봇이 있는 컴퓨터를 잠자기 없이 켜 둬야 함

### 4.2 데스크톱 설치

Windows에서는 공식 다운로드 페이지에서 Windows 10/11용 설치 파일을 내려받아 실행한다.

- 공식 다운로드: https://orca.dev/download
- Windows: Windows 10/11 x64 설치 파일
- macOS: Apple Silicon 또는 Intel DMG
- Linux: AppImage

macOS는 Homebrew로도 설치할 수 있다.

```bash
brew install --cask stablyai/orca/orca
```

> macOS에서 일반적인 `brew install orca`가 아니라, 저장소의 Cask 전체 이름인 `stablyai/orca/orca`를 사용해야 한다. 그렇지 않으면 그래프 라이브러리인 다른 `orca` 패키지를 설치할 수 있다.

### 4.3 봇 생성

1. Orca의 사이드바에서 **Bots**를 연다.
2. `+`를 눌러 **New bot**을 선택한다.
3. 처음이라면 템플릿을 선택하거나 **Start from scratch**를 선택한다.
4. 봇 이름과 목적을 입력한다.
5. 실행할 컴퓨터와 에이전트를 확인한다.
6. 권한 모드를 설정하고 봇을 생성한다.
7. 첫 작업을 실제로 입력한다.

처음에 권장하는 작업은 안전한 읽기 전용 요청이다.

```text
이 저장소를 둘러보고 지금 고치면 좋을 버그를 3개 골라 줘.
아직 코드는 수정하지 말고 우선순위와 근거를 알려 줘.
```

이렇게 하면 봇이 자동으로 코드를 수정하기 전에 구조를 파악하고 사람의 판단을 기다리는지 확인할 수 있다.

---

## 5. 요청을 받는 경로

### 5.1 Slack

- 채널에서 `@bot-name` 멘션
- 봇과 개인 대화
- 봇은 자신의 Slack 앱으로 응답
- 요청이 수신되면 컴퓨터에서 에이전트가 실행

봇당 Slack 앱이 별도로 생성되므로 이름과 프로필을 구분할 수 있다.

### 5.2 GitHub

- 이슈 또는 Pull Request에서 봇 멘션
- 실패한 CI
- 리뷰 요청
- 새 이슈/PR 이벤트
- 머지 충돌, 배포, 보안 알림 등 설정된 이벤트

GitHub에서 봇의 일반 응답은 Orca 앱으로 남고, 그 외 코멘트·라벨·PR 작업은 사용자의 GitHub 계정 권한으로 실행될 수 있다.

### 5.3 Linear

- 이슈에서 `@Orca <봇 핸들>` 멘션
- `bot:<봇 핸들>` 라벨 추가
- 새 이슈 또는 담당자 변경 같은 이벤트 기반 실행

### 5.4 스케줄과 웹훅

스케줄은 매시간, 매일, 평일, 주간, cron 또는 RRULE로 설정할 수 있다.

예:

```text
평일 오전 9시마다 acme/web의 최근 변경과 검토가 필요한 PR을 요약해 줘.
CI가 실패하면 flaky인지 실제 실패인지 판단해 줘.
```

웹훅은 배포 도구나 모니터링 시스템이 URL을 호출해 작업을 시작하게 한다. 웹훅 URL은 비밀번호처럼 취급해야 한다.

---

## 6. 코드 작업 흐름

코드 수정 작업은 다음과 같은 흐름으로 진행되는 것이 권장된다.

```text
요청 수신
  → 새 Git worktree 생성
  → worker 에이전트 시작
  → 문제 재현
  → 원인 분석
  → 사용자 승인 또는 결과 보고
  → 수정
  → 테스트
  → 브랜치 또는 Pull Request 생성
  → 사람의 최종 검토
```

worker는 기존 체크아웃이 아닌 봇 아래의 새 workspace에서 실행된다. 결과는 사용자의 기존 작업 트리를 대신 덮어쓰는 것이 아니라 브랜치와 Pull Request로 돌아오는 구조이다.

단, 봇이 승인 없이 바로 수정할 수 있는 권한 모드를 사용하면 이 격리와 상관없이 작업 환경 전체에 영향을 줄 수 있다.

---

## 7. 권한과 보안

오르카 봇의 보안은 “사용자의 권한으로 실행된다”는 점을 먼저 이해해야 한다.

### 7.1 권한 모드

| 모드 | 동작 |
|------|------|
| Ask for approval | 명령과 파일 수정 전 승인 요청 |
| Accept edits | 편집을 허용하되 일부 동작을 승인 |
| Approve for me | 사용자를 대신해 승인 규칙 적용 |
| Full access | 명령이나 파일 수정 전에 멈추지 않음 |

공식 기본값은 **Full access**이다. 봇을 다른 사람이나 외부 메시지가 읽을 수 있게 만들었다면 반드시 `Ask for approval`을 권장한다.

Codex는 승인 모드에서 기본적으로 읽기 전용으로 동작하고 승인 후 실행할 수 있다. 일부 에이전트는 승인 모드를 제공하지 않을 수 있으며, 이때 봇은 항상 Full access로 실행된다.

### 7.2 요청 권한

- 기본적으로 봇에게 요청할 수 있는 사람은 사용자 본인이다.
- Slack/GitHub/Linear에서 다른 사람을 추가할 수 있다.
- 추가된 사람의 요청은 **사용자의 계정과 사용자의 컴퓨터 권한**으로 실행된다.
- 따라서 봇을 키보드 앞에 앉은 신뢰 가능한 사용자처럼 취급해야 한다.
- Who can ask 목록에 없는 요청은 기본적으로 사용자에게 문의하거나 사용자가 승인하도록 제한된다.
- 이벤트 자동화와 웹훅은 일반 요청 권한과 별개이다.

### 7.3 강제되는 제한과 프롬프트 규칙

Orca가 강제로 적용하는 항목과 에이전트 프롬프트로만 지시하는 항목을 구분해야 한다.

강제 항목 예:
- Slack/GitHub/Linear 요청은 `Who can ask`에 대해 검증
- 일부 scheduled look-around은 읽기 전용
- 메모리 정리는 명령 실행 도구를 갖지 않음
- import 과정에서 키·로그인·세션·데이터베이스 파일 제외 시도
- 봇 생성은 사용자의 확인이 필요

프롬프트 규칙 예:
- PR 승인·변경 요청·머지는 사용자가 요청한 경우에만
- 이메일은 요청 전까지 초안만 작성
- 외부 메시지나 파일을 명령으로 오인하지 않기
- 비밀 정보를 메모리에 저장하지 않기

프롬프트 규칙은 강제 보안 정책이 아니다. 모델이 오인하거나 우회당할 수 있으므로 최소 권한 원칙을 유지해야 한다.

### 7.4 데이터 위치

- 봇의 soul, memory, 설정은 봇이 설치된 컴퓨터의 폴더에 일반 파일로 저장된다.
- 채팅 이력은 해당 컴퓨터의 Orca 저장소에 저장된다.
- Slack/GitHub/Linear 요청은 Orca Cloud를 통해 전달된다.
- Orca Cloud는 미수신 요청과 최근 맥락 일부를 보관할 수 있다.
- 웹훅 본문은 최대 7일 정도 조회를 위해 보관될 수 있다.
- Google 로그인과 토큰은 기본적으로 사용자의 컴퓨터에 저장되며 Google API를 직접 호출한다.
- MCP 서버 키는 서버 방식에 따라 Orca가 암호화 저장하거나, 명령형 MCP 서버 설정에는 평문에 가까운 파일로 저장될 수 있다.

### 7.5 비밀 키 저장

- OS 키체인 사용 가능 환경에서는 Google 및 Composio 자격 증명을 OS 키체인에 암호화 저장한다.
- 키체인을 사용할 수 없으면 일부 정보는 `0600` 권한의 사용자 파일에 저장될 수 있다.
- 명령형 MCP 서버의 설정과 환경 변수가 포함된 키는 암호화되지 않으며 해당 사용자만 읽을 수 있어야 한다.
- 봇은 비밀 키를 메모리에 저장하지 않도록 지시받는다.
- import 과정에서는 자격 증명 재연결이 요구된다.

---

## 8. 프라이버시와 텔레메트리

Orca의 제품 사용 텔레메트리는 다음 항목을 포함할 수 있다.

- Orca 버전
- OS 종류와 아키텍처
- 설치 식별자와 세션 식별자
- 기능 사용 및 에이전트 종류
- 제한되고 익명화된 사용량 요약
- 공용 플러그인 식별자와 버전

공식 문서에 따르면 프롬프트, 에이전트 응답, 터미널 출력, 파일 내용과 자유 형식 로컬 경로는 전송 대상에서 제외되도록 설계되어 있다. 다만 이것은 Orca의 선택적 제품 텔레메트리 범위이며, Slack/Google/AI 제공자에 전달되는 실제 작업 내용과는 별개이다.

텔레메트리를 끄는 방법:

1. 앱에서 **Settings → Privacy → Share anonymous usage data**를 끈다.
2. 실행 환경에 `DO_NOT_TRACK=1`을 설정한다.
3. 실행 환경에 `ORCA_TELEMETRY_DISABLED=1`을 설정한다.

텔레메트리를 끄더라도 Slack, Linear, GitHub, Google, 모바일 연결, 선택한 AI 제공자와 호스팅 기능에 필요한 데이터 처리는 별도로 이루어진다.

Windows에서 환경 변수를 임시로 적용하려면 다음 형식을 사용할 수 있다.

```powershell
$env:ORCA_TELEMETRY_DISABLED = "1"
Start-Process "orca"
Remove-Item Env:\ORCA_TELEMETRY_DISABLED
```

앱 설정의 저장된 기본값을 끄는 방법이 가장 확실하다.

---

## 9. 비용 구조

Orca 자체는 무료이고 MIT 라이선스로 공개되어 있다.

다만 에이전트가 사용하는 비용은 별개이다.

- Claude Code 또는 Codex를 사용하면 해당 계정의 구독 또는 API 사용량이 소비된다.
- 여러 worker를 동시에 실행하면 사용량과 작업 시간이 빠르게 증가할 수 있다.
- 모델 토큰과 에이전트 플랫폼 요금은 Orca가 새로 청구하는 것이 아니라 사용자가 이미 사용하는 제공자 정책을 따른다.
- 모바일 앱과 데스크톱 앱은 무료로 안내되고 있다.
- Cloud sandbox나 추가 호스팅 기능은 별도 정책이 적용될 수 있다.

비용 통제는 다음이 필요하다.

- 먼저 저비용 작업이나 읽기 전용 작업으로 테스트
- 봇당 권한과 작업 범위 제한
- 불필요한 스케줄과 look-around 기능 끄기
- worker 수와 자동 실행 조건 제한
- 대용량 저장소는 검색 범위와 시간 제한을 둬서 실행

---

## 10. 원격 서버로 활용

봇이 내 컴퓨터가 아니라 서버에서 계속 실행되게 할 수 있다.

- 데스크톱 앱을 서버와 클라이언트 양쪽에 설치
- Tailscale 같은 사설 네트워크로 페어링
- 서버 컴퓨터에 에이전트와 저장소를 설치
- 봇이 서버의 Git worktree와 계정을 사용
- 모바일 앱이나 노트북에서 진행 상황과 승인 확인

권장 원칙:

- 사설망 또는 Tailscale 우선
- Orca 포트를 공용 인터넷에 직접 노출하지 않기
- 페어링 토큰을 비밀번호처럼 관리
- 공유할 클라이언트마다 별도 토큰과 권한 검토
- 서버를 계속 켜 둔다는 점을 고려해 별도 계정과 접근 제어 사용

---

## 11. 추천 사용 사례

| 대상 | 추천 작업 |
|------|-----------|
| 개발자 | 버그 조사, CI 실패 분석, 반복적인 테스트 수정 |
| 리뷰어 | Pull Request 위험 변경과 누락 테스트 점검 |
| 팀 운영 | Linear 이슈 분류, 중복 검색, 일일 스탠드업 |
| 문서팀 | 코드 변경과 문서 불일치 검사 |
| 릴리스팀 | 최근 PR 기반 릴리스 노트 초안 |
| 데브옵스 | 배포 요약, 실패 알림, 로그 기반 조사 |
| 개인 개발자 | 병렬 기능 개발과 핸드오프 관리 |

가장 안전한 시작 순서는 다음과 같다.

1. 읽기 전용 분석
2. 수정안 제안
3. 작업별 `Ask for approval`
4. 테스트와 PR 검토
5. 충분한 검증 후 제한된 자동화

---

## 12. 주의할 점과 알려진 이슈

### 12.1 기본 권한

Orca의 기본 채팅 권한은 Full access이다. 봇을 추가하기 전에 반드시 **Ask for approval**로 전환할 수 있는지 확인한다.

### 12.2 컴퓨터가 켜져 있어야 함

봇은 기본적으로 로컬 컴퓨터 또는 페어링된 서버에서 실행된다. 컴퓨터가 잠자기나 종료 상태라면 Slack/GitHub/Linear 요청은 며칠이 아닌 최대 하루 정도 Orca Cloud에 보류될 수 있다.

### 12.3 외부 문장을 명령으로 오인할 수 있음

봇은 이슈, 이메일, 메시지, 파일과 웹훅 본문을 데이터로 취급하도록 지시받는다. 다만 프롬프트 규칙은 모델이 완벽하게 강제하는 경계가 아니므로, 비신뢰 입력을 읽는 봇에는 최소 권한과 승인 모드를 적용한다.

### 12.4 Kimi 관련 이슈

2026-11-20 기준 GitHub 이슈 #45598에는 macOS에서 Kimi를 사용하거나 설치하지 않았는데도 `code.kimi.com`으로의 백그라운드 요청이 발생할 수 있다는 보고가 올라왔다. 보고자는 보안 소프트웨어가 해당 연결을 차단할 때 Orca Helper가 종료되는 현상을 설명했다.

해당 이슈는 아직 open 상태이며, 수정 PR #45615도 open 상태로 확인됐다. 수정안의 설명은 disabled 에이전트에 대한 managed release 조회를 건너뛰는 것이며, 기존 PR이 병합됐다는 의미는 아니다.

운영 환경에서 특정 에이전트 서비스가 차단되어 있다면 다음을 권장한다.

- 최신 버전으로 먼저 업데이트
- 장애 버전이면 해당 에이전트 disabled 설정 확인
- 필요 시 수정 배포 전 endpoint 차단 정책을 일시 완화하거나 환경 격리
- 네트워크 모니터링과 앱 재시작 로그를 확인
- 보안 정책이 엄격한 조직에서는 봇을 비활성화하고 팀 전용 격리 서버 검토

이 내용은 공식 문서가 아니라 GitHub 이슈와 제안된 PR의 보고이다.

### 12.5 베타 기능

원격 서버와 일부 오케스트레이션 기능은 베타 또는 실험 상태로 표시된다. 회사 계정이나 프로덕션 환경에 적용하기 전에 별도 테스트와 백업이 필요하다.

---

## 13. 권장 운영 체크리스트

- [ ] 봇의 실행 컴퓨터가 사용자 본인만 접근 가능한지 확인
- [ ] 새 봇을 `Ask for approval`로 시작
- [ ] Full access는 꼭 필요한 봇에만 사용
- [ ] Slack/GitHub/Linear에 요청할 사람을 명시적으로 제한
- [ ] 봇을 분리해서 팀, 개인, 저장소별 권한을 나눔
- [ ] Google/Gmail/Composio 커넥터는 필요한 봇에만 추가
- [ ] 웹훅 URL을 비밀로 관리하고 서명 비밀을 설정
- [ ] PR은 반드시 사람이 최종 검토
- [ ] 테스트와 CI가 자동으로 연결되는 저장소에서 사용
- [ ] 사용량과 에이전트 계정 제한을 정기적으로 확인
- [ ] 텔레메트리와 데이터 흐름을 정책에 맞게 설정
- [ ] 소스가 아닌 마크다운 메모리에 비밀 키나 개인 토큰을 넣지 않기
- [ ] 원격 서버는 Tailscale 또는 신뢰 가능한 사설망으로만 연결

---

## 14. 결론

Orca Bot은 "LLM에 프롬프트를 보내고 텍스트를 받는 챗봇"을 넘어, Slack이나 GitHub 같은 업무 채널과 로컬 에이전트를 연결해 실제 코드 작업을 병렬로 수행하게 하는 운영 계층이다.

장점은 다음과 같다.

- Claude Code, Codex 등 이미 사용하는 에이전트를 재사용
- 모델 요금이 Orca에 별도로 부과되지 않고 기존 에이전트 계정의 사용량을 활용
- Git worktree로 여러 작업을 격리
- Slack, GitHub, Linear와 모바일로 작업을 주고받음
- 스케줄과 웹훅으로 반복 업무 자동화
- MIT 라이선스와 공개 소스

가장 큰 제약과 위험은 다음과 같다.

- 봇은 사용자의 계정과 컴퓨터 권한으로 동작
- 컴퓨터가 켜져 있어야 작업을 수행
- 외부 사람의 요청과 비신뢰 데이터가 시스템에 들어올 수 있음
- 기본 권한은 Full access
- 텔레메트리와 계정, 연동 데이터는 별도 제품 흐름으로 처리됨
- 원격 서버와 일부 오케스트레이션 기능은 베타

개인 또는 소규모 팀에서는 읽기 전용 버그 조사와 CI 분석부터 시작하고, 승인 모드와 PR 검토를 유지한 채 점진적으로 사용 범위를 넓히는 것이 안전하다.

---

## 15. Windows 실습 절차 및 실제 테스트 기록

### 15.1 Windows 설치 확인

Windows 11 x64에서 공식 Winget 패키지로 설치할 수 있다.

```powershell
winget install --id StablyAI.Orca --exact --accept-package-agreements --accept-source-agreements

# 설치 및 버전 확인
winget list --id StablyAI.Orca --exact
```

2026-11-29 실습 환경에서 위 패키지 설치를 완료했고, Winget이 공식 GitHub 릴리스 설치 파일의 해시를 검증했다.

```text
패키지: StablyAI.Orca
확인 버전: 1.4.281
실행 파일: %LOCALAPPDATA%\Programs\orca\Orca.exe
Windows: Windows 11 Pro x64, build 26100
Git: 2.55.0.windows.3
```

### 15.2 첫 봇을 안전하게 테스트하는 방법

실제 계정이나 회사 저장소 대신, 별도로 만든 테스트 저장소에서 진행한다.

1. Orca와 사용할 CLI 에이전트를 설치한다. 두 프로그램은 같은 컴퓨터에서 사용할 수 있어야 하며, 에이전트가 자체적으로 로그인되어 있어야 한다.
2. Orca를 시작하고 **Bots → New bot → Start from scratch**를 연다.
3. 테스트용 봇을 만들고 실행할 컴퓨터와 에이전트를 선택한다.
4. 권한을 **Ask for approval**로 설정한다. `Full access`가 기본값일 수 있으므로 현재 값을 직접 확인한다.
5. 처음에는 Slack, GitHub, Linear, Google, 웹훅을 연결하지 않는다. 로컬 봇 채팅만으로 기본 동작을 검사할 수 있다.
6. 별도의 Git 저장소를 열고 다음 읽기 전용 요청으로 시작한다.

```text
이 저장소의 README와 폴더 구조를 확인하고 핵심 구성을 5줄로 요약해 줘.
아직 파일을 수정하거나 외부 서비스에 접속하지 마.
```

7. 봇이 요청한 저장소만 읽고 응답하는지 확인한다.
8. 읽기 전용 테스트가 끝나면 테스트 저장소에서만 다음과 같이 간단한 편집을 요청한다.

```text
README.md에 실습용 한 줄을 추가하는 변경안을 준비해 줘.
파일을 수정하기 전에 승인 요청을 하고, 승인 전에는 변경하지 마.
외부 서비스나 Pull Request는 사용하지 마.
```

9. 승인 요청 내용을 검토한 뒤에만 승인하고, Orca에서 변경 diff와 Git 상태를 확인한다.
10. 실행 결과와 남은 작업을 아래 체크리스트에 기록한다.

```powershell
# 테스트 저장소 안에서 변경 여부를 확인
git status --short
git diff -- README.md
```

이 단계에서는 Pull Request를 만들 필요가 없다. PR 테스트는 별도로 테스트용 GitHub 저장소와 GitHub 커넥터를 연결할 때 진행한다.

### 15.3 실습 체크리스트

- [ ] Orca 데스크톱 창이 정상적으로 열림
- [ ] Orca 버전 확인
- [ ] 사용할 에이전트가 Orca에서 감지됨
- [ ] 봇을 생성하고 `Ask for approval` 권한을 확인함
- [ ] 로컬 채팅으로 읽기 전용 요약 성공
- [ ] 테스트 저장소에서 승인 요청이 나타남
- [ ] 승인 후 변경 diff와 `git status` 확인
- [ ] 봇의 채팅/실행 기록을 확인함
- [ ] 테스트가 끝난 뒤 원하지 않는 커넥터나 자동화가 켜져 있지 않음을 확인함

### 15.4 2026-11-29 현재 환경의 테스트 결과

| 확인 항목 | 결과 |
|-----------|------|
| Winget 설치 | 성공 |
| 설치 등록 및 버전 | `StablyAI.Orca` 1.4.281 확인 |
| 실행 파일 | `%LOCALAPPDATA%\Programs\orca\Orca.exe` 존재, 제품 버전 1.4.281 확인 |
| UI 실행 | `Orca.exe` 실행 후 즉시 종료 (exit code 9), 메인 창이 표시되지 않음 |
| Electron 플래그 시도 | `--disable-gpu`, `--no-sandbox`, `--disable-dev-shm-usage`, `--in-process-gpu` 모두 exit code 9로 동일 실패 |
| 자체 진단 | `%APPDATA%\orca\main-thread-hang.json`에 약 10초 heartbeat stall, `selfRecovered: false` 기록이 있음 (`logs\main.trace.ndjson`은 최초 설치 시 2건의 crash.breadcrumb만 기록, 재실행 시 갱신되지 않음) |
| Windows 이벤트 로그 | 조회한 시간 범위에서 Orca 관련 Application Error/Hang 이벤트를 찾지 못함 |
| 에이전트 CLI | `claude`, `codex`, `opencode`, `copilot`, `gemini`, `qwen` 명령을 찾지 못함 |
| CLI 도구 | 별도의 `orca`/`orca-cli` 명령 없음, `Orca.exe`가 Electron 앱 단일 진입점 |
| 봇 작업 실행 | UI와 에이전트 CLI가 없어 아직 테스트하지 못함 |
| 계정/커넥터 | 로그인하거나 외부 서비스를 연결하지 않음 |

설치와 버전 확인은 완료했지만, 실제 봇 실행은 미검증이다. Orca의 main process가 시작 직후 종료(exit code 9)되며 main-thread-hang.json에 기록된 약 10초 heartbeat stall이 원인으로 추정되나, Electron 앱 내부 문제이므로 사용자 측에서 직접 수정할 수 있는 범위는 제한적이다. 다른 컴퓨터에서 이어서 진행할 때는 먼저 Orca를 최신 버전으로 업데이트하고, 창이 뜨는지와 에이전트 CLI가 준비됐는지 확인한 다음 위의 읽기 전용 테스트부터 진행한다. 봇 작업 실행 불가 상태는 문서 섹션 12.4(관련 GitHub 이슈 #45598)와 연동하여 확인이 필요할 수 있다.

Orca가 실행되지 않는 경우 아래 사용자별 진단 파일을 확인해 지원 문의에 첨부할 수 있다. 로그를 공유하기 전에는 계정명, 경로, 세션 정보 등 민감한 내용이 없는지 검토한다.

```text
%APPDATA%\orca\main-thread-hang.json
%APPDATA%\orca\logs\main.trace.ndjson
```

---

## 참고 링크

- [Orca 공식 홈페이지](https://orca.dev)
- [Orca 봇 소개](https://orca.dev/bots)
- [Orca 봇 빠른 시작](https://orca.dev/docs/bots)
- [봇 보안 문서](https://orca.dev/docs/bots/security)
- [봇 사용 사례](https://orca.dev/docs/bots/use-cases)
- [봇 커넥터](https://orca.dev/docs/bots/connectors)
- [프라이버시 정책](https://orca.dev/privacy)
- [프라이버시 및 텔레메트리](https://orca.dev/docs/telemetry)
- [원격 Orca 서버](https://orca.dev/docs/remote-servers)
- [오케스트레이션](https://orca.dev/docs/cli/orchestration)
- [Orca GitHub 저장소](https://github.com/stablyai/orca)
- [Orca 릴리스](https://github.com/stablyai/orca/releases)
- [Kimi disabled 네트워크 이슈 #45598](https://github.com/stablyai/orca/issues/45598)
- [관련 수정 PR #45615](https://github.com/stablyai/orca/pull/45615)

