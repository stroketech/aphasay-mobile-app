# Everyday language practice • en-US review copy

Open Dashboard → Language practice preview in a development build. The Dashboard entry and component both require __DEV__. Assets can still be packaged by Metro. Do not promote this draft to a production route.

Each of the six packs has three fictional short tasks. Text is always visible. Listen plays the message and question together. Stop and Listen start a new playback from the beginning. Choices are untimed. A semantic clue comes first, then a written example. Retry and cue use are distinct in memory. Skip clears both. Exit discards everything. No accounts, microphones, patient records, scores, analytics or remote synthesis are needed by this component.

## Integration boundary

This is a review surface for [#6](https://github.com/stroketech/aphasay-mobile-app/issues/6). The base commit 28f29e0 has no shared language player in its Speak stack. Replace the preview with the shared player under [#2](https://github.com/stroketech/aphasay-mobile-app/issues/2) when its contract lands. Keep FAST rehearsal, conversation history and practice suggestions separate.

For HealStroke AP-011 and [Practice Studio #56](https://github.com/stroketech/healstroke-growth-engine/issues/56), preserve exercise_id, locale, source_version and the review record together. Treat response.type single_choice as reading with optional audio. The stimulus and prompt are the transcript. The pack icon is decorative and the goal is its text equivalent. The audio_asset_id names the prompt clip, never an answer model. Do not infer independent auditory success, difficulty, treatment recommendations or export permission. Do not import these pending records into an approved catalog. No shared schema, app session or video pipeline changes here.

## Review before release

The single review record covers this entire locale and version. A change to wording, choices, icons, audio or cues requires a new version and fresh review. Record reviewer references and dates in controlled review records. Leave identifiable feedback outside Git.

- [ ] SLP checks all prompts, modeled responses, plausible alternatives, ambiguity and cue progression, including doctor dialogue.
- [ ] People with aphasia review wording, icon meaning, pacing, legibility, effort, skip and exit. Review each locale separately.
- [ ] Check all 18 clips against the transcript for pronunciation and intelligibility. Draft synthesis used FFmpeg Flite slt, tempo 0.90, 22.05 kHz mono MP3 at 48 kbps. Confirm audio rights before distribution or replace with reviewed recordings. Update both SHA-256 fields on reauthoring. The transcript hash covers UTF-8 stimulus, one space, then prompt.
- [ ] On iOS and Android test airplane mode, device mute, interruptions, rapid play/stop, exit, topic changes, TalkBack and VoiceOver focus and live announcements, largest system text, comfort mode and no audio. Verify release builds hide the preview.

Run `node --test src/practice/everyday/practice.test.mjs` with Node 24. Screenshots in the review folder are Chromium React Native Web captures with browser audio, theme, safe area and font adapters. Native verification remains open.

### Parallel drafts

Use `readingDraft(catalog.packs.flatMap(p => p.items), catalog.locale, catalog.source_version)` from reading.ts for the reading subset in #15. Tested against 8eb95dd. Keep audio and example cues keyed by item ID in the source catalog. The adapter alone does not add those controls to #15. Its output is always pending and nonpublishable. The home in #11 and the player in #15 both introduce src/practice/runtime.ts with different responsibilities. Reconcile those exports before binding the approved pack to the home. Keep getPracticeRuntime disabled for draft data.
