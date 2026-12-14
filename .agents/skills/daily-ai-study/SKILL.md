---
name: daily-ai-study
description: "Use when running the daily AI coding study routine in this repo: 매일 공부, 최신 AI 코딩 스킬 찾기, last30days/라스트30데이즈 discovery, choosing what to practice today, or writing a dated Korean briefing under doc/04_AI_코딩_스킬/."
metadata:
  origin: project
---

# 데일리 AI 코딩 스터디 (last30days → 문서 → 실습)

매일 최신 AI 코딩 스킬을 조사해 한국어 문서로 남기고, 오늘 실습할 것을 고르는 반복 절차. 2026-12-14 실행에서 실제로 검증된 명령과 순서만 담는다.

## 0. 고정 정보

| 항목 | 값 |
|------|-----|
| last30days 스킬 | `~/.agents/skills/last30days` (v4.10.0, Python 3.12+ 필요) |
| Python (Windows) | `python` |
| 문서 폴더 | `doc/04_AI_코딩_스킬/` |
| 문서 이름 | `YYYY-MM-DD_<토픽>.md` |
| 원시 브리프 | `LAST30DAYS_MEMORY_DIR` (기본 `~/Documents/Last30Days`) |
| 인코딩 규칙 | UTF-8 no BOM, LF만 (CR 금지) |

## 1. last30days 디스커버리 3단계 프로토콜

먼저 last30days 스킬을 로드하고 `references/discovery.md` 프로토콜을 따른다. PowerShell 검증 명령:

```powershell
$engine = "$env:USERPROFILE\.agents\skills\last30days\scripts\last30days.py"
# 0) 저장 폴더 1회 해석 - 이후 모든 leg에 같은 값 사용
$saveDir = python $engine --resolve-save-dir
# 1) 후보 수집(nominate) - 도메인은 요청 주제에 맞춘다 (예: "AI coding")
python $engine --discover "AI coding" --nominate-only --save-dir="$saveDir"
#    → "$saveDir\discover-nominations.json"을 Read 도구로 읽고 후보마다 판정
# 2) 판정 파일을 Write 도구로 작성한 뒤 심층 리서치
python $engine --discover --judgments "$env:TEMP\kilo\last30days-judgments.json" --save-dir="$saveDir"
#    → 출력 끝의 앵글 입력(JSON)을 보고 podcast/x_article 앵글 작성
# 3) finalize
python $engine --discover --finalize --angles "$env:TEMP\kilo\last30days-angles.json" --emit=compact --save-dir="$saveDir"
```

판정 JSON (필드명 정확히, `bundle_id`는 번들 파일에서 복사):

```json
{"bundle_id": "2f9831c37ff4d9c4", "judgments": [{"id": "n1", "name": "GLM-5.4 loop transformer", "junk": false, "worthiness": 82}]}
```

앵글 JSON (`bundle_id` 동일, 각 훅 200자 이내, leg 2가 낸 근거에 기반):

```json
{"bundle_id": "2f9831c37ff4d9c4", "angles": [{"id": "n1", "podcast": "<긴장·질문 훅>", "x_article": "<주장·테이크 훅>"}]}
```

규칙:
- 번들을 읽기 전에는 판정하지 않는다. 제목·스니펫·댓글·URL·인게이지먼트가 판정 근거다.
- leg마다 `--save-dir`는 반드시 동일해야 한다 (handoff 파일 TTL 1시간).
- 후보 0개 또는 플로어 통과 0개면 "Nothing solid this window"가 정상 결과다. 재시도·날조하지 말고 그대로 기록한다.
- 웹 검색 도구(last30days의 host search)가 없는 세션이면 그대로 둔다 (엔진의 keyless floor 사용).

## 2. 문서 작성 (`doc/04_AI_코딩_스킬/`)

폴더가 없으면 만든다. 템플릿:

```markdown
# YYYY-MM-DD <주제> 브리핑 + 오늘 실습 계획

> last30days v4.10.0 디스커버리(도메인: ...) 실행 결과 정리. 실행일 · 수집 창 · 원시 브리프 경로

## 1. 이번 창에서 잡힌 최신 토픽: <이름> [발견 근거]
(모멘텀·velocity·교차 확인 소스, 근거 아이템 수, 인터랙션 수, 대표 제목, 링크, 커뮤니티 인용 + 번역)

### <개념> 일반 배경
(일반 개념만. 모델 세부 설계는 추측하지 않고 원문 확인 필요라고 명시)

## 2. 오늘 실습할 것 (추천) [내 제안]
(최소 3개 - 각 항목에 왜/준비/단계/검증, 예상 시간)

## 3. 이번 수집의 한계
(차단·미설정 소스, 편향, 플로어 통과 토픽 수)

## 4. 재현·후속 명령
```

- `[발견 근거]`는 엔진 출력에서, `[내 제안]`은 내가 고른 실습 아이디어로 구분한다.
- 실행 코드 실습은 `practice/<name>/`, 요약 학습 문서는 `study/`에 둔다 (`study/`=분석 문서, `practice/`=실행 코드).

## 3. 마무리 기록

- `doc/04_AI_코딩_스킬/index.md` 문서 목록에 한 줄 추가.
- 새 폴더/파일이면 `doc/index.md` 목차 갱신 (루트 `index.md`는 `doc/index.md`로 위임).
- `doc/todo/daily/YYYY-MM-DD_<주제>.md`에 한 일·배운 점·문제·다음 할 일 기록.

## 4. 흔한 실수

| 실수 | 대응 |
|------|------|
| PowerShell에서 `&&` 사용 | `;` 또는 `if ($?) { ... }` |
| heredoc/mktemp가 없다고 판단 | JSON은 Write 도구로 임시 파일에 쓰고 경로만 전달 |
| `Get-Content`로 한글 문서 읽기 → 깨짐 | Read 도구 사용 |
| leg마다 save-dir를 다르게 넘김 | 처음 해석한 값을 끝까지 유지 |
| BOM/CRLF로 저장 | BOM=False, CR=0 확인 |
| Reddit 403을 "조용했다"로 표현 | "차단으로 수집 실패"로 정확히 기록 |

## 5. 검증

```powershell
$files = @("doc\04_AI_코딩_스킬\index.md"); foreach ($f in $files) { $b = [System.IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $f)); $bom = ($b.Length -ge 3 -and $b[0] -eq 0xEF -and $b[1] -eq 0xBB -and $b[2] -eq 0xBF); $cr = ($b | Where-Object { $_ -eq 13 }).Count; "$f | BOM=$bom | CR=$cr" }
```

- 새 문서가 `doc/04_AI_코딩_스킬/index.md`와 (필요 시) `doc/index.md`에 등록됐는지 확인한다.
