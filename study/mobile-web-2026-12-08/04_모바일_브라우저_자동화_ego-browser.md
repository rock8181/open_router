# 04. 모바일 브라우저 자동화 (ego-browser)

## 개요

2026-12-08 모바일 전수 감사에서 ego-browser(ego lite)로 문서 뷰어·리더·모달·실습 페이지를 390px/360px 에뮬레이션에서 점검했다. 이 문서는 그때 사용한 실행 방식과 API 패턴을 정리한다. 브라우저 조작은 모두 `C:/Users/rock8/ego/mobile-audit-20261208-1350/`에 둔 round-01 ~ round-19 `.mjs` 스크립트로 수행했다.

## 1. ego-browser / ego lite란

ego-browser는 ego lite 브라우저를 CLI에서 제어하는 도구다. `ego-browser nodejs -e <script>` 형태로 내장 Node.js 런타임에 스크립트를 넘기면, 스크립트 안에서 TaskSpace와 Page 객체를 통해 실제 브라우저를 조작한다. 이번 세션 환경은 Windows PowerShell 5.1이었다.

## 2. 실행 형태: PowerShell에서는 .mjs 파일로

PowerShell에는 bash의 heredoc(`<<'EOF'`)이 없고, `-e`에 여러 줄 스크립트를 넣으면 PS 5.1이 쌍따옴표를 제거·변형해 스크립트가 깨진다. 그래서 UTF-8 `.mjs` 파일을 먼저 작성하고, 한 줄짜리 `-e`로 그 파일을 import했다.

```powershell
ego-browser nodejs -e "await import('file:///C:/Users/rock8/ego/mobile-audit-20261208-1350/round-01.mjs')"
```

`-e` 안에는 다중행 스크립트나 쌍따옴표가 들어간 코드를 넣지 않는다. 스크립트 본문은 항상 파일에 둔다.

## 3. TaskSpace와 Page 모델

스크립트는 `taskSpace(name)`로 공간을 얻고, 그 안의 탭을 `task.page("p1")`로 잡는다.

```js
const task = await taskSpace("mobile audit 20261208");
const page = task.page("p1");
```

이미 만든 공간은 이름 대신 숫자 id로 재사용할 수 있다 (`const task = await taskSpace(2);`, round-02). 실행마다 프로세스가 새로 뜨므로 변수·함수 상태는 유지되지 않지만, TaskSpace와 탭은 세션 사이에 유지된다. 그래서 round-05의 `applyMobile()` 같은 헬퍼 함수도 매 스크립트에 다시 정의해야 한다.

## 4. 모바일 에뮬레이션

CDP로 기기 크기와 터치를 지정한다.

```js
await page.cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true, screenWidth: 390, screenHeight: 844 });
await page.cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
```

가장 중요한 점: 에뮬레이션은 스크립트 실행마다 초기화된다. 공간/탭을 재사용하더라도 매 실행 시작에 다시 적용해야 한다. 이번 세션에서 재적용을 빠뜨렸을 때 `innerWidth`가 1046으로 측정되어 모바일이 아닌 데스크톱 레이아웃을 검사할 뻔했다. 그래서 round-05 이후 스크립트는 시작 부분에서 `applyMobile()`을 호출한다. 폭만 바꾸는 경우도 같은 함수에 인자로 처리했다 (`applyMobile(360)`, round-09).

```js
async function applyMobile(width = 390) {
  await page.cdp("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 3, mobile: true, screenWidth: width, screenHeight: 844 });
  await page.cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
}
```

## 5. 콘솔 오류 수집

오류는 navigation 전에 `Page.addScriptToEvaluateOnNewDocument`로 수집기를 주입해 모은다. 이 스크립트는 이후 로드되는 모든 문서에서 가장 먼저 실행된다.

```js
await page.cdp("Page.addScriptToEvaluateOnNewDocument", {
  source: `window.__errs = [];
    window.addEventListener('error', (e) => window.__errs.push('error: ' + e.message));
    window.addEventListener('unhandledrejection', (e) => window.__errs.push('rejection: ' + String(e.reason)));
    const origErr = console.error;
    console.error = (...a) => { window.__errs.push('console.error: ' + a.map(String).join(' ')); origErr.apply(console, a); };`,
});
await page.goto("http://localhost:3000/index.html?root=study");
```

이후 `page.evaluate(() => window.__errs)`로 페이지별 오류를 회수했다 (round-08의 gortex 검사 등). 주입이 goto보다 먼저여야 첫 로드의 오류도 잡힌다.

## 6. 스크린샷

`page.screenshot({ path })`에 절대 경로를 포워드 슬래시로 넘긴다.

```js
const shot = await page.screenshot({ path: "C:/Users/rock8/ego/mobile-audit-20261208-1350/01-list-390.png" });
```

백슬래시 경로는 이스케이프 문제를 일으키므로 쓰지 않았다. 파일명은 `01-list-390.png`처럼 회차-화면-폭 순서로 두어 나중에 찾기 쉽게 했다.

## 7. 검증 패턴

스냅샷 문자열을 비교하는 대신, `page.evaluate`로 수치를 측정해 판정했다.

- 가로 오버플로: `document.documentElement.scrollWidth > window.innerWidth + 1`
- 카드 내부 요소 겹침: 자식 rect의 `bottom`이 다음 자식의 `top + 2`보다 크면 겹침 (round-19)
- 특정 좌표에 실제로 보이는 요소: `document.elementsFromPoint(240, y)` (round-17)

클릭·검색·필터 같은 동작 후에는 `page.waitForTimeout(ms)`로 렌더링을 기다린 뒤 다시 측정했다. 예를 들어 ToC 클릭은 900ms 대기 후 `scrollY` 변화와 active 항목으로 확인했다 (round-02, round-08).

```js
await page.click("css:#docsGrid .doc-card:not(.skeleton) >> nth=0");
await page.waitForSelector("#readerContent h1, #readerContent h2", { timeout: 30000 });
await page.waitForTimeout(600);
```

셀렉터는 CSS에 `>> nth=0`을 붙여 첫 요소를 지정한다. 작업이 끝나면 공간을 정리한다.

```js
const spaces = await listTaskSpaces();
for (const s of spaces) {
  if (/mobile audit 20261208/.test(s.name) && s.ownership === "agent") {
    const task = await taskSpace(s.id);
    await task.finish({ keep: [] });
  }
}
```

`keep: []`로 유지할 탭 없이 공간을 정리한다.

## 8. 주의할 점

- `window.innerWidth`와 `document.documentElement.clientWidth`는 다르다. 세로 스크롤바가 있으면 innerWidth가 더 크다. 오버플로 판정 기준을 스크립트마다 하나로 통일해야 한다.
- `mobile: true`에서는 레이아웃 뷰포트와 visual viewport가 다를 수 있으므로 `window.visualViewport`의 `width`/`height`/`scale`도 함께 확인한다.
- 에뮬레이션 재적용을 잊으면 폭이 데스크톱 값(1046 등)으로 측정된다. 측정 결과의 `innerWidth`를 항상 출력해 기대값 390/360과 비교한다.
- `waitForSelector`는 요소가 없을 수 있는 경우 `.catch(() => {})`로 감싸 스크립트 중단을 막았다 (round-01).
