# AphaSay language practice review

Open Speak → Practice preview in a development build. The route remains behind the development flag and does not enable the reviewed Practice Home. All items and clips are drafts for SLP and medical review. This follows #15 on main 1fea3ab and reuses the pronunciation player and Listen & Match assets. It leaves the independent everyday scenarios, conversation boards, FAST, onboarding and account changes alone.

## Exercise inventory

| Interaction | Examples in the 22-item deck |
| --- | --- |
| Match | Opposites and category sorting imported from [Practice Studio #57](https://github.com/stroketech/healstroke-growth-engine/pull/57) with original seeded IDs and no deadlines |
| Select | Listening, reading, picture selection, functional reading, yes/no, word association, sentence completion |
| Order | Sentence tiles, spelling, spoken directions with an extra distractor |
| Describe features | Three successive choices about material, use and location |
| Optional spoken self-report | Object and action naming, repetition, picture description, category generation, conversation, communication repair, reading aloud and a greeting script |

Skip and unrated practice stay neutral. Examples are optional for open-ended prompts. The app never records speech or decides whether a spoken answer was correct. Screen-reader descriptions can change the visual task, so those attempts count as supported when a reader is detected. Review actual focus order, large type, color contrast, ambiguity and switch access on both platforms.

[Picture selection](picture.png) · [Action naming](action.png) · [320px layout](action-small.png) · [Semantic features](features.png) · [Directions](directions.png) · [Private resume](resume.png)

## Private resume

A configured profile can explicitly select autosave, resume, delete or practice temporarily. A guest without a configured profile has no persistent save. SecureStore is scoped by a SHA-256 digest of the app namespace, current account if present and profile ID. The saved data contains a version, deck hash, outcome codes, cue and delivery flags, and tile indices. Reconstruction checks the deck, item order and legal transitions. No messages, recordings, entered text, timestamps or account details are exported. This is independent of the separate Practice Home history.

Anyone using the same unlocked profile can resume. This is not a separate login or biometric lock. Saving occurs after state changes. Exit before confirmation may leave the previous checkpoint. Writes and deletes are serialized across remounts. Failure offers retry. Corrupt or stale saves require explicit deletion or a temporary session. Completing or clearing an autosaved run requests deletion. A temporary session leaves an existing save alone. Before release test device lock, process termination, profile removal and account switching with #19, including cleanup of inaccessible keys and backup policy.

## Offline media and cross-app contract

All playback uses static Expo assets. Two WAVs come from Listen & Match. Twenty-two new MP3s use eSpeak NG (npm espeak-ng 1.0.2, en-us, speed 135, FFmpeg 48 kbps) for development only. Confirm rights, quality and pronunciation before replacement or approval. The drawings are local SVG and native elements. Audio failures allow a visible cue or skip. No device synthesis fallback or network request is required by the activity renderer.

Run `node scripts/export-practice-review.cjs > review.json` for the portable pending deck, phrase-to-file map, audio hashes and [compatibility vectors](compatibility.json). Media paths are relative to src/practice. Only authored material is read. The export is a review fixture, separate from the [canonical catalog #73](https://github.com/stroketech/stroke-excercises/issues/73) and from all user data. Renderers for picture IDs live in Picture.tsx and Practice.tsx.

For [HealStroke #2124](https://github.com/stroketech/stroketech-superrepo/issues/2124), [#2231](https://github.com/stroketech/stroketech-superrepo/issues/2231) and [#607](https://github.com/stroketech/stroketech-superrepo/issues/607), compare src/practice/interop.ts with HealStroke/expo-healstroke/lib/speech-progress.ts. A reported spoken success with any cue is supported in this adapter. HealStroke's separate clean-trial statistic can include level 1. Never reverse engineer a numeric cue level from a support boolean. Taps, skipped ratings and “not yet” do not establish spoken success. Preserve ordinary listening replay as neutral. No remote trial writes, account linking or changes to HealStroke are included. Both apps still need to adopt a common versioned package before treating the contracts as interchangeable.

## Reproduction

Run after npm ci with Node 24.

```sh
node_modules/.bin/tsc --noEmit
node --test tests/practice*.* tests/pronunciation/*.mjs src/practice/listen/*.test.mjs src/practice/everyday/*.test.mjs
EXPO_OFFLINE=1 node_modules/.bin/expo export --platform all --dev --no-bytecode --max-workers 2
```

React Native Web captures used offline Chromium with simulated profile, native storage and audio events. The smoke run remounted a partial match and a semantic task, completed directions, verified deletion at completion, retried a failed save, switched profiles and checked guest use. Native bundles were exported and all 24 clips decoded and hash-checked on disk. No physical device, native keychain, audible volume or clinical acceptance has been verified.
