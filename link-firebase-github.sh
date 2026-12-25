#!/usr/bin/env bash
# One-time keyless GitHub Actions authentication for SPYALDO Firebase Hosting.
# No private keys, no billing, no Windows access, no deployment or deletion.
set -euo pipefail
PROJECT=spyaldo-site
NUMBER=165787755171
ACCOUNT=spyaldo-hosting-ci
SA="$ACCOUNT@$PROJECT.iam.gserviceaccount.com"
POOL=spyaldo-gh-hosting
PROVIDER=github-main
REPO_ID=1511685617
OWNER_ID=274095246
ISSUER=https://token.actions.githubusercontent.com
CONDITION="assertion.repository_id == '$REPO_ID' && assertion.repository_owner_id == '$OWNER_ID' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref == 'spyaldo/spyaldo.github.io/.github/workflows/firebase-hosting.yml@refs/heads/main' && (assertion.event_name == 'push' || assertion.event_name == 'workflow_dispatch')"
echo "Checking your SPYALDO project..."
test "$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')" = "$NUMBER" || { echo "Wrong Firebase project. Stopping."; exit 1; }
echo "Enabling identity APIs (no billing changes)..."
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com --project="$PROJECT" --quiet
echo "Creating a dedicated hosting-only deployment identity..."
if ! gcloud iam service-accounts describe "$SA" --project="$PROJECT" >/dev/null 2>&1; then
  gcloud iam service-accounts create "$ACCOUNT" --project="$PROJECT" --display-name="SPYALDO Hosting CI" --description="Keyless GitHub Actions deployment of the SPYALDO static website only" --quiet
fi
if ! gcloud iam workload-identity-pools describe "$POOL" --project="$PROJECT" --location=global >/dev/null 2>&1; then
  gcloud iam workload-identity-pools create "$POOL" --project="$PROJECT" --location=global --display-name="SPYALDO GitHub Hosting" --quiet
fi
if ! gcloud iam workload-identity-pools providers describe "$PROVIDER" --project="$PROJECT" --location=global --workload-identity-pool="$POOL" >/dev/null 2>&1; then
  gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" --project="$PROJECT" --location=global --workload-identity-pool="$POOL" --display-name="SPYALDO main branch" --issuer-uri="$ISSUER" --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" --attribute-condition="$CONDITION" --quiet
fi
echo "Validating the repository restriction..."
PROVIDER_JSON="$(gcloud iam workload-identity-pools providers describe "$PROVIDER" --project="$PROJECT" --location=global --workload-identity-pool="$POOL" --format=json)"
PROVIDER_JSON="$PROVIDER_JSON" CONDITION="$CONDITION" ISSUER="$ISSUER" python3 - <<'PY'
import os,json,sys
p=json.loads(os.environ["PROVIDER_JSON"])
assert p.get("attributeCondition")==os.environ["CONDITION"], "Unexpected existing provider restriction; stopped safely"
assert p.get("oidc",{}).get("issuerUri")==os.environ["ISSUER"], "Unexpected provider issuer"
assert p.get("attributeMapping",{}).get("attribute.repository_id")=="assertion.repository_id", "Unexpected repository mapping"
assert not p.get("disabled"), "Provider is disabled"
PY
echo "Granting restricted deploy permissions..."
for ROLE in roles/firebasehosting.admin roles/serviceusage.apiKeysViewer roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" --role="$ROLE" --condition=None --quiet --format=none
done
gcloud iam service-accounts add-iam-policy-binding "$SA" --project="$PROJECT" --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/$POOL/attribute.repository_id/$REPO_ID" --condition=None --quiet --format=none
echo "READY: SPYALDO GitHub Actions can deploy to Firebase securely."
echo "No passwords or service account keys were created."
