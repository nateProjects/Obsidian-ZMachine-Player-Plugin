#!/bin/bash
# Starts (or restarts) Obsidian on virtual display :99 with remote debugging on port 9222.
OBSIDIAN="${OBSIDIAN:?set OBSIDIAN to the extracted obsidian binary}"
pkill -f "obsidian --no-sandbox" ; pkill -x Xvfb ; sleep 1
Xvfb :99 -screen 0 1400x900x24 >/dev/null 2>&1 &
sleep 1
DISPLAY=:99 nohup "$OBSIDIAN" --no-sandbox --disable-gpu --remote-debugging-port=9222 > /tmp/obsidian.log 2>&1 &
for i in $(seq 1 40); do curl -s localhost:9222/json/version >/dev/null && break; sleep 0.5; done
sleep 4
curl -s localhost:9222/json | grep '"title"'
