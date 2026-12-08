# 03. JSON 저장소 설계: 중복 제거 · 원자적 쓰기 · 동시성

- 학습일: 2026-12-09
- 방법: 직접 구현 + 단위 테스트 (`ai-trends-server/src/store.js`, `test/store.test.js`)
- 상태: 완료

## 1) URL 정규화로 중복 제거

같은 기사가 `http/https`, 트래킹 파라미터, 후행 슬래시 차이로 여러 번 저장되는 문제를 막는다.

```js
function normalizeUrl(raw) {
  const url = new URL(String(raw).trim());
  url.hash = '';
  url.hostname = url.hostname.toLowerCase();
  if (url.protocol === 'http:') url.protocol = 'https:';   // 동일 자원으로 취급
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAMS.has(key.toLowerCase())) url.searchParams.delete(key); // utm_*, gclid, ref...
  }
  url.searchParams.sort();                                 // 파라미터 순서 무시
  url.pathname = url.pathname.replace(/\/+$/, '');          // 후행 슬래시 제거
  return url.toString().replace(/\/$/, '');
}

const makeId = (url) => crypto.createHash('sha1').update(normalizeUrl(url)).digest('hex');
```

주의: 정규화 결과는 **식별용**이다. 저장하는 `url`은 원본을 유지한다 (정규화 URL로 링크를 바꾸면 깨질 수 있음).

## 2) 원자적 쓰기 + 쓰기 직렬화

`fs.writeFile` 중 크래시가 나면 반쯤 쓰인 JSON이 남는다. tmp 파일에 쓰고 rename(원자적)한다.

```js
function atomicWrite(filePath, content) {
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, filePath);   // 같은 볼륨 내 rename은 원자적
}
```

동시에 여러 `upsertMany`가 호출되면(수동 수집 + cron) 쓰기가 겹칠 수 있으므로 Promise 체인으로 직렬화한다.

```js
let writeChain = Promise.resolve();
function persist() {
  const content = snapshot();            // 호출 시점의 메모리 상태 캡처
  writeChain = writeChain.then(() => atomicWrite(filePath, content)).catch(...);
  return writeChain;
}
```

메모리 상태는 JS 단일 스레드라 안전하고, 파일 쓰기만 직렬화하면 된다.

## 3) 보존 정책

`MAX_ITEMS`(기본 5000)를 넘으면 `publishedAt` 기준 오래된 것부터 정리한다.

```js
if (saved && items.length > maxItems) {
  const kept = items.slice()
    .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))
    .slice(0, maxItems);
  pruned = items.length - kept.length;
  const keptIds = new Set(kept.map(i => i.id));
  items = items.filter(i => keptIds.has(i.id));
}
```

## 4) 검증한 것 (테스트)

- `http://example.com/post/` 와 `https://example.com/post?utm_source=hn` → 같은 id
- 같은 배치 내 중복 2건 → `saved 1, skipped 1`
- 3개 upsert를 `Promise.all`로 동시 실행 → 파일에 3건 모두 보존
- `maxItems: 2`에서 3건째 저장 → `pruned 1`, 최신 2건만 남음

## 배운 점

- 단일 프로세스 서버라면 "메모리 캐시 + 직렬 파일 쓰기 + 원자적 rename"으로 충분하다.
- 여러 프로세스가 같은 파일을 쓴다면 이 방식은 부족하다 → 파일 잠금이나 SQLite로 가야 한다.
- 동시성 테스트는 "정말 동시에" 실행해야 의미가 있다 (`Promise.all`).

## 관련 문서

- [02. AI 뉴스 수집 파이프라인](02_AI_뉴스_수집_파이프라인.md)
- [06. 테스트 전략](06_테스트_전략_node_test.md)
- 코드: [`ai-trends-server/src/store.js`](../../ai-trends-server/src/store.js)
