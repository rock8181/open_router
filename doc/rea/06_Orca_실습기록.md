# Orca 설치본 REA 실습 기록

조사 기준: 2026-11-29

## 1. 대상

- 제품: Orca 1.4.281
- 실행 파일:
  - `C:\Users\rock8\AppData\Local\Programs\orca\Orca.exe`
- ASAR:
  - `C:\Users\rock8\AppData\Local\Programs\orca\resources\app.asar`
- 실행 파일 SHA-256:
  - `32935ea85028870cb20f39ecd392a07ec6aedf3a3b71310942b34617ae06e6e9`
- ASAR SHA-256:
  - `96453fe389e361332d80f268ee477101aeb6e4328f27c72b7a0bc4ae5e7dc814`

## 2. 설치 상태

```powershell
winget list --id StablyAI.Orca --exact
```

확인 결과 Orca 1.4.281이 설치돼 있다.

REA CLI도 6.7.0으로 설치돼 있고 정적 분석이 가능하다.

## 3. 실행 문제

실행 시도에서 Orca 메인 창이 나타나지 않았고 여러 실행 시도에서 종료했다.

이 문서가 기록할 수 있는 사실은 다음과 같다.

- Orca 창이 보이지 않았다.
- 프로세스가 종료됐거나 실행 창을 만들지 않았다.
- `main-thread-hang.json`에는 약 10초 heartbeat stall이 기록됐다.
- Windows Application Event에서 해당 시작 시점의 Orca Error/Hang은 확인되지 않았다.
- Orca 종료 원인을 정적 Evidence만으로 확정할 수 없다.

## 4. Electron fuse

REA가 실행 파일을 검사한 Evidence ID:

```text
ev_bcbd29ff7ea75cd598d2cb131a3cd6b283a047dacbca3a76c3c7215888b19a7d
```

확인된 상태:

- `RunAsNode`: enabled
- `EnableCookieEncryption`: disabled
- `EnableNodeOptionsEnvironmentVariable`: enabled
- `EnableNodeCliInspectArguments`: enabled
- `EnableEmbeddedAsarIntegrityValidation`: disabled
- `OnlyLoadAppFromAsar`: disabled
- `LoadBrowserProcessSpecificV8Snapshot`: disabled
- `GrantFileProtocolExtraPrivileges`: enabled
- `WasmTrapHandlers`: enabled

이 상태는 다음 의미를 제한적으로 가진다.

- 앱이 Node mode로 실행될 수 있는 Electron fuse를 가지고 있다.
- 실행 환경에 `ELECTRON_RUN_AS_NODE`가 설정돼 있지는 않았는지 별도 확인이 필요하다.
- ASAR 무결성 검사가 활성화된 상태는 아니다.
- ASAR 외부 파일을 로드할 수 있도록 제한된 상태는 아니다.

2026-11-29 환경에서 `ELECTRON_RUN_AS_NODE`, `NODE_OPTIONS`는 확인되지 않았다.

## 5. ASAR 인벤토리

REA Artifact Evidence:

```text
Evidence ID: ev_9b175ef9d00c4effeb998bd1eb39cb3ed0db7ceddc4615920ee51c375b02809a
Manifest: agm_b4eee5ac99bc84d9f3308dd50c41732f3aea177050e34769a80331f35a6882b7
node_count: 9075
occurrence_count: 9338
edge_count: 9337
```

이 Evidence는 전체 ASAR identity와 inventory를 완성했으며 다음 분석 대상을 권고했다.

- JavaScript modules
- source maps
- Electron boundaries
- application relationships

## 6. 메인 진입점

선별 분석 Evidence:

```text
ev_81d4aa77b2fa870923f70c22809c6640227908d437a3cbe59cefa287cdaf89f6
```

선택한 소스:

- `package.json`
- `out/main/index.js`
- `out/preload/index.js`

확인된 사실:

- `out/main/index.js`가 CommonJS source module이다.
- 기본 export가 `./main-runtime.js`로 위임된다.
- preload와 IPC 관측이 있다.
- preload에 대한 semantic graph는 결과 예산을 초과해 partial limitation을 남겼다.
- 선택하지 않은 파일은 8,027개이다.

전체 `package.json`에 대한 정적 모듈 관측은 별도 Evidence에서 확인하지 못했다.

## 7. 메인 런타임

메인 런타임 선별 분석 Evidence:

```text
ev_8d94b51b2d26c8028fd38b4565bce37c4ac9aa860c7ef7298d53ecf666b4dc01
```

정적 요약:

- BrowserWindow: 4개
- main IPC handlers: 356개
- literal IPC channels: 315개
- sender validation: 20개
- utility process: 2개
- explicit webPreferences: 22개
- 분석된 JS 파일: 1개
- visitor AST nodes: 1,636,310개

BrowserWindow 관측에는 다음 설정이 있었다.

- preload 경로가 동적 표현식으로 계산되는 창
- sandbox 설정
- 일부 창의 contextIsolation/nodeIntegration 설정
- offscreen 또는 partition 설정
- additionalArguments 또는 partition spread 표현식

이것은 정적 창 설정 후보이며 실제로 생성되고 기본값이 적용됐다는 뜻은 아니다.

메인 런타임 분석은 semantic worker heap 제한에 도달했다.

## 8. watchdog 진입점

Watchdog 선별 분석 Evidence:

```text
ev_9bf09cad769f8ee6a3c04fff21da1857eba917496ca9879baa4d34e656f53d24
```

확인된 사실:

- `out/main/main-thread-hang-watchdog-entry.js`가 ASAR inventory에 존재한다.
- watchdog entry는 별도 정적 JavaScript 소스로 분석됐다.
- 분석은 16개 finding과 2,142 AST node를 확인했다.

이 사실만으로 watchdog가 실제로 실행되어 앱을 종료했다는 원인은 증명되지 않는다.

## 9. 확정 가능한 결론

- Orca 1.4.281 설치본은 정상적으로 패키지 메타데이터와 ASAR에 존재한다.
- 실행 파일과 ASAR의 digest를 검증했다.
- Electron fuse는 일부 Node/CLI 기능을 허용하고 ASAR integrity 검사는 끄여 있다.
- ASAR에는 메인 런타임, preload, BrowserWindow 및 IPC 구조가 포함돼 있다.
- 메인 런타임에 BrowserWindow와 IPC handler 후보가 많다.
- 메인 스레드 hang watchdog 진입점이 존재한다.

## 10. 미확인 항목

- 앱 창이 뜨지 않은 정확한 원인
- exit code 9가 환경 변수, Electron lifecycle, watchdog 또는 다른 오류에서 나온 것인지
- 356개 IPC handler가 실제 등록됐는지
- watchdog가 시작됐는지
- 앱이 종료 전에 main-thread stall을 실제로 감지했는지
- ASAR 외부 파일이나 native helper가 시작을 방해했는지

정적 분석만으로는 이 항목을 확인할 수 없다. 다음 진단에는 앱 실행과 watchdog 시간을 함께 기록한 process capture 또는 로그가 필요하다.
