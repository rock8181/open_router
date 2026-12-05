# 03. Tauri 2 + Rust 안드로이드 앱 구조

- 학습일: 2026-12-05
- 방법: 프로젝트 직접 작성 → CI 빌드로 검증
- 상태: 완료 (debug APK 120MB 생성, Rust `.so` 포함 확인)

---

## 1. Tauri 2가 선택된 이유

기존 웹앱(HTML/CSS/JS 14개 기능)이 이미 완성돼 있었다. 선택지 비교:

| 방식 | 웹앱 재사용 | Rust | 난이도 |
|------|------------|------|--------|
| Tauri 2 | ✅ WebView에 그대로 | ✅ 백엔드 | 중 |
| 순수 Android(Kotlin) | ❌ 포팅 필요 | ❌ | 높음 |
| React Native | ⚠️ 부분 | ❌ | 높음 |
| UniFFI 라이브러리 | - | ✅ 라이브러리만 | 높음 |

Tauri 2는 **웹 자산을 그대로 싣고, 네이티브 기능은 Rust로** 쓰는 구조라 재사용이 극대화된다.

## 2. 최소 유효 프로젝트 구조

```
tauri-android/
├── Cargo.toml                    # 워크스페이스 (resolver 2, release 프로필)
├── dist/                         # 프론트엔드 (웹앱 빌드 결과)
└── src-tauri/
    ├── Cargo.toml                # ★ lib 선언이 핵심
    ├── build.rs                  # tauri_build::build()
    ├── tauri.conf.json           # 설정 (frontendDist, bundle)
    ├── icons/icon.png            # ★ PNG 필수
    └── src/
        ├── lib.rs                # ★ 모바일 엔트리포인트
        └── main.rs               # 데스크톱 엔트리포인트
```

### Cargo.toml에서 가장 중요한 부분

```toml
[lib]
name = "openrouter_learning_lib"     # ★ _lib 접미사 관례
crate-type = ["staticlib", "cdylib", "rlib"]
```

- `cdylib`: 안드로이드가 로드할 `.so` 생성
- `staticlib`: iOS용
- `rlib`: 데스크톱/테스트용
- `_lib` 접미사: Tauri 모바일 템플릿 관례로, `main.rs`에서 `openrouter_learning_lib::run()`으로 호출한다

### lib.rs — 모바일 엔트리포인트 패턴

```rust
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![greet, app_version])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

- `mobile` cfg는 Tauri가 안드로이드/iOS 빌드 때 자동 활성화
- `generate_context!()`가 `tauri.conf.json`과 **아이콘을 컴파일 타임에 임베드**한다

### main.rs — 데스크톱용

```rust
fn main() {
    openrouter_learning_lib::run();
}
```

**중복 코드 금지**: 초기 버전에서 `main.rs`에 전체 앱을 두면 모바일 빌드에서 중복 정의로 꼬인다. 모든 로직은 `lib.rs`에.

## 3. tauri.conf.json 최소 유효 형태

```json
{
  "productName": "조용한 독서실",
  "version": "1.0.0",
  "identifier": "com.openrouter.learning",
  "build": { "frontendDist": "../dist" },
  "app": {
    "windows": [{ "title": "조용한 독서실", "width": 1200, "height": 800 }],
    "security": { "csp": null }
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "icon": ["icons/icon.png"]
  }
}
```

실수하기 쉬운 점:
- `frontendDist`는 **src-tauri 기준 상대경로** (`../dist`)
- `bundle.icon`이 비어 있어도 `generate_context!`는 `icons/icon.png` 기본값을 요구한다 (6차 CI 실패 원인)
- `identifier`는 역도메인 필수

## 4. 프론트엔드 ↔ Rust 통신

```rust
#[tauri::command]
fn greet(name: &str) -> String {
    format!("안녕하세요, {}님!", name)
}
```
프론트에서는 `window.__TAURI__.invoke('greet', { name })`으로 호출. 커맨드는 `generate_handler!`에 등록돼야 한다.

## 5. 빌드 명령어 체계

```bash
# 1) 타겟 설치 (4종)
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android

# 2) CLI
cargo install tauri-cli --version ^2 --locked

# 3) 안드로이드 프로젝트 생성 (gen/android 자동 생성)
cargo tauri android init

# 4) 빌드 — ★ target은 축약명!
cargo tauri android build --debug --target aarch64
```

> **함정**: `--target aarch64-linux-android`는 에러다. 가능한 값은 `aarch64, armv7, i686, x86_64` (5차 CI 실패 원인).

## 6. 생성되는 산출물

```
gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk
```

APK 내부 검증 결과:

| 엔트리 | 크기 | 의미 |
|--------|------|------|
| `AndroidManifest.xml` | 6.5KB | 앱 정보 |
| `classes.dex` × 8 | ~14MB | WebView 그루터기 + 플러그인 |
| **`lib/arm64-v8a/libopenrouter_learning_lib.so`** | **118MB** | ★ 우리 Rust 코드 |
| `resources.arsc` | 1MB | 리소스 |

debug는 `.so`가 미스트립이라 118MB다. `Cargo.toml`의 `[profile.release] strip=true, lto=true`가 적용된 release 빌드는 훨씬 작아진다.

## 7. gen/android는 커밋하지 않는다

초기에 Gradle/Kotlin/리소스를 수동으로 작성했지만, `cargo tauri android init`이 생성하는 구조와 달라 충돌한다. 결론:

- `src-tauri/gen/`은 `.gitignore`로 제외
- CI에서 매번 `cargo tauri android init`으로 생성
- **소유할 것은 설정(tauri.conf.json)과 Rust 코드뿐**

수동으로 만든 Gradle/Kotlin 파일은 폐기했다 — Tauri CLI가 만드는 것과 겹치는 코드는 유지보수 부채가 된다.

## 8. 백엔드 확장 로드맵 (현재 → 목표)

| 단계 | 현재 | 목표 |
|------|------|------|
| 커맨드 | greet, app_version | 문서 목록/열람/검색/메모/체크리스트 |
| 저장 | - | SQLite (tauri-plugin-sql) |
| 알림 | - | 학습 리마인더 (tauri-plugin-notification) |
| 동기화 | - | localStorage → SQLite 마이그레이션 |

기존 웹 프론트가 localStorage 기반이라, 앱에서는 Rust가 SQLite로 대체하는 게 자연스러운 다음 단계다.

---

## 스스로 점검 질문

1. `cdylib`/`staticlib`/`rlib`이 각각 언제 필요한가?
2. `generate_context!`가 컴파일 타임에 임베드하는 것들은 무엇이고, 런타임에 읽는 것은?
3. release 빌드에서 APK 크기를 줄이는 방법은? (strip, lto, abi 분리 등)
