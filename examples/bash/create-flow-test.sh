#!/bin/bash

set -e

STEPS="$(dirname "$0")/../flow-test.json"
TEST_LOCATION=Sydney # To get a list of possible test locations, run `calibre synthetic locations`

echo "+++ Running Flow Test (Location: $TEST_LOCATION)"
RESULTS=$(calibre flow create "$STEPS" --name="View pricing" --runs=3 --json --location="$TEST_LOCATION")

echo "$RESULTS" | jq --raw-output '.metrics[] | .name as $step | .metrics[] | "\($step) \(.name): \(.median)"'
