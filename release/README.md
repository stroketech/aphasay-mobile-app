# AphaSay 1.0.0 release review

**Hold distribution.** This change builds on [PR #1](https://github.com/stroketech/aphasay-mobile-app/pull/1) at 80b118b. Main at 28f29e0 fails npm ci because VisionCamera 5 is requested and 4.7.3 is locked. Retarget after #1 lands and repeat verification. PR #3 is an isolated prototype. No HealStroke runtime, identity, activity schema or sync changes. Recheck each app's consent and data boundaries with the HealStroke owner before integrating #2 or shared identity. Do not promote prototype features.

## Review packet

[English listing](en-US.json) · [iOS icon](../assets/ios-store.png) · [Play icon](play-icon.png) · [Play feature graphic](play-feature.png) · [Privacy worksheet](privacy.md)

Rebuild icons with `node release/icons.cjs` from the repository root. Capture [feature.html](feature.html) at 1024 × 500 CSS pixels, scale 1, with the Play icon beside it. Keep the PNG opaque.

| Review viewport | Quick Phrases | Role | Privacy |
| --- | --- | --- | --- |
| 1080 × 1920 | [Phrases](previews/1080-Phrases.png) | [Caregiver](previews/1080-Role.png) | [Privacy](previews/1080-Permissions.png) |
| 1320 × 2868 | [Phrases](previews/1320-Phrases.png) | [Caregiver](previews/1320-Role.png) | [Privacy](previews/1320-Permissions.png) |
| 2064 × 2752 | [Phrases](previews/2064-Phrases.png) | [Caregiver](previews/2064-Role.png) | [Privacy](previews/2064-Permissions.png) |

These are **review-only browser screenshots** of the source components rendered with React Native Web and Paper. Navigation, stores, native APIs and icons used test adapters. Native bars, insets, fonts and permissions require device verification. No real people, recordings, keys or contacts were used. Browser checks selected Caregiver, simulated camera denial, continued, skipped profile and reached Enter AphaSay at all three sizes.

## Local verification

Use a disposable clean checkout. Prebuild regenerates native directories. No cloud builds, submissions or provider calls are needed.

```sh
npm ci --no-audit --no-fund
npx --no-install tsc --noEmit
CI=1 EXPO_OFFLINE=1 npx --no-install expo prebuild --clean --no-install
REQUIRE_NATIVE=1 npm run test:release
CI=1 EXPO_OFFLINE=1 npx --no-install expo export --platform android --platform ios --max-workers 2
```

- [x] Clean install, TypeScript, both prebuild targets, eight release tests and both Metro/Hermes exports. Android prebuild copied both .task files with noCompress. Generated iOS purpose strings and Android manifest checked before native dependency merging.
- [ ] Confirm EAS project owner, remote versions, signing team, package ownership, entitlements and credentials for com.aphasay.mobile. No project ID or historical cloud builds were verified. Preview is internal APK/device iOS. Simulator is for iOS only. Production uses store distribution, remote increments and Android AAB. There is no submit profile.
- [ ] Check current store SDK and target requirements against the actual build image and Expo 54 / RN 0.81.5. Confirm VisionCamera 4, Worklets, MediaPipe and New Architecture link on both platforms. Verify iOS bundles both models, Android native libraries support 16 KB pages, installed icons and light mode look correct, and a fresh install and upgrade launch offline.
- [ ] Exercise small and large phones on minimum and current supported OS versions, iPad portrait/landscape and Android tablet. Test safe areas, edge-to-edge system bars, keyboard dismissal, Android back, switch control, largest text, VoiceOver and TalkBack.
- [ ] Test both roles, skip without prompts, deny or revoke camera, resume from Settings, allow microphone only on use, try approximate location and location off. Verify Selfie recovers if camera was skipped. Skip profile, restart, then use Speak → Set up profile. Confirm first save creates and subsequent edits retain the profile.
- [ ] Complete the privacy worksheet, approved public policy and support links, age/content ratings, Google Health apps declaration, Apple review notes and applicable account deletion checks. Record reviewer, date, OS, build ID and redacted evidence per gate.
- [ ] **Clinical hold.** Qualified stroke clinician and speech-language pathologist must review FAST thresholds, failure states, emergency copy, Selfie exercises, AI suggestions and store claims. Obtain regulatory review for each intended market. Disable unapproved flows before distribution. The app uses 911 and ResultScreen waits for location before dialing. Require an immediate independent emergency path, localized fallback and simulated tests with a stalled location provider and no dialer. Never place a live test call.
- [ ] Verify actual phrase playback without provider credentials. QuickPhraseEditorScreen currently returns without persisting. Fix or remove the Add Phrase affordance and saving instructions before capture. Test a synthetic phrase across restart. Avoid unsupported voice cloning, offline, efficacy or diagnosis claims.
- [ ] Recapture native screens from the reviewed binary on a clean fixture. Lead with Speak → Quick Phrases, then a verified playback interaction, followed by optional setup and privacy. Exclude personal data, debug banners, unsupported controls and clinical results. Verify every pixel size and languages against the live consoles.
- [ ] Release owner reviews all evidence and separately authorizes any build or submission. No automatic release.

[Expo build profiles](https://docs.expo.dev/build/eas-json/) · [Apple screenshots](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/) · [Play assets](https://support.google.com/googleplay/android-developer/answer/9866151?hl=en) · [Stroke warning signs](https://www.stroke.org/en/about-stroke/stroke-symptoms)
