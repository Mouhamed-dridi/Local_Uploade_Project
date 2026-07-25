#!/bin/bash

# Backend API Test Script
# Usage: ./test-api.sh [API_URL]
# Example: ./test-api.sh http://localhost:5000
# Example: ./test-api.sh http://localhost:80 (via nginx proxy)

API_URL="${1:-http://localhost:5000}"
TOKEN=""
USER_ID=""
FILE_ID=""

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

passed=0
failed=0

assert_status() {
  local desc="$1" expected="$2" actual="$3"
  if [ "$actual" = "$expected" ]; then
    echo -e "  ${GREEN}PASS${NC} $desc (HTTP $actual)"
    passed=$((passed + 1))
  else
    echo -e "  ${RED}FAIL${NC} $desc (expected $expected, got $actual)"
    failed=$((failed + 1))
  fi
}

echo "================================"
echo "  Backend API Tests"
echo "  Target: $API_URL"
echo "================================"
echo ""

# --- 1. Health Check ---
echo -e "${YELLOW}[1/8] Health Check${NC}"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL/")
assert_status "GET / returns 200" "200" "$STATUS"
BODY=$(curl -s "$API_URL/")
echo "$BODY" | grep -q "running" && echo -e "  ${GREEN}OK${NC} API is running" || echo -e "  ${RED}WARN${NC} Unexpected response"
echo ""

# --- 2. Register User ---
echo -e "${YELLOW}[2/8] Register User${NC}"
RESP=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name":"testuser","email":"test@test.com","password":"test1234"}')
STATUS=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$ d')
assert_status "POST /api/auth/register returns 201" "201" "$STATUS"
TOKEN=$(echo "$BODY" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
USER_ID=$(echo "$BODY" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
[ -n "$TOKEN" ] && echo -e "  ${GREEN}OK${NC} Token received" || echo -e "  ${RED}WARN${NC} No token in response"
echo ""

# --- 3. Login ---
echo -e "${YELLOW}[3/8] Login${NC}"
RESP=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"test1234"}')
STATUS=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$ d')
assert_status "POST /api/auth/login returns 200" "200" "$STATUS"
TOKEN=$(echo "$BODY" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
[ -n "$TOKEN" ] && echo -e "  ${GREEN}OK${NC} Login token received" || echo -e "  ${RED}WARN${NC} No token in response"
echo ""

# --- 4. Get Profile ---
echo -e "${YELLOW}[4/8] Get Profile${NC}"
RESP=$(curl -s -w "\n%{http_code}" "$API_URL/api/auth/me" \
  -H "Authorization: Bearer $TOKEN")
STATUS=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$ d')
assert_status "GET /api/auth/me returns 200" "200" "$STATUS"
echo "$BODY" | grep -q "testuser" && echo -e "  ${GREEN}OK${NC} Profile contains username" || echo -e "  ${RED}WARN${NC} Username not found"
echo ""

# --- 5. Upload File ---
echo -e "${YELLOW}[5/8] Upload File${NC}"
echo "Hello LocalUpload Test" > /tmp/test-upload.txt
RESP=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/api/files/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/tmp/test-upload.txt")
STATUS=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$ d')
assert_status "POST /api/files/upload returns 201" "201" "$STATUS"
FILE_ID=$(echo "$BODY" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
[ -n "$FILE_ID" ] && echo -e "  ${GREEN}OK${NC} File ID: $FILE_ID" || echo -e "  ${RED}WARN${NC} No file ID in response"
echo ""

# --- 6. List Files ---
echo -e "${YELLOW}[6/8] List Files${NC}"
RESP=$(curl -s -w "\n%{http_code}" "$API_URL/api/files" \
  -H "Authorization: Bearer $TOKEN")
STATUS=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | sed '$ d')
assert_status "GET /api/files returns 200" "200" "$STATUS"
echo "$BODY" | grep -q "test-upload.txt" && echo -e "  ${GREEN}OK${NC} Uploaded file found in list" || echo -e "  ${RED}WARN${NC} File not in list"
echo ""

# --- 7. Stream File ---
echo -e "${YELLOW}[7/8] Stream File${NC}"
if [ -n "$FILE_ID" ]; then
  RESP=$(curl -s -w "\n%{http_code}" "$API_URL/api/files/stream/$FILE_ID" \
    -H "Authorization: Bearer $TOKEN")
  STATUS=$(echo "$RESP" | tail -1)
  assert_status "GET /api/files/stream/:id returns 200" "200" "$STATUS"
else
  echo -e "  ${YELLOW}SKIP${NC} No file ID available"
fi
echo ""

# --- 8. Delete File ---
echo -e "${YELLOW}[8/8] Delete File${NC}"
if [ -n "$FILE_ID" ]; then
  RESP=$(curl -s -w "\n%{http_code}" -X DELETE "$API_URL/api/files/$FILE_ID" \
    -H "Authorization: Bearer $TOKEN")
  STATUS=$(echo "$RESP" | tail -1)
  assert_status "DELETE /api/files/:id returns 200" "200" "$STATUS"
else
  echo -e "  ${YELLOW}SKIP${NC} No file ID available"
fi
echo ""

# --- Summary ---
echo "================================"
echo "  Results: ${GREEN}$passed passed${NC}, ${RED}$failed failed${NC}"
echo "================================"

# Cleanup
rm -f /tmp/test-upload.txt
exit $failed
