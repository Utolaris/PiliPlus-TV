#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
sdk=${ANDROID_HOME:-/opt/homebrew/share/android-commandlinetools}
export PATH="$sdk/build-tools/36.0.0:$PATH"
lib="$sdk/platforms/android-36/android.jar"
[[ -d work ]] || cp -R ../BBLL1.5.2/apktool work
mkdir -p classes dex
bun patch.ts
mkdir -p work/res/drawable-nodpi
swift Icons.swift
javac -source 8 -target 8 -bootclasspath "$lib" -d classes Api.java
d8 --lib "$lib" --min-api 21 --output dex classes/tv/piliplus/Api.class
cp dex/classes.dex work/classes3.dex
apktool b work -o unsigned.apk
unzip -Z1 unsigned.apk | grep '^classes3.dex$' || (cd dex; cp classes.dex classes3.dex; zip -q ../unsigned.apk classes3.dex)
zipalign -f -P 16 4 unsigned.apk aligned.apk
apksigner sign --ks "$HOME/.android/debug.keystore" --ks-key-alias androiddebugkey --ks-pass pass:android --out ../PiliPlus-TV.apk aligned.apk
apksigner verify --verbose ../PiliPlus-TV.apk
zipalign -c -P 16 4 ../PiliPlus-TV.apk
aapt dump badging ../PiliPlus-TV.apk | grep -E '^package:|^application-label:|^leanback-launchable'
