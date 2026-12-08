# 06. 테스트 전략: node:test + 의존성 주입 + E2E 스크립트

- 학습일: 2026-12-09
- 방법: 직접 작성·실행 (`ai-trends-server/test/`, `scripts/e2e.js`)
- 상태: 완료

## 구조

```text
test/
  health.test.js    # 앱 부팅 + /api/health
  store.test.js     # 저장소: 정규화, 중복, 동시성, 보존 정책
  sources.test.js   # 파서 fixture 테스트 + fetch mock
  collector.test.js # 소스 격리, 동시 실행 가드, 미설정 skip
  api.test.js       # HTTP 계약: 목록/상세/400/404/요약/레이트리밋/보안헤더
scripts/e2e.js      # 실제 서버를 임시 포트에 띄워 전체 흐름 검증
```

`node --test` 하나로 전체 실행 (`npm test`). 외부 라이브러리 없음.

## 원칙 1: 의존성 주입으로 네트워크 없이 테스트

`createApp(options)`가 store/sources/llm/rateLimit을 주입받는다.

```js
const app = createApp({ store: seedStore(), sources: [], llm: { isConfigured: () => false } });
const server = app.listen(0, '127.0.0.1');   // 임시 포트
const base = `http://127.0.0.1:${server.address().port}`;
```

서버를 실제로 띄우고 내장 `fetch`로 호출하므로 supertest 없이도 HTTP 계약을 검증한다.

## 원칙 2: 순수 파서는 fixture로

네트워크 응답 문자열을 fixture로 고정해 파서만 테스트한다.

```js
test('parseRss parses RSS items with CDATA and decodes entities', () => {
  const items = parseRss(RSS_FIXTURE, { source: 'nvidia' });
  assert.strictEqual(items[0].title, 'NVIDIA, 새 AI 칩 공개');
  assert.strictEqual(items[1].summary, '설명 & 요약');
});
```

## 원칙 3: fetch는 주입해서 mock

```js
const fetchImpl = async (url) => {
  if (String(url).includes('bad')) throw new Error('network down');
  return { ok: true, text: async () => RSS_FIXTURE };
};
const items = await rssSource.fetchItems({ feeds, fetchImpl });
assert.ok(items.every(i => i.source === 'good'));   // 실패 피드가 나머지를 막지 않음
```

타임아웃도 mock으로 검증: `assert.ok(captured.signal instanceof AbortSignal)`.

## 원칙 4: RED → GREEN

예: 보안 헤더 추가 시 먼저 실패하는 테스트를 쓰고,

```text
✖ sets security headers → CSP 헤더 없음
```

구현 후:

```text
✔ sets security headers (3ms)
ℹ pass 27 ℹ fail 0
```

## 원칙 5: 계약이 바뀌면 테스트를 계약에 맞춘다 (구현을 테스트에 맞추지 않는다)

`upsertMany` 반환값에 `pruned`가 추가되자 기존 deepStrictEqual이 깨졌다.
→ 반환 계약을 `{ saved, skipped, pruned }`로 통일하고 테스트 기대값을 갱신.
→ 날짜는 "파서는 원본 문자열, ISO 정규화는 store"라는 계층 계약을 정하고 테스트를 그에 맞춤 (Ruling).

## E2E 스크립트

`npm run e2e`는 임시 저장소 + stub 소스로 서버를 띄워 10개 항목을 PASS/FAIL로 출력하고 실패 시 exit 1:

```text
PASS  GET /api/health 200
PASS  POST /api/collect 200 + 저장 + 중복 없음
PASS  정적 자산 200 (index/app/style/manifest/sw/status)
...
10/10 통과
```

CI에서도 그대로 쓸 수 있는 형태 (`process.exit(failed ? 1 : 0)`).

## 최종 결과

- 단위/통합: **27/27 통과**
- E2E: **10/10 통과**

## 관련 문서

- [03. JSON 저장소와 동시성](03_JSON_저장소_동시성_설계.md)
- [07. ego-browser 실검증](07_ego_browser_실검증.md)
