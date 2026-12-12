# Tap-to-hear review

In a development build open Speak → Practice · Word audio review. The preview exercises the word choices in isolation. It has no target, scoring, practice history or timers for answers. No release route is registered. The review samples are synthetic and pending sign-off.

| Standard theme | Comfort theme |
| --- | --- |
| ![Sun playing while Moon remains selected](standard.png) | ![Luna audio unavailable while Sol remains selected](comfort.png) |

Screenshots from a 390 × 844 Chromium harness rendering the TSX with DOM stand-ins for React Native, the app palettes and HTML audio using the bundled WAVs. Navigation and device audio focus were simulated. The harness exercised replay, switching words, stopping, muting and selection offline. These images omit navigation chrome.

## Integration with AphaSay #2 and HealStroke AP-011

Keep the shared pack schema unchanged. In the matching renderer pass stable localized item IDs, exact text, BCP 47 locale and pack revision into WordChoices. Map reviewed stimulus asset IDs to static Metro modules in a local catalog. Use a new deckKey for each pack, revision and locale. Keep catalog arrays stable during selection. Only onSelect can change the answer. Never mount the review deck in Listen & Match (#5), AAC, triage or emergency flows. Never send practice audio or selection to another app.

For the concurrent runtime branch `codex/aphasay-runtime-2` in `Practice.tsx`, use one playback controller across both columns. Replace the word-only `play(t.label)` handler with `playback.play(tileWord(activityId, t, locale, revision))` using the authored activity ID. Preserve the existing used, disabled and tap logic. Local IDs such as l0 repeat across activities. Stop any existing prompt before playing a tile, and stop the controller before returning to prompt audio. This branch does not modify the unmerged renderer.

An approved clip wins. A host may inject a verified offline, locale-specific voice with cancellable playback. No native voice is approved here. Expo Speech discovery alone does not establish offline operation for every engine. No system default, remote fallback or generated speech files. Keep the voice list empty until a device adapter can guarantee local synthesis and exact voice selection. Missing audio leaves Select usable. Only the most recently completed player remains in memory for replay.

## Evidence and release gates

Run `node --test tests/pronunciation/*.test.mjs` with Node 24. The checksum tests bind the labels to the audio under review. Update hashes only after checking replacement audio.

Generated locally with FFmpeg flite, CMU US SLT voice, lowercase isolated words. Apply volume before 100 ms leading and 180 ms trailing padding. Mono 16 kHz PCM. Flite Segment output excluding pauses and measured final duration follow.

| Item | Phones | Gain | Duration |
| --- | --- | ---: | ---: |
| sky.sun | s ah n | −1.8 dB | 1.060 s |
| sky.moon | m uw n | −2.8 dB | 1.160 s |
| sky.star | s t aa r | +2.7 dB | 1.135 s |

All three passed peak and RMS checks. Phonemes and signal levels cannot establish intelligibility. Before release record a native speaker and SLP review of each exact revision, including first and last sounds, dialect, pace, clarity, loudness, device, date and decision. Verify distribution permissions for final recordings. Spanish (Mexico) is a missing-audio fixture only.

Still required on iOS and Android in both themes, with large text and slow VoiceOver or TalkBack speech:

- Navigate Play and Select independently. Confirm selection stays visible and focus stays predictable during replay, with sound off and in airplane mode.
- Rapidly alternate words, change language, leave the screen, lock, interrupt with a call, unplug headphones and return. Confirm silence until an explicit replay and check the next AAC session's audio mode.
- Check silent switch, media volume, missing voices and corrupted files. Confirm no microphone prompt, remote synthesis, answer submission or timing penalty.
