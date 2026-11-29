# Electron과 JavaScript 분석

## 1. 실행 파일 fuse 검사

패키지 실행 전에 Electron fuse를 확인한다.

```powershell
rea inspect-electron-fuses `
  "$env:LOCALAPPDATA\Programs\orca\Orca.exe" `
  --format json
```

중요 항목:

- `RunAsNode`
- `EnableNodeOptionsEnvironmentVariable`
- `EnableNodeCliInspectArguments`
- `EnableEmbeddedAsarIntegrityValidation`
- `OnlyLoadAppFromAsar`

fuse가 활성화되어 있어도 런타임 환경 변수가 설정됐다는 증거가 되지는 않는다.

## 2. ASAR 인벤토리

전체 소스를 분석하기 전에 ASAR 인벤토리를 확인한다.

```powershell
rea inspect-artifact `
  "$env:LOCALAPPDATA\Programs\orca\resources\app.asar" `
  --integrity-policy record-and-continue `
  --format json
```

확인할 정보:

- Evidence ID
- app.asar SHA-256
- node_count
- occurrence_count
- edge_count
- integrity contradiction
- 다음 분석 대상

## 3. 선별 소스 분석

전체 앱보다 진입점과 preload만 먼저 분석한다.

```powershell
rea analyze-javascript-application `
  "$env:LOCALAPPDATA\Programs\orca\resources\app.asar" `
  --artifact-format asar `
  --integrity-policy record-and-continue `
  --source-path "package.json" `
  --source-path "out/main/index.js" `
  --source-path "out/preload/index.js" `
  --format json
```

선택한 소스만 분석되며 선택하지 않은 8,000개 이상의 파일은 unknown scope로 남는다.

선별 분석으로 확인되는 항목:

- 모듈과 export/import 관계
- BrowserWindow 생성
- preload 경로
- webPreferences 정적 설정
- `contextBridge`
- 리터럴 IPC 채널
- IPC sender/frame 검사
- utility process 후보

다음 관계는 정적 Evidence만으로는 확정하지 않는다.

- 실제 IPC handler 등록
- 실행 도달 가능성
- 권한 정책 강제 여부
- 동적 채널의 정확한 대응
- 창 생성 시점
- 런타임 기본값

## 4. 메인 진입점 추적

메인 진입점이 다른 런타임으로 위임되면 그 모듈을 추가로 분석한다.

예:

```text
out/main/index.js
  └─ 기본 export가 ./main-runtime.js를 참조
```

그 다음:

```powershell
rea analyze-javascript-application `
  "$env:LOCALAPPDATA\Programs\orca\resources\app.asar" `
  --artifact-format asar `
  --integrity-policy record-and-continue `
  --source-path "out/main/main-runtime.js" `
  --format json
```

정적 분석이 heap 제한에 도달하면 partial Evidence를 보존한다. 전체 분석을 반복하기 전에 제한과 완료된 모듈을 먼저 확인한다.

## 5. Watchdog와 실패 경로

메인 스레드 hang watchdog처럼 특정 진입점이 발견되면 별도 source path로 분석한다.

```powershell
rea analyze-javascript-application `
  "$env:LOCALAPPDATA\Programs\orca\resources\app.asar" `
  --artifact-format asar `
  --integrity-policy record-and-continue `
  --source-path "out/main/main-thread-hang-watchdog-entry.js" `
  --format json
```

watchdog 코드의 존재는 앱이 시작 후 hang을 감지한다는 정적 후보이다. watchdog가 실제로 동작했는지, 어떤 신호로 종료했는지는 runtime log나 crash Evidence가 필요하다.
