#!/usr/bin/env pwsh
# web_server/test/verify_ui.ps1
# OpenRouter 학습 워크스페이스 UI 자동 검증 스크립트
# 사용법: pwsh web_server/test/verify_ui.ps1

$ErrorActionPreference = "Stop"
$baseUrl = "http://localhost:3000"
$results = @()
$passCount = 0
$failCount = 0

function Test-Item {
    param(
        [string]$Name,
        [bool]$Condition,
        [string]$Evidence = ""
    )
    if ($Condition) {
        Write-Host "✅ PASS: $Name" -ForegroundColor Green
        $passCount++
        $results += [PSCustomObject]@{ Name = $Name; Result = "PASS"; Evidence = $Evidence }
    } else {
        Write-Host "❌ FAIL: $Name" -ForegroundColor Red
        $failCount++
        $results += [PSCustomObject]@{ Name = $Name; Result = "FAIL"; Evidence = $Evidence }
    }
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "OpenRouter 학습 워크스페이스 UI 자동 검증" -ForegroundColor Cyan
Write-Host "대상: $baseUrl" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. 서버 기동 확인
try {
    $testConn = Test-NetConnection -ComputerName localhost -Port 3000 -Quiet -ErrorAction Stop
    Test-Item "서버 기동 (포트 3000)" $testConn
} catch {
    Test-Item "서버 기동 (포트 3000)" $false "연결 실패"
}

# 2. API 헬스체크
try {
    $health = Invoke-RestMethod -Uri "$baseUrl/api/health" -ErrorAction Stop
    Test-Item "API 헬스체크 (/api/health)" ($health.status -eq "ok") $health.status
} catch {
    Test-Item "API 헬스체크 (/api/health)" $false $_
}

# 3. 문서 목록 API
try {
    $docs = Invoke-RestMethod -Uri "$baseUrl/api/documents?root=study&dir=" -ErrorAction Stop
    $docCount = $docs.items.Count
    Test-Item "문서 목록 API (개수: $docCount)" ($docCount -gt 0) "$docCount개 문서"
} catch {
    Test-Item "문서 목록 API" $false $_
}

# 4. API 뷰어 (샘플 문서)
try {
    $view = Invoke-RestMethod -Uri "$baseUrl/api/view?root=study&file=01_분석.md" -ErrorAction Stop
    Test-Item "문서 뷰어 API (/api/view)" ($view.name -ne $null) $view.name
} catch {
    Test-Item "문서 뷰어 API" $false $_
}

# 5. API 태그 (YAML Frontmatter만)
try {
    $tags = Invoke-RestMethod -Uri "$baseUrl/api/tags" -ErrorAction Stop
    $tagCount = $tags.tags.Count
    # 비정상 태그 (#237, #45598 등) 포함 여부 확인
    $hasBadTags = $tags.tags | Where-Object { $_.tag -match '^\d' }
    Test-Item "태그 API (YAML Frontmatter만, 개수: $tagCount)" ($hasBadTags.Count -eq 0) "$tagCount개 태그"
} catch {
    Test-Item "태그 API" $false $_
}

# 6. API 데이터 통계
try {
    $stats = Invoke-RestMethod -Uri "$baseUrl/api/data/stats" -ErrorAction Stop
    Test-Item "데이터 통계 API (/api/data/stats)" ($stats -ne $null) "문서: $($stats.totalDocuments ?? 0)"
} catch {
    Test-Item "데이터 통계 API" $false $_
}

# 7. 정적 파일 (index.html, style.css, app.js)
foreach ($file in @("index.html", "style.css", "app.js")) {
    try {
        $content = Invoke-RestMethod -Uri "$baseUrl/$file" -ErrorAction Stop
        Test-Item "정적 파일 ($file)" ($content -ne $null)
    } catch {
        Test-Item "정적 파일 ($file)" $false $_
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "검증 요약: $passCount 통과, $failCount 실패" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

if ($failCount -gt 0) {
    Write-Host ""
    Write-Host "실패 항목:" -ForegroundColor Red
    $results | Where-Object { $_.Result -eq "FAIL" } | ForEach-Object { Write-Host "  ❌ $($_.Name)" -ForegroundColor Red }
    exit 1
} else {
    Write-Host ""
    Write-Host "모든 검증 항목 통과!" -ForegroundColor Green
    exit 0
}