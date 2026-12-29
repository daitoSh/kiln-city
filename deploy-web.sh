#!/bin/sh
set -e
cd "$(dirname "$0")"
export EXPO_PUBLIC_SUPABASE_URL=https://xtfviuomwbdujlwvvqhe.supabase.co
export EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_OGaK0w4FhlPtAX8u-l973A__urwF7c3
npx expo export -p web -c --output-dir dist
grep -rq 127.0.0.1:54321 dist && { echo "The build points at the local database. Stopped."; exit 1; }
if [ -d dist/assets/node_modules ]; then
  mv dist/assets/node_modules dist/assets/vendor
  grep -rl assets/node_modules dist --include='*.js' --include='*.html' --include='*.css' | xargs -r sed -i 's#assets/node_modules#assets/vendor#g'
fi
npx vercel link --yes --project kiln-city --cwd dist
npx vercel deploy --prod --yes --cwd dist
