#!/bin/bash
set -e

echo "=== 1. Checking / Installing Java ==="
if ! command -v java &> /dev/null; then
    echo "Installing OpenJDK 17..."
    DEBIAN_FRONTEND=noninteractive apt-get update -qq
    DEBIAN_FRONTEND=noninteractive apt-get install -y -qq -o Dpkg::Options::="--force-confdef" -o Dpkg::Options::="--force-confold" --no-install-recommends openjdk-17-jdk-headless
fi
java -version

echo "=== 2. Setting up Android SDK ==="
export ANDROID_HOME=/opt/android-sdk
mkdir -p "$ANDROID_HOME/cmdline-tools"

if [ ! -d "$ANDROID_HOME/cmdline-tools/latest" ]; then
    echo "Downloading Android Command Line Tools..."
    cd /tmp
    curl -sL https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -o cmd.zip
    unzip -q cmd.zip
    mv cmdline-tools "$ANDROID_HOME/cmdline-tools/latest"
    rm -f cmd.zip
fi

export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"

if [ ! -d "$ANDROID_HOME/platforms/android-34" ] || [ ! -d "$ANDROID_HOME/build-tools/34.0.0" ]; then
    echo "Installing platforms;android-34 and build-tools;34.0.0..."
    yes | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" --licenses >/dev/null 2>&1 || true
    yes | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "platforms;android-34" "build-tools;34.0.0" >/dev/null 2>&1
fi

echo "sdk.dir=/opt/android-sdk" > /app/applet/android/local.properties

echo "=== 3. Syncing Web Build to Capacitor ==="
cd /app/applet
npm run build
npx cap sync android

echo "=== 4. Building Debug APK with Gradle ==="
cd /app/applet/android
chmod +x gradlew
./gradlew assembleDebug --no-daemon

echo "=== 5. Checking APK Output ==="
APK_SOURCE="/app/applet/android/app/build/outputs/apk/debug/app-debug.apk"
if [ -f "$APK_SOURCE" ]; then
    mkdir -p /app/applet/apk-release
    cp "$APK_SOURCE" /app/applet/apk-release/app-debug.apk
    cp "$APK_SOURCE" /app/applet/app-debug.apk
    echo "APK_BUILD_SUCCESS"
    ls -lh "$APK_SOURCE"
    ls -lh /app/applet/app-debug.apk
else
    echo "APK_BUILD_FAILED_FILE_NOT_FOUND"
    exit 1
fi
