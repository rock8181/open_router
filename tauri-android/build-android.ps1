<#
.SYNOPSIS
    OpenRouter Learning Android 앱 빌드 스크립트

.DESCRIPTION
    Tauri 2 기반 안드로이드 앱을 빌드합니다.
    Rust, Cargo, Java, Gradle, Android SDK가 필요합니다.

.PARAMETER BuildType
    빌드 타입 (debug 또는 release). 기본값: debug

.EXAMPLE
    .\build-android.ps1 debug
    .\build-android.ps1 release
#>

param(
    [Parameter(Mandatory=$false)]
    [ValidateSet('debug', 'release')]
    [string]$BuildType = 'debug'
)

$ErrorActionPreference = 'Stop'
$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Definition

Write-Host "=== OpenRouter Learning Android 빌드 ===" -ForegroundColor Cyan
Write-Host "빌드 타입: $BuildType" -ForegroundColor Yellow
Write-Host "프로젝트 디렉토리: $ProjectDir" -ForegroundColor Gray

# 필수 도구 확인 함수
function Check-Command {
    param([string]$Name, [string]$VersionFlag = '--version')
    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        Write-Error "❌ $Name이 설치되지 않았습니다."
        exit 1
    }
    Write-Host "✅ $Name 발견" -ForegroundColor Green
}

Write-Host "`n📋 필수 도구 확인 중..." -ForegroundColor Cyan
Check-Command rustc
Check-Command cargo
Check-Command java
Check-Command gradle

# Android SDK 확인
if (-not $env:ANDROID_HOME -and -not $env:ANDROID_SDK_ROOT) {
    Write-Error "❌ ANDROID_HOME 또는 ANDROID_SDK_ROOT 환경 변수가 설정되지 않았습니다."
    Write-Host "   Android Studio에서 SDK를 설치하고 환경 변수를 설정해주세요." -ForegroundColor Yellow
    exit 1
}

$AndroidHome = $env:ANDROID_HOME ?? $env:ANDROID_SDK_ROOT
Write-Host "✅ Android SDK: $AndroidHome" -ForegroundColor Green

# NDK 확인
$NdkPath = Join-Path $AndroidHome 'ndk'
if (-not (Test-Path $NdkPath)) {
    Write-Warning "Android NDK가 설치되지 않았을 수 있습니다."
    Write-Host "   Android Studio > SDK Manager > SDK Tools > NDK (Side by side) 설치 필요" -ForegroundColor Yellow
}

# Tauri CLI 확인
if (-not (Get-Command tauri -ErrorAction SilentlyContinue)) {
    Write-Host "📦 Tauri CLI 설치 중..." -ForegroundColor Cyan
    cargo install tauri-cli --version 2.0.0
}

# Rust 안드로이드 타겟 추가
Write-Host "`n🎯 안드로이드 타겟 확인 중..." -ForegroundColor Cyan
$targets = @('aarch64-linux-android', 'armv7-linux-androideabi', 'i686-linux-android', 'x86_64-linux-android')
foreach ($target in $targets) {
    Write-Host "  타겟 추가: $target" -ForegroundColor Gray
    rustup target add $target | Out-Null
}

# 프론트엔드 빌드 (웹 앱)
Write-Host "`n🌐 프론트엔드 확인 중..." -ForegroundColor Cyan
$DistDir = Join-Path $ProjectDir 'dist'
if (-not (Test-Path $DistDir)) {
    Write-Warning "dist 디렉토리가 없습니다. 웹 앱을 먼저 빌드해주세요."
}

# Rust 의존성 캐싱
Write-Host "`n📦 Rust 의존성 다운로드 중..." -ForegroundColor Cyan
Set-Location (Join-Path $ProjectDir 'src-tauri')
$targets = @('aarch64-linux-android', 'armv7-linux-androideabi', 'i686-linux-android', 'x86_64-linux-android')
foreach ($target in $targets) {
    Write-Host "  타겟: $target" -ForegroundColor Gray
    cargo fetch --target $target | Out-Null
}

# 안드로이드 빌드
Write-Host "`n🤖 안드로이드 $BuildType 빌드 시작..." -ForegroundColor Cyan

try {
    if ($BuildType -eq 'release') {
        Write-Host "🔐 릴리즈 빌드" -ForegroundColor Yellow
        if (-not (Test-Path (Join-Path $PSScriptRoot 'src-tauri\keystore.jks'))) {
            Write-Warning "keystore.jks가 없습니다. debug 키로 빌드합니다."
            cargo tauri android build --debug
            $ApkPath = "target\aarch64-linux-android\debug\bundle\debug\app-debug.apk"
        } else {
            cargo tauri android build --release
            $ApkPath = "target\aarch64-linux-android\release\bundle\release\app-release.apk"
        }
    } else {
        cargo tauri android build --debug
        $ApkPath = "target\aarch64-linux-android\debug\bundle\debug\app-debug.apk"
    }

    $FullApkPath = Join-Path $ProjectDir $ApkPath
    if (Test-Path $FullApkPath) {
        Write-Host "`n✅ 빌드 완료!" -ForegroundColor Green
        Write-Host "📦 APK 위치: $FullApkPath" -ForegroundColor Cyan
        
        $Size = (Get-Item $FullApkPath).Length
        $SizeMB = [math]::Round($Size / 1MB, 2)
        Write-Host "📏 크기: $SizeMB MB" -ForegroundColor Gray
        
        # 설치 옵션
        $Response = Read-Host "`n📱 연결된 기기에 설치하시겠습니까? (y/n)"
        if ($Response -match '^[Yy]$') {
            adb install -r $FullApkPath
            Write-Host "✅ 설치 완료!" -ForegroundColor Green
        }
    } else {
        Write-Error "❌ APK 파일을 찾을 수 없습니다: $FullApkPath"
        exit 1
    }
} catch {
    Write-Error "❌ 빌드 실패: $_"
    exit 1
}