# 07. ego-browser로 실제 브라우저 검증하기

- 학습일: 2026-12-09
- 방법: ego-browser 스킬 로드 후 실검증 (데스크톱 + 모바일 390px)
- 상태: 완료

## 기본 사용법

```powershell
ego-browser skill        # 설치된 버전의 사용 가이드 출력 (항상 먼저)
```

PowerShell에는 heredoc이 없으므로 **.mjs 스크립트 파일**을 만들고 한 줄 진입점으로 실행한다.

```powershell
ego-browser nodejs -e "await import('file:///C:/Users/rock8/AppData/Local/Temp/kilo/ego-verify/round-05.mjs')"
```

> Windows PowerShell 5.1은 네이티브 프로그램 인자에서 큰따옴표를 제거하므로 `-e`에 여러 줄/큰따옴표 스크립트를 직접 넣으면 안 된다. 파일로 실행하는 것이 정답.

## 스크립트 패턴

```js
const task = await taskSpace("AI trends hub verification"); // 새 목표 = 새 공간
const page = task.page("p1");
await page.goto("http://127.0.0.1:5001/");
await page.waitForSelector(".card", { state: "visible", timeout: 20000 });

// 페이지 내부 값은 evaluate로만 (Node 변수 접근 불가)
const info = await page.evaluate(() => ({
  cards: document.querySelectorAll(".card").length,
  meta: document.getElementById("meta").textContent
}));

// 상호작용 + 결과 대기
await page.fill("#searchInput", "arxiv");
await page.waitForFunction(() => document.getElementById("meta").textContent.includes("검색"), undefined, { timeout: 15000 });

// 스크린샷은 절대 경로, 슬래시 사용
const shot = await page.screenshot({ path: "C:/Users/rock8/AppData/Local/Temp/kilo/ego-verify/round2.png" });
console.log(JSON.stringify({ info, shot }, null, 2));
```

- 여러 라운드에 걸쳐 작업할 때는 `taskSpace(spaceId)`로 **같은 공간을 재사용**한다 (매번 새 공간 금지).
- 마지막 라운드에서 `await task.finish({ keep: [] });`로 공간을 닫는다.
- 셀렉터는 스냅샷 ref(`@21`) 또는 `css=`, `loc=role:`, `text=`, `xpath=` 지원. 같은 요소가 여러 개면 `css:...#tagChips .chip >> nth=1`처럼 특정한다.

## 모바일 뷰포트 검증 (CDP 에뮬레이션)

`setViewport` API가 없으므로 page 수준 CDP를 쓴다.

```js
await page.cdp("Emulation.setDeviceMetricsOverride", {
  width: 390, height: 844, deviceScaleFactor: 3, mobile: true
});
const layout = await page.evaluate(() => ({
  viewport: document.documentElement.clientWidth,
  overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
}));
await page.cdp("Emulation.clearDeviceMetricsOverride");
```

## 이번 세션 결과

- 카드 렌더(20개), 검색("arxiv" → 21건), 태그 칩 필터, 다크 모드 전환, 읽음/북마크(localStorage), AI 요약 503 토스트, 상태 페이지, 서비스워커 등록 확인
- 모바일 390px: 수정 전 오버플로 → 수정 후 `overflow: false` (대시보드·상태 페이지 모두)
- 스크린샷을 read 도구로 열어 시각 확인 (카드/필터/다크 모드 실제 렌더)

## 배운 점

- "실제 배포 환경에서 실제 브라우저로 검증"이 API 테스트로는 못 잡는 렌더/레이아웃 문제를 잡는다.
- 관찰은 싸게: snapshot(의미) 또는 screenshot(시각) 중 필요한 하나만, 행동은 한 스크립트에 묶어서 한다.
- 실패한 라운드는 새 공간을 만들지 말고 같은 공간에서 복구한다.

## 관련 문서

- [05. PWA와 모바일 퍼스트 UI](05_PWA와_모바일_퍼스트_UI.md)
- [08. 디버깅 사례 4건](08_디버깅_사례_4건.md)
