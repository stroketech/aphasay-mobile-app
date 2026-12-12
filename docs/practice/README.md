# Language practice review

At AphaSay 28f29e0, Speak routes handle Talk, choice, phrases, history, profile and caregiver dashboards. Selfi uses camera and speech repetitions. FAST practice is a separate flow. None provides the requested language board. This change adds Speak → Practice preview in development only. Talk and Quick Phrases remain independent. PR #1 handles camera assets and #3 prototypes suggestions. Neither is a dependency.

## Content and interoperability

* [Practice Studio #57](https://github.com/stroketech/healstroke-growth-engine/pull/57) supplies matching.json, the opposites and Fruit-Clothing rows of matchingDrafts('v1') in practice-studio/matching.mjs. Keep original IDs and seeded order. The adapter checks pair bijection, group membership, IDs and review flags, discards timing and projects only labels and links. Only these fixtures have reviewed-by-developer prompt mappings. No pack is clinically approved.
* [Exercise catalog #73](https://github.com/stroketech/stroke-excercises/issues/73) tracks canonical exports. The local v1 envelope is a provisional English consumer contract. Six synthetic examples cover written listening choices, a local drawn cup, word order, spelling, reading and repetition. No general remote JSON importer. Before accepting another pack validate unique IDs, target and tile permutations, asset availability, locale and provenance, plus review tied to immutable content hashes.
* [HealStroke #2124](https://github.com/stroketech/stroketech-superrepo/issues/2124), [#2231](https://github.com/stroketech/stroketech-superrepo/issues/2231) and [#607](https://github.com/stroketech/stroketech-superrepo/issues/607) are coordination points. Compare HealStroke/expo-healstroke/components/speech/SpeechSessionScreen.tsx with the pure advance and playbackGate functions. Use the same JSON fixtures and replay tests before extracting a package. Require a completed stimulus or explicit text reveal for listening. Starting speech or returning to idle alone cannot establish delivery. Keep direct and final answer audio equivalent. A successful callback cannot verify audible volume.
* No HealStroke backend writes or shared sign-in. The session holds item IDs, modality, support, audio delivery and optional self-report in process memory. Retries preclude independent results without inventing a cue. Skips and unrated responses carry no mastery evidence. Switching tabs can resume a mounted screen. Reset, profile ID change, popping the screen or process death clears it. No timestamps, transcript, recordings, telemetry or persistent history. PR #3 would need version, locale, local session identity and consent before using these records. Never feed them into conversation history.

## Release blockers

Keep #2 open. Obtain SLP and medical review for prompts, distractors, alternative answers, picture ambiguity, cues and feedback. Verify rights, approved recordings, installed offline voices and exact locales. Expo Speech in this preview requests a matching system voice for public fixture text only. Device engines may require connectivity. Test airplane mode, interruption, mute and real playback on both platforms. Add reviewed slower clips and synonyms for #5, and verify #4 pronunciation behavior. No speech recognition or microphone is required.

Add reviewed picture selection, action naming, semantic features, conversation, functional directions and multi-step scenarios. The tile renderer currently covers single canonical orders only. Add localized UI, clinician configuration, caregiver-assisted attribution and opt-in encrypted per-profile resume with deletion before shipping history. Verify TalkBack and VoiceOver focus after advancing, large text, switch access and selected/matched announcements. The current implementation uses scalable labels, text feedback, 50-point minimum controls, no countdown, no animation and tap alternatives. It does not implement connecting lines.

## Verification

Run node --test tests/practice.test.cjs with TypeScript installed. The shared repository lockfile conflicts with the camera manifest. Testing used an isolated copy aligned to the locked camera 4.7.3, with no dependency changes committed. Full TypeScript diagnostics matched baseline (four permissions.ts camera errors).

React Native Web 0.21.2 rendered Practice in Chromium at 390 × 844 with mocked Expo Speech. Browser checks exercised Play, Select, Undo, Skip, Listen, Replay, naming cues, optional rating bypass and restart. Also checked 320px page width. These images omit the native navigation shell.

[Word pairs](pairs.png) · [Listen and match](listen.png) · [Picture naming](naming.png)
