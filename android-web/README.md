# Swipr for Android

The signed Android launcher opens https://swipr-35069.web.app/ as a Trusted Web Activity. Browser storage, microphone permission, Google login and App Check use that origin. Use a current version of Chrome. If verification is unavailable, a browser toolbar may appear. This project does not include native phone audio routing or offline operation.

## Rebuild

Use JDK 21, Gradle 8.14.3 and Android SDK 36. Set ANDROID_HOME to the Android SDK path. From the project root run `gradle -p android-web assembleRelease`. The build produces `android-web/build/outputs/apk/release/Swipr-release.apk`. Increase versionCode for every published update. Verify the file with Android SDK Build Tools using `apksigner verify --verbose --print-certs`.

The release key and its password are in the Mac user's private directory `~/.android/swipr-release/`. Back them up securely outside the repository. Never upload them or send them with the APK. Use the same signing identity to update installed copies. The public certificate fingerprint in `public/.well-known/assetlinks.json` must match the APK.

## Phone checks

Install on Android 7 or newer. Open Swipr, sign in, confirm Home and Explore load, and check microphone permission and audio with a second account. A browser toolbar may indicate that Chrome has not yet verified the website association. Test Google sign-in, Back navigation and cold launch after closing the browser.
