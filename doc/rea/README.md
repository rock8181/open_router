# REA 분석 가이드

이 폴더는 REA를 사용해 설치된 애플리케이션과 패키지의 정적 구조를 조사하는 방법을 정리한다.

REA는 앱을 실행하지 않고도 ASAR, JavaScript/Electron 패키지, PE/ELF, APK, SQLite 등 다양한 로컬 산출물의 정적 Evidence를 수집할 수 있다. 필요할 때만 Electron/브라우저/프로세스 실행 관측을 사용한다.

## 조사 순서

1. [REA 설치와 진단](./01_설치와_진단.md)
2. [대상 선택과 분석 라우팅](./02_대상_선택과_분석.md)
3. [Electron과 JavaScript 분석](./03_Electron과_JavaScript.md)
4. [Native와 패키지 분석](./04_Native와_패키지.md)
5. [Evidence 기록과 비교](./05_Evidence와_검증.md)
6. [Orca 설치본 실습 기록](./06_Orca_실습기록.md)

## 핵심 원칙

- 대상을 먼저 고정한다. 앱 이름만 알고 경로를 모르거나 여러 앱이 일치하면 사용자 확인 없이 임의의 앱을 선택하지 않는다.
- 작은 범위부터 분석한다. 전체 소스 분석 전에 artifact inventory와 증상과 직접 연결된 진입점만 선택한다.
- 실행 증거와 정적 증거를 구분한다.
  - ASAR 분석은 패키지와 소스 관계를 정적으로 보여준다.
  - Electron 브라우저 관측이나 process capture는 사용자 승인 범위 안에서만 실행 동작을 보여준다.
- Evidence ID와 원본 digest를 보존한다.
- 분석 범위와 제한을 기록한다. 누락된 파일이나 리소스 제한은 부재 증거로 해석하지 않는다.
- 비밀 값은 Evidence나 문서에 복사하지 않는다.

## 주요 명령

```powershell
rea --version
rea doctor --format json
rea --help
```

## 실제 조사 예시

```powershell
# Electron 실행 파일의 fuse 검사
rea inspect-electron-fuses "$env:LOCALAPPDATA\Programs\orca\Orca.exe" --format json

# ASAR 패키지 인벤토리
rea inspect-artifact "$env:LOCALAPPDATA\Programs\orca\resources\app.asar" --integrity-policy record-and-continue --format json

# 메인 진입점과 preload만 선별 분석
rea analyze-javascript-application "$env:LOCALAPPDATA\Programs\orca\resources\app.asar" `
  --artifact-format asar `
  --integrity-policy record-and-continue `
  --source-path "out/main/index.js" `
  --source-path "out/preload/index.js" `
  --format json
```
