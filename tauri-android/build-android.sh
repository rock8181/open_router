#!/bin/bash
# Android 빌드 스크립트
# 사용법: ./build-android.sh [debug|release]

set -e

BUILD_TYPE=${1:-debug}
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=== OpenRouter Learning Android 빌드 ==="
echo "빌드 타입: $BUILD_TYPE"
echo "프로젝트 디렉토리: $PROJECT_DIR"

# 필수 도구 확인
check_command() {
    if ! command -v "$1" &> /dev/null; then
        echo "❌ $1이 설치되지 않았습니다."
        exit 1
    fi
}

echo "📋 필수 도구 확인 중..."
check_command rustc
check_command cargo
check_command java
check_command gradle

# Android SDK 확인
if [ -z "$ANDROID_HOME" ] && [ -z "$ANDROID_SDK_ROOT" ]; then
    echo "❌ ANDROID_HOME 또는 ANDROID_SDK_ROOT 환경 변수가 설정되지 않았습니다."
    echo "   Android Studio에서 SDK를 설치하고 환경 변수를 설정해주세요."
    exit 1
fi

# Android NDK 확인
if [ ! -d "$ANDROID_HOME/ndk" ] && [ ! -d "$ANDROID_SDK_ROOT/ndk" ]; then
    echo "⚠️  Android NDK가 설치되지 않았을 수 있습니다."
    echo "   Android Studio > SDK Manager > SDK Tools > NDK (Side by side) 설치 필요"
fi

# Tauri CLI 확인
if ! command -v tauri &> /dev/null; then
    echo "📦 Tauri CLI 설치 중..."
    cargo install tauri-cli --version 2.0.0
fi

# Rust 안드로이드 타겟 추가
echo "🎯 안드로이드 타겟 확인 중..."
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android

# 프론트엔드 빌드 (웹 앱)
echo "🌐 프론트엔드 빌드 중..."
cd "$PROJECT_DIR/dist"
# 웹 앱이 이미 빌드되어 있다고 가정 (tauri.conf.json의 distDir 참조)

cd "$PROJECT_DIR"

# Rust 의존성 캐싱
echo "📦 Rust 의존성 다운로드 중..."
cd "$PROJECT_DIR/src-tauri"
cargo fetch --target aarch64-linux-android
cargo fetch --target armv7-linux-androideabi
cargo fetch --target i686-linux-android
cargo fetch --target x86_64-linux-android

# 안드로이드 빌드
echo "🤖 안드로이드 $BUILD_TYPE 빌드 시작..."

if [ "$BUILD_TYPE" = "release" ]; then
    echo "🔐 릴리즈 빌드 - 키스토어 확인 필요"
    if [ ! -f "keystore.jks" ]; then
        echo "⚠️  keystore.jks가 없습니다. debug 키로 빌드합니다."
        cargo tauri android build --debug
    else
        cargo tauri android build --release
    fi
else
    cargo tauri android build --debug
fi

# APK 위치 출력
if [ "$BUILD_TYPE" = "release" ]; then
    APK_PATH="target/aarch64-linux-android/release/bundle/release/app-release.apk"
else
    APK_PATH="target/aarch64-linux-android/debug/bundle/debug/app-debug.apk"
fi

if [ -f "$APK_PATH" ]; then
    echo ""
    echo "✅ 빌드 완료!"
    echo "📦 APK 위치: $APK_PATH"
    
    # 파일 크기 출력
    SIZE=$(du -h "$APK_PATH" | cut -f1)
    echo "📏 크기: $SIZE"
    
    # 설치 옵션
    read -p "📱 연결된 기기에 설치하시겠습니까? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        adb install -r "$APK_PATH"
        echo "✅ 설치 완료!"
    fi
else
    echo "❌ APK 파일을 찾을 수 없습니다: $APK_PATH"
    exit 1
fi