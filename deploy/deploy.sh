#!/usr/bin/env bash
# Build the app on the Umbrel box and roll it out to k3s.
# Usage: deploy/deploy.sh   (needs `ssh umbrel` to work)
# If umbrel.local does not resolve: UMBREL_HOST=192.168.68.77 deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."
TAG="$(date +%Y%m%d-%H%M%S)"
KUBECTL="docker exec -i k3s kubectl"
ssh() { command ssh ${UMBREL_HOST:+-o HostName=$UMBREL_HOST} "$@"; }

echo "→ Building simple-invoicing:$TAG on umbrel"
COPYFILE_DISABLE=1 tar --no-xattrs --exclude=node_modules --exclude=.next --exclude=.git --exclude='data/*.db*' -czf - . \
  | ssh umbrel "rm -rf ~/build-simple-invoicing && mkdir -p ~/build-simple-invoicing && tar -xzf - -C ~/build-simple-invoicing && docker build -q -t simple-invoicing:$TAG ~/build-simple-invoicing >/dev/null"
echo "→ Importing into k3s"
ssh umbrel "docker save simple-invoicing:$TAG | docker exec -i k3s ctr -n k8s.io images import - >/dev/null"

sed "s/IMAGE_TAG/$TAG/" deploy/k8s/simple-invoicing.yaml | ssh umbrel "$KUBECTL apply -f -"
ssh umbrel "$KUBECTL -n simple-invoicing rollout status deploy/simple-invoicing --timeout=180s"
echo "✓ Deployed $TAG → https://invoice.heyronmar.com"
