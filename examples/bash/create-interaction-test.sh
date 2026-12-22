#!/bin/bash

set -e

SCRIPT="$(dirname "$0")/../interaction-test.json"
TEST_LOCATION=Sydney # To get a list of possible test locations, run `calibre synthetic locations`

echo "+++ Running Interaction Test (Location: $TEST_LOCATION)"
RESULTS=$(calibre test create --script="$SCRIPT" --name="View pricing" --runs=3 --json --location="$TEST_LOCATION")

echo "$RESULTS" | jq --raw-output '.metrics[] | .name as $step | .metrics[] | "\($step) \(.name): \(.median)"'
