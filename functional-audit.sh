#!/bin/bash
# LifeOS functional audit — exercises every API endpoint end-to-end.
# Run: bash /home/z/my-project/functional-audit.sh
BASE="http://localhost:3000"
JAR1="/tmp/audit-user.jar"
JAR2="/tmp/audit-admin.jar"
PASS=0; FAIL=0

check() { # name, expected, actual
  if [ "$2" = "$3" ]; then PASS=$((PASS+1)); echo "PASS  $1 ($3)";
  else FAIL=$((FAIL+1)); echo "FAIL  $1 (expected $2, got $3)"; fi
}

code() { curl -s -o /dev/null -w "%{http_code}" "$@"; }
authcode() { curl -s -o /dev/null -w "%{http_code}" -b "$1" -c "$1" "${@:2}"; }

echo "=== PUBLIC CONTENT ==="
check "GET /" 200 "$(code $BASE/)"
check "GET /api/categories" 200 "$(code $BASE/api/categories)"
check "GET /api/guides" 200 "$(code $BASE/api/guides)"
check "GET /api/guides?q=bills" 200 "$(code "$BASE/api/guides?q=bills")"
check "GET /api/guides?category=home-repair" 200 "$(code "$BASE/api/guides?category=home-repair")"
check "GET /api/guides?page=2&pageSize=5" 200 "$(code "$BASE/api/guides?page=2&pageSize=5")"
check "GET /api/guides?page=99 (empty ok)" 200 "$(code "$BASE/api/guides?page=99")"
check "GET /api/stats" 200 "$(code $BASE/api/stats)"
check "GET /api/tips" 200 "$(code $BASE/api/tips)"
check "GET /api/guides/does-not-exist" 404 "$(code $BASE/api/guides/does-not-exist)"

echo "=== PREMIUM GATE (anonymous) ==="
LOCKED=$(curl -s $BASE/api/guides/negotiate-lower-bills | python3 -c "import sys,json; g=json.load(sys.stdin)['guide']; print(len(g['steps']), g['lockedSteps'])")
check "premium guide: 2 steps + 4 locked" "2 4" "$LOCKED"

echo "=== REGISTER / LOGIN / ME ==="
TS=$(date +%s)
check "register new user" 201 "$(code -X POST $BASE/api/auth/register -H 'Content-Type: application/json' -d "{\"name\":\"Audit Tester\",\"email\":\"audit-$TS@example.com\",\"password\":\"Audit-Pass-123\"}")"
check "register duplicate email" 409 "$(code -X POST $BASE/api/auth/register -H 'Content-Type: application/json' -d "{\"name\":\"Audit Tester\",\"email\":\"audit-$TS@example.com\",\"password\":\"Audit-Pass-123\"}")"
check "register weak password" 400 "$(code -X POST $BASE/api/auth/register -H 'Content-Type: application/json' -d "{\"name\":\"Weak\",\"email\":\"weak-$TS@example.com\",\"password\":\"short\"}")"
check "register bad email" 400 "$(code -X POST $BASE/api/auth/register -H 'Content-Type: application/json' -d "{\"name\":\"Bad Email\",\"email\":\"not-an-email\",\"password\":\"Audit-Pass-123\"}")"
check "register invalid JSON" 400 "$(code -X POST $BASE/api/auth/register -H 'Content-Type: application/json' -d 'not-json')"
check "login wrong password" 401 "$(code -X POST $BASE/api/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"audit-$TS@example.com\",\"password\":\"Wrong-Pass-999\"}")"
check "login ok" 200 "$(authcode $JAR1 -X POST $BASE/api/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"audit-$TS@example.com\",\"password\":\"Audit-Pass-123\"}")"
check "GET /api/auth/me (session)" 200 "$(authcode $JAR1 $BASE/api/auth/me)"
ANONME=$(curl -s $BASE/api/auth/me)
check "GET /api/auth/me (anon, user null)" "None" "$(echo "$ANONME" | python3 -c "import sys,json; print(json.load(sys.stdin)['user'])")"

echo "=== MEMBER FEATURES ==="
check "helpful vote on guide" 200 "$(authcode $JAR1 -X POST $BASE/api/guides/negotiate-lower-bills/helpful)"
check "helpful vote idempotent" 200 "$(authcode $JAR1 -X POST $BASE/api/guides/negotiate-lower-bills/helpful)"
check "helpful vote anon" 401 "$(code -X POST $BASE/api/guides/negotiate-lower-bills/helpful)"
CATID=$(curl -s $BASE/api/categories | python3 -c "import sys,json; print(json.load(sys.stdin)['categories'][0]['id'])")
check "submit tip" 201 "$(authcode $JAR1 -X POST $BASE/api/tips -H 'Content-Type: application/json' -d "{\"title\":\"Audit test tip\",\"content\":\"A tip submitted during the functional audit to verify moderation flow.\",\"categoryId\":\"$CATID\"}")"
check "submit tip anon" 401 "$(code -X POST $BASE/api/tips -H 'Content-Type: application/json' -d '{"title":"x","content":"y","categorySlug":"money-finance"}')"

# Pending tips are only visible in the staff moderation queue; approve it there.
JAR3="/tmp/audit-mod.jar"
MLOGIN=$(code -c $JAR3 -X POST $BASE/api/auth/login -H 'Content-Type: application/json' -d '{"email":"admin@lifeos.dev","password":"LifeOS-Demo-2026"}')
TIPID=$(curl -s -b $JAR3 -c $JAR3 "$BASE/api/admin/tips?status=pending" | python3 -c "import sys,json; d=json.load(sys.stdin); items=d.get('tips',d.get('items',[])); items=[t for t in items if t.get('title')=='Audit test tip']; print(items[0]['id'] if items else '')" 2>/dev/null)
if [ -z "$TIPID" ]; then
  TIPID=$(curl -s -b $JAR3 -c $JAR3 "$BASE/api/admin/tips" | python3 -c "import sys,json; d=json.load(sys.stdin); items=d.get('tips',d.get('items',[])); items=[t for t in items if t.get('title')=='Audit test tip']; print(items[0]['id'] if items else '')" 2>/dev/null)
fi
echo "      (mod login: $MLOGIN, tip id: $TIPID)"
if [ -n "$TIPID" ]; then
  check "admin approves tip" 200 "$(authcode $JAR3 -X PATCH $BASE/api/admin/tips/$TIPID -H 'Content-Type: application/json' -d '{"status":"approved"}')"
  check "approved tip publicly visible" "1" "$(curl -s "$BASE/api/tips" | python3 -c "import sys,json; d=json.load(sys.stdin); print(len([t for t in d.get('items',[]) if t.get('id')=='$TIPID']))")"
  check "vote on tip" 200 "$(authcode $JAR1 -X POST $BASE/api/tips/$TIPID/vote -H 'Content-Type: application/json' -d '{"value":1}')"
else
  FAIL=$((FAIL+1)); echo "FAIL  could not resolve submitted tip id in moderation queue"
fi

echo "=== TOOL CONFIGS ==="
CFG=$(curl -s -b $JAR1 -c $JAR1 -X POST $BASE/api/tool-configs -H 'Content-Type: application/json' -d '{"toolSlug":"pomodoro","name":"Audit preset","config":"{\"focus\":25}"}' -o /dev/null -w "%{http_code}")
check "create tool config" 201 "$CFG"
check "list tool configs" 200 "$(authcode $JAR1 $BASE/api/tool-configs)"
CFGLIST=$(curl -s -b $JAR1 -c $JAR1 $BASE/api/tool-configs)
CFGID=$(echo "$CFGLIST" | python3 -c "import sys,json; d=json.load(sys.stdin); items=d.get('items',d.get('configs',d if isinstance(d,list) else [])); print(items[0]['id'] if items else '')" 2>/dev/null)
echo "      (config id: $CFGID)"
if [ -n "$CFGID" ]; then
  check "delete tool config" 200 "$(authcode $JAR1 -X DELETE $BASE/api/tool-configs?id=$CFGID)"
else
  FAIL=$((FAIL+1)); echo "FAIL  could not resolve tool config id"
fi
check "tool configs anon" 401 "$(code $BASE/api/tool-configs)"

echo "=== PLAN UPGRADE + PREMIUM ACCESS ==="
check "upgrade to pro" 200 "$(authcode $JAR1 -X POST $BASE/api/account/plan -H 'Content-Type: application/json' -d '{"plan":"pro"}')"
FULL=$(curl -s -b $JAR1 -c $JAR1 $BASE/api/guides/negotiate-lower-bills | python3 -c "import sys,json; g=json.load(sys.stdin)['guide']; print(len(g['steps']), g['lockedSteps'])")
check "premium guide now unlocked" "6 0" "$FULL"
check "invalid plan value" 400 "$(authcode $JAR1 -X POST $BASE/api/account/plan -H 'Content-Type: application/json' -d '{"plan":"enterprise"}')"

echo "=== PASSWORD CHANGE + EXPORT + DELETE ==="
check "change password" 200 "$(authcode $JAR1 -X PATCH $BASE/api/account/password -H 'Content-Type: application/json' -d '{"current":"Audit-Pass-123","next":"Audit-Pass-456"}')"
check "login with new password" 200 "$(code -X POST $BASE/api/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"audit-$TS@example.com\",\"password\":\"Audit-Pass-456\"}")"
check "login with old password" 401 "$(code -X POST $BASE/api/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"audit-$TS@example.com\",\"password\":\"Audit-Pass-123\"}")"
check "export account data" 200 "$(authcode $JAR1 $BASE/api/account/export)"

echo "=== ADMIN ==="
check "admin login" 200 "$(authcode $JAR2 -X POST $BASE/api/auth/login -H 'Content-Type: application/json' -d '{"email":"admin@lifeos.dev","password":"LifeOS-Demo-2026"}')"
check "admin stats" 200 "$(authcode $JAR2 $BASE/api/admin/stats)"
check "admin users list" 200 "$(authcode $JAR2 $BASE/api/admin/users)"
check "admin guides list" 200 "$(authcode $JAR2 $BASE/api/admin/guides)"
check "admin tips queue" 200 "$(authcode $JAR2 $BASE/api/admin/tips)"
check "admin stats as member" 403 "$(authcode $JAR1 $BASE/api/admin/stats)"
check "admin users as member" 403 "$(authcode $JAR1 $BASE/api/admin/users)"
check "admin stats anonymous" 401 "$(code $BASE/api/admin/stats)"

echo "=== NEWSLETTER / CONSENT / ASSISTANT ==="
check "newsletter subscribe" 201 "$(code -X POST $BASE/api/newsletter -H 'Content-Type: application/json' -d "{\"email\":\"news-$TS@example.com\"}")"
check "newsletter duplicate (already)" 200 "$(code -X POST $BASE/api/newsletter -H 'Content-Type: application/json' -d "{\"email\":\"news-$TS@example.com\"}")"
check "newsletter bad email" 400 "$(code -X POST $BASE/api/newsletter -H 'Content-Type: application/json' -d '{"email":"nope"}')"
check "consent log" 201 "$(code -X POST $BASE/api/consent -H 'Content-Type: application/json' -d '{"analytics":true,"functional":true,"sessionKey":"audit-session-01"}')"
check "consent invalid" 400 "$(code -X POST $BASE/api/consent -H 'Content-Type: application/json' -d '{"analytics":"yes","functional":true,"sessionKey":"audit-session-01"}')"
ASSIST=$(code -X POST $BASE/api/ai/assistant -H 'Content-Type: application/json' -d '{"messages":[{"role":"user","content":"What tools does LifeOS offer?"}]}')
check "AI assistant replies" 200 "$ASSIST"

echo "=== RATE LIMITS ==="
RL=0
for i in $(seq 1 12); do
  C=$(code -X POST $BASE/api/auth/login -H 'Content-Type: application/json' -d '{"email":"rl-test@example.com","password":"Wrong-Pass-123"}')
  [ "$C" = "429" ] && RL=1 && break
done
check "login rate limit triggers 429" 1 "$RL"

echo "=== 404 PAGE ==="
check "unknown page returns 404" 404 "$(code $BASE/this-page-does-not-exist)"

echo ""
echo "================================"
echo "RESULTS: $PASS passed, $FAIL failed"
exit $([ $FAIL -eq 0 ] && echo 0 || echo 1)
