# 05. ego-browser 브라우저 자동화

- 학습일: 2026-12-05
- 방법: GitHub Actions 로그 수집·아티팩트 다운로드에 실전 사용
- 상태: 완료

---

## 1. ego-browser란 무엇인가

사용자의 실제 브라우저(Ego Lite)를 에이전트가 제어하는 도구. 일반 헤드리스 자동화와 달리:

- **사용자 로그인 세션을 그대로 쓴다** (쿠키 공유)
- 사용자가 화면을 보고 있어 모든 동작이 투명하다
- 권한 프롬프트·로그인 같은 수동 작업은 `handOff()`로 사용자에게 넘긴다

## 2. 시작하는 법

```bash
ego-browser skill   # 설치된 버전에 맞는 사용법 출력 — 항상 먼저 실행
```

PowerShell에서는 heredoc이 없으므로 **`.mjs` 파일로 작성**해 실행한다:

```powershell
ego-browser nodejs -e "await import('file:///C:/Users/<name>/ego/task.mjs')"
```

주의사항:
- 각 실행은 새 Node 프로세스 → 변수는 사라지고 TaskSpace만 유지
- 라운드마다 새 파일(`round-01.mjs`, `round-02.mjs`...) — 이전 파일을 편집하면 옛 단계가 재실행된다
- 파일은 UTF-8로 작성 (PowerShell `>` 리다이렉트는 5.1에서 인코딩 깨짐)

## 3. TaskSpace 라이프사이클

```js
// 목표당 하나의 공간. 재개 시 기존 공간 재사용.
const entry = (await listTaskSpaces()).find((s) => s.id === SPACE_ID);
const task = !entry
  ? await taskSpace("목표 이름")
  : entry.ownership === "user" ? await claimTaskSpace(SPACE_ID)
  : entry.ownership === "agentDelegatedToUser" ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);

const page = (await task.pages())[0] ?? (await task.newPage());
```

작업이 끝나면:
```js
await task.finish({ keep: [] });   // 기본: 공간 닫기
// 예외적으로 결과 페이지를 남길 때만 keep: ["p1"]
```

## 4. 실전 사례 1 — GitHub Actions 로그 읽기

로그 API는 인증이 필요하지만(401), **공개 저장소의 웹 로그 페이지는 로그인 없이 볼 수 있다**.

```js
await page.goto("https://github.com/owner/repo/actions/runs/<id>/job/<jobId>");
await page.waitForLoadState("load", { timeout: 20000 }).catch(() => {});

// 실패한 스텝 버튼 클릭 → 로그 펼침
await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")]
    .find((b) => b.textContent?.includes("Build Android APK"));
  if (btn) btn.click();
});
await page.waitForTimeout(2500);

// 로그 라인 추출 — GitHub의 실제 클래스는 [class*='log-line']
const lines = await page.evaluate(() =>
  [...document.querySelectorAll("[class*='log-line']")]
    .map((n) => n.textContent?.trim())
    .filter(Boolean)
    .map((t) => t.replace(/\s+/g, " "))
);
```

팁:
- `snapshot()`은 의미 구조(레프트 `@46` 등)를, `evaluate()`는 대량 텍스트 추출에 쓴다
- 로그가 길면 `lines.slice(-90)`처럼 **끝부분**을 읽어야 한다 — 에러는 마지막에 있다
- 첫 추출이 빈 배열이면 `document.body.innerText`로 대략 확인 후 셀렉터를 고친다

## 5. 실전 사례 2 — 아티팩트 다운로드 (401 우회)

```js
// API 직접 다운로드는 401:
// https://api.github.com/.../artifacts/15942589530/zip  → 401 Unauthorized

// 브라우저 세션(로그인 쿠키)으로 웹 UI 경로 다운로드 → 200
const result = await page.fetch(
  "https://github.com/owner/repo/actions/runs/<id>/artifacts/15942589530",
  { saveAs: "C:/work/.../apk.zip", timeout: 120000 },
);
// → ok: true, status: 200, Azure blob 서명 URL로 리다이렉트됨
```

`page.fetch`는 **그 페이지의 쿠키·CORS를 그대로 쓴다**. 로그인이 필요한 리소스는 사용자 브라우저 세션이 있으면 된다. 세션이 없으면 `await task.handOff()`로 사용자에게 로그인을 요청한 뒤 `takeOverTaskSpace`로 재개한다.

## 6. 이번 세션에서 쓴 전체 흐름

```
1. ego-browser skill          → 사용법 확인
2. taskSpace 생성             → round-01: 실패 job 페이지 열기
3. snapshot으로 구조 파악      → 실패 스텝 버튼 ref 발견
4. click + log-line 추출      → "sdkmanager: command not found" 확보
5. (코드 수정, 푸시, 재실행)    → 반복
6. 200 로그 라인 → tail 90    → "invalid value ... [possible values]" 확보
7. 성공 후 요약 페이지         → 아티팩트 링크 발견
8. page.fetch + saveAs        → 32.8MB zip 다운로드
9. task.finish({ keep: [] })  → 정리
```

## 7. 언제 ego-browser를 쓰고 언제 쓰지 말까

| 상황 | 도구 |
|------|------|
| 로그인 세션이 필요한 다운로드/조회 | ego-browser |
| 캔버스/좌표 조작이 필요한 UI | ego-browser (screenshot + mouse) |
| 공개 API 조회 | 그냥 curl/webfetch |
| 로컬 파일 시스템 대량 처리 | Node 스크립트 (bash) |
| 사용자가 봐야 하는 결과 화면 | ego-browser + `finish({ keep })` |

---

## 스스로 점검 질문

1. `page.fetch`와 Node의 `fetch`는 쿠키 처리에서 어떻게 다른가?
2. TaskSpace를 재개할 때 ownership별로 어떤 메서드를 써야 하는가?
3. 로그 추출 셀렉터가 빈 결과를 줄 때 디버깅 순서는?
