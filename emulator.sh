set -eu
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
export ANDROID_AVD_HOME="$PWD/avd"
mkdir -p avd
if [[ ! -e avd/PiliTest.ini ]]; then
 echo no | "$ANDROID_HOME/cmdline-tools/latest/bin/avdmanager" create avd -n PiliTest -k 'system-images;android-31;google_apis;arm64-v8a'
fi
exec "$ANDROID_HOME/emulator/emulator" @PiliTest -port 5586 -no-window -no-audio -no-snapshot -gpu swiftshader_indirect -no-boot-anim -memory 2048
