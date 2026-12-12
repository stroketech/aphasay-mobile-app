# Listen & Match review guide

Open Dashboard → Practice · Listen & Match in a development build. This is an isolated preview for AphaSay #5. There is no production entry, recording, cloud synthesis, session write or progress sync. Exit discards the round. The sample deck uses four identical-spelling spoken and written targets. Only one choice matches, with no free-text responses or synonym grading.

## Review before release

- Have an SLP and locale editor listen to all eight en-US clips, verify each against its label, review the slower delivery, distractors, potential alternative meanings, feedback and support rules. Record sign-off on the reviewed pack version. Replace any rejected sample. These are synthetic development assets made offline with FFmpeg flite (voice slt), 180 ms lead and 200 ms tail, with atempo=0.78 for slow variants.
- Coordinate pack IDs, locale, review provenance and session mapping with AphaSay #2, #4 and HealStroke AP-011 before promotion. Reuse the shared runtime when available. Normal and slow replay are stimuli, unlike a naming answer cue. Keep skip outside accuracy. A failure disqualifies independent credit even on successful retry. Support does not imply a delivered audio cue. Do not export results as clinical scores.
- Test an embedded QA build on iOS and Android with assets installed and Metro disconnected. Cold start in airplane mode, play both speeds for each word, switch apps during playback, take an interruption, disconnect headphones, test muted and missing audio, rapid replay, Android back and exit. Check for silence after exit and no spontaneous resume. Native completion cannot confirm audibility at zero hardware volume.
- In both themes, use large text and VoiceOver/TalkBack. Check focus after play, clue, feedback and next. Confirm no target leaks before playback, answer labels are reachable, announcements do not mask playback and no automatic advancement occurs.

## Checks

Run `node --test src/practice/listen/listen.test.mjs` with Node 24. The unit tests simulate audio events. Screenshots below show the Practice component in offline Chromium at 390 × 844 using React Native Web, app palette values and an HTML Audio adapter for bundled WAVs. The browser reported screen reader support enabled. Audio failure was injected after normal and slow playback. These captures exclude native navigation and device audio.

[Setup](setup.png) · [Choices](listen.png) · [Interruption](failure.png) · [Clue](clue.png) · [Results](results.png)
