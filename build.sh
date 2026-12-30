#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
sdk=${ANDROID_HOME:-/opt/homebrew/share/android-commandlinetools}
export PATH="$sdk/build-tools/36.0.0:$PATH"
lib="$sdk/platforms/android-36/android.jar"
if [[ -d work/smali/com/google/firebase ]]; then
  mv work "$(mktemp -d)/legacy-work"
fi

# Restore upstream files even when a previous patch has been retired.
rsync -a --exclude=/smali/com/microsoft/appcenter --exclude=/smali/com/google/firebase \
    --exclude=/smali/com/xx/blbl/ui/k.smali ../BBLL1.5.2/apktool/ work/
mkdir -p classes dex
rm -f classes/tv/piliplus/{Api,Tv,Motion,Resume,Rows,Loading}*.class
bun patch.ts
mkdir -p work/res/drawable-nodpi
swift Icons.swift
javac -source 8 -target 8 -bootclasspath "$lib" -d classes Api.java Tv.java Motion.java Resume.java Rows.java Loading.java compileOnly/E.java
d8 --lib "$lib" --min-api 21 --output dex classes/tv/piliplus/Api.class classes/tv/piliplus/Tv*.class classes/tv/piliplus/Motion*.class classes/tv/piliplus/Resume*.class classes/tv/piliplus/Rows.class classes/tv/piliplus/Loading*.class
cp dex/classes.dex work/classes3.dex
apktool b work -o unsigned.apk
unzip -Z1 unsigned.apk | grep '^classes3.dex$' || (cd dex; cp classes.dex classes3.dex; zip -q ../unsigned.apk classes3.dex)
zipalign -f -P 16 4 unsigned.apk aligned.apk
apksigner sign --ks "$HOME/.android/debug.keystore" --ks-key-alias androiddebugkey --ks-pass pass:android --out ../PiliPlus-TV.apk aligned.apk
apksigner verify --verbose ../PiliPlus-TV.apk
zipalign -c -P 16 4 ../PiliPlus-TV.apk
aapt dump badging ../PiliPlus-TV.apk | grep -E '^package:|^application-label:|^leanback-launchable'
