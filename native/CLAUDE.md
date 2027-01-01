# The native iPhone shell (`native/`)

A Capacitor 8 shell that loads the **live** GitHub Pages site (`server.url` in `capacitor.config.json`), so web changes reach it without a rebuild. People install the web app instead; prefer web-side changes, and don't propose work here.

- `app/services/natif.js` checks `NATIVE` and each plugin before acting, and fails silently in the browser: haptics, local notifications, keep-awake, HealthKit, screen orientation, Files backups, share sheet. `plugins/tako-transcribe` (on-device transcription) has been unused by the web side since 2.58.
- `.github/workflows/ios.yml` builds an unsigned `.ipa` on macOS (only when `native/**` changes) and publishes it to the `ios` release for sideloading. Changing `native/` therefore means a new app build for users.
- The native app (bundle `fr.nabbou.kuzushi`) and the home-screen web app each have **their own storage**; data moves only through export and import. A new `.ipa` is installed over the old one, **never after deleting it**: deleting wipes all the data. A free Apple ID limits app IDs per 7 days, and the signature must be renewed.
