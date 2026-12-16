# Cipher-Updates

Update channel for the Cipher main app only (not internal, not Cipher Admin).

- The app checks `latest.json` on `main`:
  https://raw.githubusercontent.com/Flash-Team-1/Cipher-Updates/main/latest.json
- Each release is tagged `v<versionName>` with ABI split APK assets:
  `Cipher-<versionName>-arm64-v8a.apk`, `-armeabi-v7a.apk`, `-x86_64.apk`.
  The app downloads only its device ABI split and verifies SHA-256.
- `latest.json` format:
  ```json
  {
    "versionCode": 183701,
    "versionName": "8.37.54",
    "url": "https://github.com/Flash-Team-1/Cipher-Updates/releases/download/v8.37.54/Cipher-8.37.54-arm64-v8a.apk",
    "sha256sum": "<hex sha256 of arm64 apk>",
    "uploadTimestamp": 0,
    "abiUrls": {"arm64-v8a": "...", "armeabi-v7a": "...", "x86_64": "..."},
    "abiSha256sums": {"arm64-v8a": "...", "armeabi-v7a": "...", "x86_64": "..."}
  }
  ```
- Publishing is done by the Cipher-Android main workflow when the
  `CIPHER_UPDATES_TOKEN` and stable keystore secrets are configured.
  Ephemeral-signed builds are never published as updates.
