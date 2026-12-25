#!/usr/bin/env bash
# Publishes the public SPYALDO GitHub website to an available Firebase Hosting ID.
# Nothing is deleted; GitHub Pages remains published. No billing or credentials required by script.
set -euo pipefail
if ! command -v firebase >/dev/null; then
  echo "Open Google Cloud Shell (Firebase CLI is preinstalled there)." >&2
  exit 1
fi
echo "Checking your Firebase projects..."
PROJECTS_JSON="$(firebase projects:list --json)"
PROJECT="$(PROJECTS_JSON="$PROJECTS_JSON" python3 - <<'PY'
import json, os, sys
j=json.loads(os.environ["PROJECTS_JSON"])
r=j.get("result",[])
if isinstance(r,dict):r=r.get("projects",[])
exact=[p for p in r if p.get("projectId")=="spyaldo-site"]
matches=exact or [p for p in r if str(p.get("displayName","")).strip().lower()=="spyaldo"]
if len(matches)!=1:
 print("Could not identify a unique SPYALDO Firebase project. No changes made.",file=sys.stderr);sys.exit(1)
print(matches[0]["projectId"])
PY
)"
echo "Using Firebase project: $PROJECT"
SITE=spyaldo
SITES_JSON="$(firebase hosting:sites:list --project "$PROJECT" --json)"
if SITES_JSON="$SITES_JSON" SITE="$SITE" python3 - <<'PY'
import json,os,sys
j=json.loads(os.environ["SITES_JSON"])
r=j.get("result",[])
if isinstance(r,dict):r=r.get("sites",[])
wanted=os.environ["SITE"]
sys.exit(0 if any(str(s.get("name","")).split("/")[-1]==wanted or s.get("site")==wanted or s.get("siteId")==wanted for s in r) else 1)
PY
then
 echo "SPYALDO site already exists under your project."
else
 echo "Reserving spyaldo.web.app..."
 firebase hosting:sites:create "$SITE" --project "$PROJECT" || { echo "Could not reserve spyaldo.web.app. No website was overwritten." >&2; exit 1; }
fi
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
git clone --depth 1 -q https://github.com/spyaldo/spyaldo.github.io.git "$WORK/repo"
cd "$WORK/repo"
mkdir -p public/assets
cp index.html style.css main.js content.json robots.txt sitemap.xml public/
for file in assets/*.b64; do base64 --decode "$file" > "public/assets/$(basename "$file" .b64)"; done
cp assets/OFL-*.txt public/assets/
python3 - <<'PY'
from pathlib import Path
p=Path("public/main.js")
s=p.read_text()
old="parent=spyaldo.github.io&autoplay=false"
new="parent=spyaldo.github.io&parent=spyaldo.web.app&autoplay=false"
if old not in s:
    if new not in s:raise SystemExit("Twitch embed wasn't recognized; stopped before publishing.")
else:p.write_text(s.replace(old,new))
# Keep source site's canonical URL, so the duplicate does not split search ranking.
PY
cat > firebase.json <<'JSON'
{"hosting":{"site":"spyaldo","public":"public","ignore":["firebase.json","**/.*","**/node_modules/**"],"headers":[{"source":"**/*.html","headers":[{"key":"Cache-Control","value":"no-cache"}]},{"source":"**/*.json","headers":[{"key":"Cache-Control","value":"no-cache"}]}]}}
JSON
echo "Publishing your existing site..."
firebase deploy --only hosting --project "$PROJECT" --non-interactive
echo "FINISHED: https://spyaldo.web.app/"
