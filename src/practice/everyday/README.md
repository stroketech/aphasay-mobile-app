# Everyday language practice

Open Dashboard → Language practice preview in a development build. The entry and modal require `__DEV__`. Metro may still package the assets. Keep production access disabled.

## Practice flow

Each topic has three fictional tasks. The text stays visible. Listen plays the message and question. Slower audio applies to the next playback at 0.8× and resets on exit. Stop interrupts playback. Listen again starts at the beginning. Audio is optional. A meaning clue comes first, then a written example. Hear the example is available only after a reveal or a match. The transcript remains available on audio failure.

Tap a response to try it. Only Next, Finish or Skip can move to another item. At the end, repeat the whole topic or practice just the skipped items in their original order. This starts a new round. Leaving the topic discards its attempts. This component never requests a microphone, persists responses, shares progress, calls remote synthesis or uses clinical scores.

## Runtime and privacy

The preview uses the shared reading reducer from [#15](https://github.com/stroketech/aphasay-mobile-app/pull/15) and the pending-only adapter from [#17](https://github.com/stroketech/aphasay-mobile-app/pull/17). A retry, clue, example reveal or pre-answer audio request counts as support. Failed audio also makes the reading attempt supported. Asking to hear a model after an independent match leaves the original match intact. Playback never selects an option. Skip stays separate. Do not infer hearing, treatment needs or auditory comprehension from these reading tasks.

For HealStroke AP-011 and [Practice Studio #56](https://github.com/stroketech/healstroke-growth-engine/issues/56), keep exercise_id, locale, source_version and review status together. The stimulus plus prompt is the prompt audio transcript. model_cue is the example audio transcript. Example IDs are based on the first 12 hex digits of the UTF-8 transcript SHA-256. Two tasks use “At ten”. Their item IDs and outcomes remain distinct. The icon is decorative. Keep this pack out of approved catalogs, saved sessions, video exports and the production home until reviewed.

## Clinical and native review

Use the [item worksheet](review/worksheet.md) for SLP, community and audio review. It lists all 18 items and links both clips per item. Any change to content, visuals, audio or cues needs a new version and fresh review. Keep identifiable reviewer and participant information out of the repository. Recreate the worksheet from the repository root with Node 24.

```sh
node src/practice/everyday/review.mjs > src/practice/everyday/review/worksheet.md
node --test src/practice/everyday/practice.test.mjs
```

- [ ] Confirm wording, alternatives, recorded speech, slower playback and icon comprehension with an SLP and people with aphasia.
- [ ] Verify distribution rights or substitute approved recordings. Draft clips use FFmpeg Flite slt, 0.90 tempo, mono 22.05 kHz MP3 at 48 kbps.
- [ ] Test iOS and Android in airplane mode. Check rapid prompt-to-example switches, interruption, screen lock, silent mode, background, Back and exit.
- [ ] Check VoiceOver and TalkBack focus and announcements, maximum text size, comfort colors and one-handed use. Confirm no practice access in production.

[Example](review/example.png) · [Matched](review/matched.png) · [Large text](review/large.png) · [Skipped items](review/skipped.png)

These are offline Chromium captures of the preview using React Native Web, browser audio, safe area, theme and font adapters. They do not establish native accessibility or clinical readiness.
