#!/bin/sh
# Builds dist/deck/Icebound-SteamDeck.AppImage. Runs on Linux and downloads Electron.
set -eu
cd "$(dirname "$0")/.."
npm run -s build
cp dist/icebound.html app/deck/icebound.html
cd app/deck
npm install --no-audit --no-fund
npm run dist
ls -l ../../dist/deck/*.AppImage
