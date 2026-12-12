# Talk recording review

Audited main at 28f29e0. PRs #1 and #3 concern MediaPipe and practice recommendations. Issues #2, #4–#8 cover adjacent work. Keep audio, paths, transcripts and suggestions outside HealStroke, shared runtime events and identity payloads. Any future exchange requires a separate review with HealStroke maintainers and specific user consent.

## What changed

Talk formerly auto-stopped after two quiet seconds, invoked transcription and contextual reconstruction, then persisted the URI and text. The on-device transcription service is a stub. The new flow waits for a manual stop, plays the local clip and offers an optional online request. The existing OpenAI key is required for that request. The provider receives the clip and subsequent transcript without profile, routine, family or earlier sessions. Cancelling cannot retract submitted data.

Suggested messages use system speech on demand. The configured system voice may depend on the device and its settings. Talk no longer invokes cloud or cloned voices for readback. Only explicit text saves enter the existing app-wide AsyncStorage history, including suggestion alternatives and model confidence. That confidence concerns wording. It is not a clinical measure. The caregiver dashboard reads a count. No audio URI is saved. Clearing history attempts to remove legacy Expo recordings and retains failed local entries for retry.

Normal departure invokes cleanup. A process kill, OS suspension or failed deletion during unmount may leave cache files. Do not bulk sweep the shared Expo directory because other features use it. Track enrollment separately in #13 and Fast Check in #14.

## Verification

Run `node --test tests/talk.test.cjs` with the project TypeScript dependency installed. Screens below show the Talk component in Chromium at 390 × 740 using React Native Web and mocked navigation, audio, network and history. The walkthrough covered denied permission, rapid start, stop, playback, decline, cancellation, text-only save, failed deletion, retry and discard.

| Start | Recording | Review | Consent |
| --- | --- | --- | --- |
| ![Start](ready.png) | ![Recording](recording.png) | ![Review](review.png) | ![Consent](consent.png) |

## Before release

- Require speech-language pathology review of consent comprehension, suggestions, error copy and the distinction between transcript and inferred wording. Do not infer diagnosis, severity or recovery.
- On iOS and Android, verify microphone indicators, long silent pauses, calls, headset disconnects, denied permissions and backgrounding during prepare, stop, replay and upload. Inspect cache after deletion, force quit and restart. Check real path handling and audio routing.
- Use VoiceOver, TalkBack, large text and switch access. Confirm controls remain reachable and status changes do not read private text aloud.
- Use a mock endpoint and synthetic speech. Verify no upload before one-time consent, no automatic retry, no sensitive context, and no late results after cancellation. Review existing public environment key fallback before production. Do not ship provider secrets.
