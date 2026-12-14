#!/bin/bash
# Fetch the site's GCDN bot-bypass token so post-deploy tests aren't served
# Pantheon's bot challenge (HTTP 403 "Just a moment...").
# Needs an authenticated Terminus. Usage: pantheon-bot-bypass.sh <site>
# See https://docs.pantheon.io/guides/nextgen-gcdn
set -uo pipefail

site="${1:?site name required}"

if ! terminus self:plugin:install pantheon-systems/terminus-gcdn-plugin >/dev/null; then
    echo "::warning::Could not install terminus-gcdn-plugin; running tests without a bot-bypass token."
    exit 0
fi

if ! json=$(terminus gcdn:bot-bypass "$site" --format=json --fields=role,token,header_name 2>/dev/null); then
    echo "::warning::Could not fetch a bot-bypass token for $site; running tests without one."
    exit 0
fi

token=$(jq -r '[.[] | select(.role == "current")][0].token // empty' <<<"$json")
header=$(jq -r '[.[] | select(.role == "current")][0].header_name // empty' <<<"$json")

if [ -z "$token" ] || [ -z "$header" ]; then
    echo "::warning::No current bot-bypass token returned for $site; running tests without one."
    exit 0
fi

echo "::add-mask::$token"
{
    echo "PANTHEON_BOT_BYPASS_HEADER=$header"
    echo "PANTHEON_BOT_BYPASS_TOKEN=$token"
} >> "$GITHUB_ENV"
echo "Bot-bypass token set (header: $header)."
