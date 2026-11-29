#!/bin/bash
# web_server/test/verify_ui.bat (Windows) 또는 sh 스크립트
# PowerShell 스크립트 실행 버전
# 사용법: ./web_server/test/verify_ui.sh

set -e

BASE_URL="http://localhost:3000"
PASS=0
FAIL=0
RESULTS=()

test_item() {
    local name="$1"
    local condition="$2"
    local evidence="${3:-}"
    if [ "$condition" = "true" ]; then
        echo "✅ PASS: $name"
        PASS=$((PASS + 1))
        RESULTS+=("PASS: $name")
    else
        echo "❌ FAIL: $name"
        FAIL=$((FAIL + 1))
        RESULTS+=("FAIL: $name")
    fi
}

echo "========================================"
echo "OpenRouter 학습 워크스페이스 UI 자동 검증"
echo "대상: $BASE_URL"
echo "========================================"
echo ""

# 1. 서버 기동
if curl -s -o /dev/null -w "%{http_code}" "$BASE_URL" | grep -q "200\|302"; then
    test_item "서버 기동 (포트 3000)" "true"
else
    test_item "서버 기동 (포트 3000)" "false"
fi

# 2. API 헬스체크
HEALTH=$(curl -s "$BASE_URL/api/health" 2>/dev/null || echo "{}")
if echo "$HEALTH" | grep -q '"status":"ok"'; then
    test_item "API 헬스체크 (/api/health)" "true" "ok"
else
    test_item "API 헬스체크 (/api/health)" "false" "$HEALTH"
fi

# 3. 문서 목록 API
DOCS=$(curl -s "$BASE_URL/api/documents?root=study&dir=" 2>/dev/null || echo "{}")
DOC_COUNT=$(echo "$DOCS" | grep -o '"items"' | head -1)
if [ -n "$DOC_COUNT" ] && echo "$DOCS" | grep -q '"name"'; then
    COUNT=$(echo "$DOCS" | grep -c '"name"')
    test_item "문서 목록 API (개수: $COUNT)" "true" "$COUNT개"
else
    test_item "문서 목록 API" "false" "$DOCS"
fi

# 4. API 뷰어
VIEW=$(curl -s "$BASE_URL/api/view?root=study&file=01_분석.md" 2>/dev/null || echo "{}")
if echo "$VIEW" | grep -q '"name"'; then
    VIEW_NAME=$(echo "$VIEW" | grep -o '"name":"[^"]*"' | head -1 | cut -d'"' -f4)
    test_item "문서 뷰어 API (/api/view)" "true" "$VIEW_NAME"
else
    test_item "문서 뷰어 API" "false" "$VIEW"
fi

# 5. API 태그 (YAML Frontmatter만)
TAGS=$(curl -s "$BASE_URL/api/tags" 2>/dev/null || echo "{}")
TAG_COUNT=$(echo "$TAGS" | grep -c '"tag"' 2>/dev/null || echo "0")
HAS_BAD_TAGS=$(echo "$TAGS" | grep -o '"tag":"[0-9]' | wc -l)
if [ "$HAS_BAD_TAGS" -eq 0 ]; then
    test_item "태그 API (YAML Frontmatter만, 개수: $TAG_COUNT)" "true" "$TAG_COUNT개"
else
    test_item "태그 API (비정상 태그 포함)" "false" "$HAS_BAD_TAGS개 비정상 태그"
fi

# 6. 정적 파일
for FILE in index.html style.css app.js; do
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/$file" 2>/dev/null || echo "000")
    if [ "$HTTP_CODE" = "200" ]; then
        test_item "정적 파일 ($file)" "true" "200 OK"
    else
        test_item "정적 파일 ($file)" "false" "HTTP $HTTP_CODE"
    fi
done

echo ""
echo "========================================"
echo "검증 요약: $PASS 통과, $FAIL 실패"
echo "========================================"

if [ "$FAIL" -gt 0 ]; then
    echo ""
    echo "실패 항목:"
    for r in "${RESULTS[@]}"; do
        if [[ "$r" == FAIL* ]]; then
            echo "  ❌ $r"
        fi
    done
    exit 1
else
    echo ""
    echo "모든 검증 항목 통과!"
    exit 0
fi