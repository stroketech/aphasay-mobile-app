# Offline matching audio

In a development build open **Speak → Practice preview**. Choose temporary practice if prompted. In Word pairs or Sort words, tap a word to hear it. Tap Select to answer. Stop, mute and play never submit a choice. Choose **Español** to open the two Latin American Spanish matching rounds. English and Spanish maintain separate in-memory selections. Switching languages stops playback. Spanish progress is temporary and never enters English checkpoint storage. The separate **Practice · Word audio review** screen also includes Sol, Luna and Estrella.

| English | Spanish | Grouping | Narrow layout |
| --- | --- | --- | --- |
| ![Cold playing, Open selected](matching-en.png) | ![Frío playing, Abierto selected](matching-es.png) | ![Playing Ropa after a match](matching-groups.png) | ![Stacked choices](matching-320.png) |

Captured in offline Chromium using React Native Web, the actual Practice component, a test persistence callback and an HTML audio stand-in for Expo Audio. The harness exercised both columns, rapid replacement, mute, stop, cached replay, completing pairs, grouping, language switching and preservation of English selections and save count. It omits native navigation and device audio focus. Earlier standard and comfort images in this directory predate the Spanish fixtures.

## Pause and save isolation

The preview shares the pause, help and reset panels from #23. Spanish help and restart affect the temporary Spanish visit alone. English checkpoints retain their original digest and conflict handling. Single-activity launches stay in the requested English activity so a translated round cannot report a result to the English caller. Focus loss pauses playback and keeps selection. Resuming requires a new tap to play.

| Paused in Spanish | Restart confirmation | Listening review |
| --- | --- | --- |
| ![Paused activity](pause-es.png) | ![Reset only the Spanish visit](restart-es.png) | ![Review harness with a test rating](review.png) |

The browser walkthrough covered a focus change while speaking, resume without autoplay, partner assistance, cancel and confirm reset, exit from an isolated activity and a simulated private-save conflict. The listening screenshot uses a simulated rating. No human decisions have been recorded.

## Independent listening review

Run `node scripts/export-pronunciation-review.cjs` and open the resulting HTML in a browser. It embeds 17 clips per language, works offline and requests no microphone access. Have a native speaker and a speech-language pathologist review independently at normal speed. Choose the reviewer role, listen before revealing the label, rate and export before closing. CSV rows include locale, activity-scoped ID, revision, hash, completed playback count and the unchanged pending release status. The sheet contains no patient fields and stores no ratings across reloads. Keep reviewer reports in the approved private review workflow. Recheck any changed recording by hash.

## AphaSay #2 and HealStroke AP-011

The matching catalog uses pack version, BCP 47 locale, activity ID, tile ID and exact text. A changed source word hides the affected Spanish activity. The two columns share a controller. Only answer buttons dispatch tap events. The host releases the player on interruption, session change, navigation and language changes. The existing English prompt path for other activities remains independent. The shared matching JSON, answer links and scoring rules are unchanged. No patient data crosses apps.

## Spanish review

The [manifest](../../assets/pronunciation/es-419/manifest.json) records SHA-256 and synthesizer phonemes for 17 draft WAVs. Generated locally with eSpeak NG (JavaScript distribution 1.0.2) using lowercase UTF-8 text, voice es-419 and speed 135. Trimmed quiet edges, padded 100 ms before and 180 ms after, normalized toward RMS 3200 with a 27500 peak cap. Mono PCM16 at 22050 Hz. The app ships static audio without a synthesis dependency. No voice cloning, microphone, paid key or network fallback.

All entries are **pending**. A Latin American Spanish speaker and SLP should review regional vocabulary, isolated stress and pacing, including Frío, Vacío, Plátano and Estrella. Record each decision against the exact hash and confirm distribution rights before enabling production. Audio checks do not establish intelligibility.

## Reproduce

Use Node 24 and the locked dependencies. The Expo camera mismatch was already reconciled upstream to VisionCamera 4.7.3. The matching tests now check the installed versions and lockfile.

```sh
npm ci
npx expo install --check
npx tsc --noEmit
node --test tests/*.test.* tests/pronunciation/*.test.* release/*.test.cjs
npx expo export --dev --no-bytecode --platform android --platform ios --dump-assetmap --output-dir dist
node scripts/check-pronunciation-export.cjs dist
```

The two generated-manifest checks require Expo prebuild in a disposable copy. Use REQUIRE_NATIVE=1 after prebuild to prevent skips.

## English sky samples

Generated locally with FFmpeg flite, CMU US SLT voice, lowercase isolated words. Apply volume before 100 ms leading and 180 ms trailing padding. Mono 16 kHz PCM. Flite Segment output excluding pauses and measured final duration follow.

| Item | Phones | Gain | Duration |
| --- | --- | ---: | ---: |
| sky.sun | s ah n | −1.8 dB | 1.060 s |
| sky.moon | m uw n | −2.8 dB | 1.160 s |
| sky.star | s t aa r | +2.7 dB | 1.135 s |

All three passed peak and RMS checks. Phonemes and signal levels cannot establish intelligibility. Before release record a native speaker and SLP review of each exact revision, including first and last sounds, dialect, pace, clarity, loudness, device, date and decision. Verify distribution permissions for final recordings.

Still required on iOS and Android in both themes, with large text and slow VoiceOver or TalkBack speech:

- Navigate Play and Select independently. Confirm selection stays visible and focus stays predictable during replay, with sound off and in airplane mode.
- Rapidly alternate words, change language, leave the screen, lock, interrupt with a call, unplug headphones and return. Confirm silence until an explicit replay and check the next AAC session's audio mode.
- Check silent switch, media volume, missing voices and corrupted files. Confirm no microphone prompt, remote synthesis, answer submission or timing penalty.
