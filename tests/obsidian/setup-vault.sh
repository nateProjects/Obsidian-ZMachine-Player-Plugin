#!/bin/bash
# Creates a throwaway vault with Zork I and the built plugin, registered as Obsidian's open vault.
set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
VAULT="${VAULT:-/tmp/zmp-obsidian-vault}"
rm -rf "$VAULT"
mkdir -p "$VAULT/Games" "$VAULT/.obsidian/plugins/z-machine-player"
cp "$ROOT/tests/fixtures/zork1.z3" "$VAULT/Games/"
cp "$ROOT"/{main.js,manifest.json,styles.css} "$VAULT/.obsidian/plugins/z-machine-player/"
echo '["z-machine-player"]' > "$VAULT/.obsidian/community-plugins.json"
echo "{\"dfrotzPath\":\"${DFROTZ:-/usr/games/dfrotz}\"}" > "$VAULT/.obsidian/plugins/z-machine-player/data.json"
mkdir -p ~/.config/obsidian
echo "{\"vaults\":{\"a1b2c3d4e5f6a7b8\":{\"path\":\"$VAULT\",\"ts\":$(date +%s)000,\"open\":true}}}" > ~/.config/obsidian/obsidian.json
echo "Vault ready at $VAULT"
