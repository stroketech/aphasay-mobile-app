# Communication board

Follow-up to [#16](https://github.com/stroketech/aphasay-mobile-app/pull/16) • [100 changes grouped by task](changes.md)

Open Speak → Communication board. Select a message to show it silently. Speak plays built-in English audio. Show large displays the words with fewer controls. Use Categories for the eight topics, Favorites, My cards or All. Search initially covers the current list. Options controls layout, contrast, pictures, shortcuts and speed for this visit. Choose Save options to persist them for the current device profile.

| Review area | Captures |
|---|---|
| Finding a card | [Needs](needs.png) · [Categories](topics.png) · [Search](search.png) |
| Showing a card | [Pain](pain.png) · [Large display](show.png) |
| Personalizing | [Editor](edit.png) · [Favorites](favorites.png) |
| 320 px checks | [High contrast and text only](small.png) · [Enlarged controls](scale.png) |

## Privacy and scope

- The 51 bundled English phrases play packaged MP3s through Expo Audio. No fallback forwards them to another engine. Personal cards with exactly matching text reuse a bundled clip. For other personal cards, Bundled audio only prevents device speech. With that option off, Expo Speech still requires a per-play prompt. The device engine may use a network service. Install and verify an offline English voice before using private phrases. Silent display remains available.
- The board makes no recording, cloud synthesis API request, analytics entry, caregiver export or practice score. No changes to shared HealStroke contracts. Communication remains independent of practice.
- Expo SecureStore holds one versioned snapshot per app account and local profile. Guests without a profile share the device guest board. Anyone using the same profile can see saved phrases. Signing out switches scope and does not erase the board. Personal text is limited to 120 UTF-16 code units. The serialized snapshot is capped at 2,000 bytes. Reads and writes are serialized in this runtime. A pre-write snapshot check guards against stale screens, without a cross-process transaction.
- No dialing, diagnosis, medication advice or symptom assessment. The inherited US emergency number needs regional review.

## Recovery and offline settings

- [Save options](saved-options.png) writes six boolean flags to a separate profile-scoped SecureStore entry. It never saves consent, recent phrases or search terms. Loading failures leave device speech off. Choose Reload saved options to retry. Reset changes the current view until you explicitly save.
- [Display only](display-only.png) keeps unmatched personal text silent in bundled-only mode. Matching is exact, including capitalization and punctuation. The OS keyboard, screen reader and speech services have their own privacy settings.
- [Undo deletion](deleted.png) restores the last deleted personal card, including its picture, position and favorite order. The previous board is held in memory until dismissal, the next successful board edit or leaving the board. Undo does not survive process termination. A conflicting write from another screen is rejected. A retry after an unacknowledged write succeeds without writing the same data twice.

## Human listening worksheet

Run `node scripts/board-review.mjs` to create a self-contained AphaSay-listening-review.html. Open the generated file in a browser. Playback uses embedded recordings. Only the 51 built-in cards are included. Each review starts pending. Listen at both speeds, record findings and export JSON before closing. The export identifies files by SHA-256, omits audio and carries no sign-off authority. Use a separate clinical review process before release.

## Verification

Run with Node 24 from the repository root.

```sh
npm ci --offline --ignore-scripts --no-audit
node_modules/.bin/tsc --noEmit
node --test tests/board*.test.mjs
node scripts/board-audio.mjs
EXPO_OFFLINE=1 node_modules/.bin/expo export --platform android --platform ios --max-workers 2 --output-dir ../board-export
node scripts/board-audio.mjs --export=../board-export
```

An offline install needs a populated cache. The verifier uses FFmpeg, checks text, hashes, static imports, decoded duration, signal and peak, and optionally matches every clip in both export manifests. All 51 clips passed with 81.44 seconds of decoded audio. Only use `node scripts/board-audio.mjs --build` to deliberately regenerate the review samples. The generator uses FFmpeg and the Flite CMU US SLT synthetic voice on authored English text only.

For native configuration checks, run the following in a disposable copy with dependencies installed. Prebuild creates native project files.

```sh
EXPO_OFFLINE=1 node_modules/.bin/expo prebuild --no-install --template ./node_modules/expo/template.tgz
REQUIRE_NATIVE=1 node --test tests/*.test.mjs tests/*.test.cjs tests/pronunciation/*.test.mjs release/*.test.cjs
```

78 tests passed, including 28 board tests. Both iOS and Android JavaScript exports passed. Prebuild and export do not launch the app.

The screenshots show the board component in React Native Web with synthetic personal data. Offline Chromium played all 51 files through the board controller and an HTML audio adapter. Browser network logging saw zero HTTP requests. Storage, navigation, safe areas and device TTS were substituted. Browser interaction checks covered keyboard entry, slow replay, Stop, consent and cancellation, speech failure, search, failed writes, retry, editing, ordering, reload, deletion, read recovery and responsive layout. At 320 px an additional stress test used 34 px button text, 42 px input text and 46 px headings. No horizontal overflow was found on the checked controls. This does not establish native Dynamic Type or screen reader behavior.

## Before release

1. Require SLP and medical review of all words, pictograms, synthetic pronunciation, emergency localization, pain, food, drink and medication wording. Validate the message-to-audio pairing by ear.
2. In release builds on Android and iOS, cold start in airplane mode. Test a missing TTS voice, silent mode, headphones, calls, interruptions, Stop, rapid replay, backgrounding and blur. Check for delayed speech and network use by the OS voice engine.
3. Verify VoiceOver, TalkBack, Switch Control, large system fonts, orientation, keyboard, safe areas and focus restoration with AAC users.
4. Check real keychain storage, app restarts, account transitions, shared guests, locked storage, full board and failed edits. Confirm personal text stays out of logs.
