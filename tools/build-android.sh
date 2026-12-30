#!/bin/sh
# Builds dist/icebound.apk without Android Studio.
#
# Needs: aapt, zipalign, apksigner, dalvik-exchange and a JDK. On Ubuntu:
#   apt install aapt zipalign apksigner dalvik-exchange default-jdk-headless
# ANDROID_JAR  Android 11's classes and resources. Robolectric's android-all 11 jar from Maven
#              Central works. The aapt that Ubuntu ships cannot read newer ones
# KEYSTORE     the signing key. Its password is in KEYSTORE_PASS. Phones only accept an update
#              signed with the same key, so keep it safe and out of this repo.
set -eu
cd "$(dirname "$0")/.."
: "${ANDROID_JAR:?}" "${KEYSTORE:?}" "${KEYSTORE_PASS:?}"
export KEYSTORE_PASS
VERSION=$(node -p "require('./package.json').version")
CODE=$(node -p "const [a,b,c]=require('./package.json').version.split('.');a*10000+b*100+ +c")
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
npm run -s build
mkdir -p "$W/assets" "$W/classes" "$W/gen"
cp dist/icebound.html app/android/probe.html "$W/assets/"
aapt package -f -m -J "$W/gen" -M app/android/AndroidManifest.xml -S app/android/res -A "$W/assets" -I "$ANDROID_JAR" --version-code "$CODE" --version-name "$VERSION" -F "$W/raw.apk"
javac -nowarn -Xlint:-options --release 8 -classpath "$ANDROID_JAR" -d "$W/classes" app/android/src/com/northcountry/icebound/*.java
dalvik-exchange --dex --min-sdk-version=26 --output="$W/classes.dex" "$W/classes"
(cd "$W" && aapt add raw.apk classes.dex >/dev/null)
zipalign -f -p 4 "$W/raw.apk" "$W/aligned.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASS --min-sdk-version 26 --out dist/icebound.apk "$W/aligned.apk"
rm -f dist/icebound.apk.idsig
apksigner verify --min-sdk-version 26 --print-certs dist/icebound.apk | head -2
ls -l dist/icebound.apk
