# Listen & Match review guide

In a development build, open Dashboard → Practice · Listen & Match. The en-US revision 2 preview offers 24 written targets and 48 bundled samples. There is no microphone, audio synthesis service, session write or progress sync in this feature. Exit discards results.

- Choose 2, 3 or 4 mixed choices from distinct groups, or 4 related choices from the same group. These are user preferences with no clinical difficulty calibration.
- Choose 4, 8, 12 or 24 rounds. Targets do not repeat within a session. The default remains four untimed rounds with two choices.
- Play, slow play and replay never submit answers. Completed replays count only after the first successful playback per round. Reveals count once even on skipped rounds. Both counters describe controls used and are separate from the four outcome totals.
- Stop, failed playback and interruptions require an explicit retry or reveal before answering. An interrupted round remains supported after recovery. A text reveal or screen reader assistance also makes a match supported. Skip never earns or loses credit.

## Review before release

1. Have an SLP and locale editor complete the [audio review sheet](audio-review.md). Check both speeds, distractors, synonyms, written labels and feedback. One exact written choice is accepted per target. The development samples were synthesized offline using FFmpeg flite (voice slt), 180 ms lead and 200 ms tail, with atempo=0.78 for slow variants.
2. Coordinate with AphaSay #2, #4 and HealStroke AP-011 before enabling shared progress. The current practice model changes independent outcomes with any replay to supported. Ordinary stimulus repeats here must remain neutral. Keep them separate from delivered answer cues and avoid forwarding these counters into that conversion. The feature does not call the shared recorder.
3. On iOS and Android cold start an embedded QA build in airplane mode with Metro disconnected. Try both speeds, switch apps mid-word, interrupt, disconnect headphones, mute, disable audio and try rapid replay, Android back and exit. Confirm silence after exit and no spontaneous resume. A running Metro development server can serve assets over a network and is insufficient for this check. Player completion cannot prove audibility at zero hardware volume.
4. Test both themes with large text, VoiceOver and TalkBack. Confirm focus after replay, reveal, feedback and next. Listen for speech competing with playback. Check answer labels, target privacy before playback, explicit advancement and focus on modal exit.

## Reproduce the offline package check

Use Node 24 after npm ci. Export into an empty temporary folder.

```sh
node --test src/practice/listen/listen.test.mjs
out=$(mktemp -d)
EXPO_OFFLINE=1 node_modules/.bin/expo export --dev --no-bytecode --platform ios --platform android --dump-assetmap --output-dir "$out"
prod=$(mktemp -d)
EXPO_OFFLINE=1 node_modules/.bin/expo export --no-bytecode --platform ios --platform android --output-dir "$prod"
node docs/listen-match/verify-export.mjs "$out" "$prod"
```

The verifier checks the asset map, both platform manifests and exact file bytes. This checks packaging independently of native playback.

## UI evidence

Offline Chromium ran the Practice component with React Native Web, app palette values and an HTML Audio adapter. Both widths decoded all 48 WAVs. The run stopped playback, retried, played slowly, injected a failure, revealed the word, matched it and skipped three rounds. The narrow view simulates screen reader status and comfort colors. The enlarged capture doubles CSS text sizes. Native speech and audio routing still require device review.

[Setup](setup.png) · [Choices](listen.png) · [320 px](listen320.png) · [Double text size](large320.png) · [Unavailable audio](failure.png) · [Clue](clue.png) · [Results](results.png)
