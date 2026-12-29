#!/bin/sh
cd "$(dirname "$0")" || exit 1
ip=$(ip route get 1.1.1.1 | sed -n 's/.* src \([0-9.]*\).*/\1/p')
[ -n "$ip" ] || { echo "Connect to Wi-Fi first."; exit 1; }
npx --no-install supabase start -x studio,imgproxy,storage-api,realtime,logflare,vector,postgres-meta,edge-runtime,mailpit,supavisor >/dev/null || exit 1
echo "App server: $ip. Scan the QR code with an iPhone on the same Wi-Fi. Ctrl+C stops the app, 'npx supabase stop' stops the database."
EXPO_PUBLIC_SUPABASE_URL="http://$ip:54321" exec npx expo start --lan "$@"
