# BIZORA Android APK (`v1.0.0`)

This folder stores the compiled **BIZORA** Android APK (`bizora-1.0.0.apk`).

## Local App & Project Paths
- **Web App Entry**: `C:\Users\KPRCA\Desktop\bizora\index.html`
- **All-Modules App Hub**: `C:\Users\KPRCA\Desktop\bizora\bizora-hub.html`
- **Android Gradle Project**: `C:\Users\KPRCA\Desktop\bizora\android\`
- **Expected APK Output**: `C:\Users\KPRCA\Desktop\bizora\apk\bizora-1.0.0.apk`

## Download Compiled APK (Cloud Build — No Local SDK Required)
Because this PC does not currently have Java JDK, Gradle, or Android SDK installed, pushing to `main` automatically runs **GitHub Actions** (`.github/workflows/build-apk.yml`) to compile and sign `bizora-1.0.0.apk`:

- **GitHub Releases**: https://github.com/dharshanak26bscit-dev/bizora.app/releases/tag/v1.0.0
- **GitHub Actions Builds**: https://github.com/dharshanak26bscit-dev/bizora.app/actions

## Build Locally (If You Install Android Studio / Gradle)
```powershell
powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
```
Or open `C:\Users\KPRCA\Desktop\bizora\android\` in **Android Studio** and select **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
