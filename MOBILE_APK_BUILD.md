# Android APK & Installable PWA Build Guide — Swapno Kutheir (স্বপ্নকুঠির)

Swapno Kutheir supports two zero-rewrite distribution paths for Android & mobile buyers:

1. **Instant Installable PWA (Chrome / Android / iOS Safari)** — configured out of the box via `vite-plugin-pwa` with offline shell caching, `/api/*` network exclusion, and branded hanger icons (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`).
2. **Native Android `.apk` Package (Capacitor or Bubblewrap TWA)** — configured via `/capacitor.config.ts` (`appId: com.swapsnokutheir.app`).

---

## Option A — Build Standalone Android APK with Capacitor

Prerequisites on your local workstation or CI runner (GitHub Actions):
- Node.js 20+, Android Studio / Android SDK Platform Tools, and JDK 17+.

```bash
# 1. Install Capacitor CLI & Android runtime (run once)
npm install -D @capacitor/cli
npm install @capacitor/core @capacitor/android

# 2. Initialize Android project from capacitor.config.ts (first time only)
npx cap add android

# 3. Build web bundle + sync into Android project
npm run apk:prepare

# 4. Generate Debug or Signed Release APK
cd android
./gradlew assembleDebug
# Output: android/app/build/outputs/apk/debug/app-debug.apk

# Signed Release APK (after configuring android/app/build.gradle signingConfigs):
./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk
```

> Tip: When running against a hosted API server (`https://swapsnokutheir.com`), configure `server.url` in `capacitor.config.ts` or proxy `/api` calls cleanly so live orders, OTP verification, and LIZA voice work seamlessly on devices.

---

## Option B — Trusted Web Activity (TWA) APK via Bubblewrap (Zero Native Maintenance)

Once your storefront is deployed over HTTPS (`https://swapsnokutheir.com`):

```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest=https://swapsnokutheir.com/manifest.webmanifest
bubblewrap build
# Generates signed app-release-signed.apk + Play Store AAB automatically from the live PWA manifest
```
