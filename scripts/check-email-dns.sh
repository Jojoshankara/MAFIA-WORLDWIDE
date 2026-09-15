#!/usr/bin/env bash
# ============================================================
# Does mail from this domain stand a chance of being delivered?
#
# A sending domain is three DNS records, and a mailbox provider
# will quietly bin your password resets if they are missing or
# wrong. Run this after adding them, and again in an hour —
# DNS takes time to spread.
# ============================================================
set -u
DOMAIN="${1:-mafiawrldwideclothing.com}"
DKIM_SELECTOR="${2:-resend}"

pass=0; fail=0
ok()   { printf '  \033[32mPASS\033[0m  %s\n' "$1"; pass=$((pass+1)); }
bad()  { printf '  \033[31mFAIL\033[0m  %s\n' "$1"; fail=$((fail+1)); }
note() { printf '        %s\n' "$1"; }

echo "Checking mail DNS for $DOMAIN"
echo

# ---- SPF: which servers may send as this domain ----
echo "SPF"
spf=$(dig +short TXT "$DOMAIN" | tr -d '"' | grep -i '^v=spf1' | head -1)
if [ -z "$spf" ]; then
  bad "no SPF record"
  note "add TXT @  ->  v=spf1 include:amazonses.com include:zohomail.com ~all"
else
  ok "found: $spf"
  # More than one SPF record is worse than none: receivers reject the lot.
  count=$(dig +short TXT "$DOMAIN" | tr -d '"' | grep -ci '^v=spf1')
  [ "$count" -gt 1 ] && bad "$count SPF records — there must be exactly one"
fi
echo

# ---- DKIM: the signature that proves the mail is really yours ----
echo "DKIM ($DKIM_SELECTOR selector)"
dkim=$(dig +short TXT "${DKIM_SELECTOR}._domainkey.${DOMAIN}" | head -1)
if [ -z "$dkim" ]; then
  bad "no DKIM record at ${DKIM_SELECTOR}._domainkey.${DOMAIN}"
  note "your email provider gives you this value when you add the domain"
else
  ok "present (${#dkim} chars)"
fi
echo

# ---- DMARC: what to do with mail that fails the two above ----
echo "DMARC"
dmarc=$(dig +short TXT "_dmarc.${DOMAIN}" | tr -d '"' | head -1)
if [ -z "$dmarc" ]; then
  bad "no DMARC record"
  note "add TXT _dmarc  ->  v=DMARC1; p=none; rua=mailto:postmaster@${DOMAIN}"
  note "start at p=none so nothing is rejected while you watch the reports"
else
  ok "found: $dmarc"
fi
echo

# ---- MX: unrelated to sending, but worth knowing ----
echo "MX (receiving)"
mx=$(dig +short MX "$DOMAIN" | head -3)
[ -n "$mx" ] && ok "$(echo "$mx" | tr '\n' ' ')" || note "none — this domain receives no mail"
echo

echo "----------------------------------------"
printf '%d passed, %d failed\n' "$pass" "$fail"
[ "$fail" -eq 0 ] && echo "Ready to send." || echo "Fix the failures above, then re-run."
exit 0
