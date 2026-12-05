# OpenRouter Learning - Android App

조용한 독서실 - OpenRouter 학습 기록 앱의 안드로이드 버전입니다.

## 📱 개요

기존 웹 기반 학습 문서 뷰어를 Tauri 2를 사용하여 네이티브 안드로이드 앱으로 포팅했습니다.

### 주요 기능
- 📚 **문서 라이브러리**: 마크다운 문서 탐색, 검색, 필터링
- 📖 **읽기 뷰어**: 목차, 코드 블록 복사, 체크리스트, 메모
- 📊 **진도 추적**: 학습 완료율, 상태 뱃지, 최근 문서
- 🌙 **다크모드**: 시스템 설정 연동, 부드러운 전환 애니메이션
- 🔔 **알림**: 학습 리마인더, 동기화 상태
- 💾 **오프라인 지원**: 로컬 SQLite 데이터베이스, 백업/복원
- 🔄 **동기화**: 로컬 변경사항 서버 동기화 (옵션)

## 🛠 기술 스택

| 영역 | 기술 |
|------|------|
| 프레임워크 | Tauri 2.0 |
| 백엔드 | Rust (tokio, rusqlite, tauri-plugin-*) |
| 프론트엔드 | HTML/CSS/JS (기존 웹앱 재사용) |
| 데이터베이스 | SQLite (tauri-plugin-sql) |
| 알림 | tauri-plugin-notification |
| 클립보드 | tauri-plugin-clipboard-manager |
| 파일시스템 | tauri-plugin-fs |
| 쉘 | tauri-plugin-shell |
| 다이얼로그 | tauri-plugin-dialog |
| 빌드 | Gradle (Kotlin DSL) |
| 최소 SDK | API 24 (Android 7.0) |
| 타겟 SDK | 34 (Android 14) |

## 🚀 빠른 시작

### 사전 요구사항

| 도구 | 버전 | 설치 방법 |
|------|------|-----------|
| Rust | 1.70+ | `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \| sh` |
| Node.js | 18+ | https://nodejs.org/ |
| Java | 17+ | SDKMAN 또는 Oracle JDK |
| Android Studio | 최신 | https://developer.android.com/studio |
| Android SDK | API 34 | Android Studio SDK Manager |
| Android NDK | 최신 | SDK Manager > NDK (Side by side) |
| Gradle | 8.2+ | Android Studio 내장 또는 수동 |

### 환경 변수 설정

```bash
# ~/.bashrc 또는 ~/.zshrc에 추가
export ANDROID_HOME=$HOME/Android/Sdk
export ANDROID_SDK_ROOT=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
export PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin
```

### Rust 타겟 추가

```bash
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
```

### Tauri CLI 설치

```bash
cargo install tauri-cli --version 2.0.0
```

## 🏗 빌드 방법

### 개발 빌드 (디버그)

```bash
# PowerShell
.\build-android.ps1 debug

# Bash
./build-android.sh debug
```

### 릴리즈 빌드

```bash
# 키스토어 생성 (최초 1회)
keytool -genkey -v -keystore src-tauri/keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias openrouter

# 환경 변수 설정
$env:KEYSTORE_PASSWORD="your_keystore_password"
$env:KEY_ALIAS="openrouter"
$env:KEY_PASSWORD="your_key_password"

# 빌드
.\build-android.ps1 release
```

### 수동 빌드 (Gradle 직접 사용)

```bash
cd src-tauri/gen/android
./gradlew assembleDebug
# 또는
./gradlew assembleRelease
```

## 📁 프로젝트 구조

```
tauri-android/
├── Cargo.toml                    # 워크스페이스 설정
├── build-android.sh              # Linux/macOS 빌드 스크립트
├── build-android.ps1             # Windows PowerShell 빌드 스크립트
├── README.md                     # 이 파일
├── dist/                         # 프론트엔드 빌드 결과 (웹앱)
└── src-tauri/                    # Rust 백엔드
    ├── Cargo.toml                # 의존성 및 설정
    ├── tauri.conf.json           # Tauri 설정
    ├── build.rs                  # 빌드 스크립트
    ├── icons/                    # 앱 아이콘
    ├── src/
    │   ├── main.rs               # 엔트리포인트
    │   ├── database.rs           # 데이터베이스 레이어
    │   ├── models.rs             # 데이터 모델
    │   ├── commands.rs           # Tauri 커맨드
    │   ├── services.rs           # 비즈니스 로직
    │   └── utils.rs              # 유틸리티
    ├── migrations/               # SQL 마이그레이션
    ├── gen/android/              # 안드로이드 프로젝트 (자동 생성)
    │   ├── build.gradle          # 프로젝트 레벨 Gradle
    │   └── app/
    │       ├── build.gradle      # 앱 레벨 Gradle
    │       └── src/main/
    │           ├── AndroidManifest.xml
    │           ├── java/com/openrouter/learning/
    │           │   ├── MainActivity.kt
    │   │   ├── OpenRouterApplication.kt
    │   │   ├── notification/
    │           └── sync/
    │           └── res/
    │               ├── values/strings.xml
    │               ├── values/colors.xml
    │               ├── values/styles.xml
    │               ├── values-night/colors.xml
    │               ├── xml/network_security_config.xml
    │               └── xml/file_paths.xml
    └── icons/                    # 앱 아이콘 (다양한 해상도)
```

## 🔧 개발 가이드

### 프론트엔드 개발

```bash
# 웹앱 개발 서버 실행 (기존 웹앱 재사용)
cd ../web_server
npm run dev

# Tauri 개발 모드 (데스크톱)
cd ../tauri-android/src-tauri
cargo tauri dev
```

### 안드로이드 에뮬레이터 실행

```bash
# AVD 생성
avdmanager create avd -n pixel_7 -k "system-images;android-34;default;arm64"

# 에뮬레이터 실행
emulator -avd pixel_7

# 앱 설치 및 실행
adb install -r target/aarch64-linux-android/debug/bundle/debug/app-debug.apk
adb logcat -s "OpenRouterLearning:*" "Tauri:*" "chromium:*"
```

### 실시간 로그 확인

```bash
# 전체 로그
adb logcat -s "OpenRouterLearning:*" "Tauri:*" "chromium:*"

# 필터링
adb logcat | grep -E "(OpenRouterLearning|Tauri|ERROR)"
```

## 📦 배포

### Play Store 배포

1. **서명된 AAB 생성**
   ```bash
   cd src-tauri/gen/android
   ./gradlew bundleRelease
   ```

2. **Play Console 업로드**
   - `app/build/outputs/bundle/release/app-release.aab` 업로드

3. **서명 키 관리**
   - Play App Signing 사용 권장
   - 업로드 키 별도 관리

### 직접 배포 (APK)

```bash
# 디버그 APK
adb install -r target/aarch64-linux-android/debug/bundle/debug/app-debug.apk

# 릴리즈 APK (서명 필요)
adb install -r target/aarch64-linux-android/release/bundle/release/app-release.apk
```

## 🔐 권한 설명

| 권한 | 용도 |
|------|------|
| INTERNET | 웹 리소스 로드, 동기화 |
| ACCESS_NETWORK_STATE | 네트워크 상태 확인 |
| READ/WRITE_EXTERNAL_STORAGE | 백업/복원, 파일 공유 |
| POST_NOTIFICATIONS | 학습 리마인더 알림 |
| FOREGROUND_SERVICE | 백그라운드 동기화 |
| RECEIVE_BOOT_COMPLETED | 부팅 후 동기화 재시작 |
| VIBRATE | 알림 진동 |

## 🐛 문제 해결

### 빌드 실패 시

1. **Rust 타겟 누락**
   ```bash
   rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
   ```

2. **NDK 누락**
   - Android Studio > SDK Manager > SDK Tools > NDK (Side by side) 설치

3. **Gradle 메모리 부족**
   ```bash
   # gradle.properties에 추가
   org.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=512m
   ```

3. **NDK 버전 불일치**
   ```bash
   # src-tauri/gen/android/app/build.gradle에서 ndkVersion 확인
   ndkVersion "25.2.9519653"
   ```

### 런타임 오류

1. **웹뷰 흰 화면**
   - `tauri.conf.json`의 `distDir` 경로 확인
   - `index.html`의 상대 경로 확인

2. **알림 안 뜸**
   - 안드로이드 13+ 알림 권한 요청 확인
   - `NotificationService.createNotificationChannels()` 호출 확인

3. **데이터베이스 잠금**
   - WAL 모드 활성화 확인: `PRAGMA journal_mode=WAL`
   - 동시 접근 시 `Mutex` 사용 확인

## 📝 라이선스

MIT License - 자세한 내용은 [LICENSE](../LICENSE) 참조

## 🤝 기여하기

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📞 지원

- Issues: https://github.com/rock8181/open_router/issues
- Discussions: https://github.com/rock8181/open_router/discussions

---

**Made with ❤️ using Tauri 2 + Rust**