# Native와 패키지 분석

## 1. 아카이브와 패키지

ZIP, APK, IPA, MSIX, DMG 등은 실행 전 패키지 인벤토리를 확인한다.

```powershell
rea inspect-artifact "C:\absolute\path\to\package.apk" --format json
```

확인 항목:

- archive identity
- logical path
- occurrence
- SHA-256
- graph relation
- source completeness
- integrity contradiction

부분 페이지는 전체 부재를 증명하지 않는다. 다음 페이지나 retained Evidence를 확인한다.

## 2. PE 리소스와 실행 파일

Windows PE는 파일 크기 제한을 고려해 실행 엔진이 지원되면 PE 리소스 도구로 수집한다.

```powershell
rea inspect-electron-fuses "C:\absolute\path\to\App.exe" --format json
```

PE 리소스 도구가 파일 크기 제한을 보고하면 더 작은 산출물로 한정하거나 도구가 허용하는 큰 파일 버전을 사용한다.

정적 관측과 실행 관측을 구분한다.

- 함수 주소는 원본 소스 위치가 아니다.
- pseudo-code는 분석 provider의 복원 결과이다.
- loader fixup과 원본 바이트는 다를 수 있다.
- 미확인 symbol은 부재가 아니다.

## 3. offline ELF layout

Linux ELF의 섹션, symbol, relocation, static mitigation은 실행하지 않고 검사할 수 있다.

```powershell
rea inspect-binary-layout "C:\absolute\path\to\binary" --format json
```

이 결과만으로는 함수 논리나 런타임 동작을 증명할 수 없다.

## 4. Managed PE

.NET assembly는 먼저 identity와 메타데이터를 확인한다.

```powershell
rea inspect-managed-artifact "C:\absolute\path\to\assembly.dll" --format json
```

Managed inspection은 assembly를 로드, reflection, 실행했다고 단정하지 않는다.

## 5. SQLite 스냅샷

SQLite는 라이브 DB가 아니라 조용한 스냅샷을 사용한다.

```powershell
rea inspect-sqlite-database "C:\absolute\path\to\db.sqlite" --format json
```

기존 sibling WAL과 데이터베이스 digest를 함께 보존한다.

읽기 전에는 다음을 확인한다.

- 스냅샷이 일관성이 있는지
- 동일 시점의 WAL인지
- virtual table이나 view가 아닌 ordinary table인지

## 6. Android

Android APK는 실행 없이 manifest와 class inventory를 먼저 확인한다.

```powershell
rea inspect-android-package "C:\absolute\path\to\app.apk" --format json
```

클래스나 메서드 분석은 REA에서 명시한 JADX 등 caller-supplied provider가 준비된 경우에만 진행한다.
