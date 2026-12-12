# Language practice home · #7

The [first visit](empty.png) and [recent sessions](review.png) are React Native Web captures at 390 CSS pixels using synthetic inputs, the app palette, a test activity callback and in-memory storage. They show the screen body without native navigation. No example is approved by these fixtures.

## Integration with #2, #3, #6 and HealStroke AP-011

Keep getPracticeRuntime() null until the shared renderer, offline pack, suggestion wording and review gates are accepted. Provide a stable pack object and map the shared canonical curriculum to the local view types in src/practice/model.ts. Keep IDs unique within a pack. Only include activities usable by tap from a clean offline install, with reviewed locale, assets, cues and answer alternatives. Group variants by goalId. Do not use the synthetic screenshot catalog in production.

The Activity adapter receives one item ID per launch. Return onExit() for abandonment or onExit(outcome) for one final event. Include cumulative clues and replays across retries, preserve other support as supported, and report skips separately. Disable independent runtime persistence and telemetry for this route. Never pass audio, transcripts, answers, account details or patient names. Guest visits are memory-only. The profile log uses device AsyncStorage (unencrypted), capped at 100 per pack version and locale. Reset covers that scope only. Review OS backup exclusions and profile deletion before enabling. No shared schema, cloud writes, FAST, Speak or HealStroke changes.

## Verification

Run Node 24 with `node --test tests/practice-home.test.mjs prototypes/aphasia-practice/progression.test.mjs`. Confirm the target Hermes build supports the prototype's Array.toSorted before enabling it.

Before release, require SLP and lived-experience content review. On clean iOS and Android installs in airplane mode, retain disclaimer, try both roles before profile, return to finish setup, decline permissions and repeat from Dashboard. Follow #7 for uncoached first destination, wrong turns and assistance. Check large text, VoiceOver, TalkBack, activity exit/reopen, storage failure and reset after restart. Confirm Quick Phrases and FAST rehearsal remain reachable. No clinical outcome is inferred from these counts.
