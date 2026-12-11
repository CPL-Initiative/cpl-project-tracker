#!/bin/bash
# usage: fetch.sh URL name ; polite GET, logs status
UA='Mozilla/5.0 (X11; Linux x86_64) COBI-research'
u="$1"; n="$2"
code=$(curl -sSL -A "$UA" -o "$n.body" -D "$n.hdr" -w "%{http_code} %{size_download} %{content_type}" "$u")
echo "$(date '+%F %T %Z') $code $u -> $n.body" >> http_status_log.txt
echo "$code $u"
sleep 2
