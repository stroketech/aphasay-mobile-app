# Communication board review

Open Speak → Communication board. The existing QuickPhrases route now shows eight offline categories. Choose a message to display it silently, then Speak, Stop, Clear or Favorite. Add phrase opens the editor inside the board so navigation state never carries custom text. Select a personal card to edit, move or delete it. Deletion requires confirmation.

## Privacy and scope

- Board code uses Expo Speech directly. No recording, cloud synthesis API, analytics, conversation history, caregiver export, practice scoring or HealStroke runtime changes. Never gate communication on practice progress.
- The OS speech engine controls networking. Install an offline English voice and test in airplane mode before using private phrases. Expo Speech cannot guarantee a local voice on every device. A card remains readable if speech fails.
- Expo SecureStore holds a versioned snapshot per app account and local profile. Guests without a profile share the device guest board. Anyone using the same profile can see saved phrases. Signing out switches scope and does not erase the board. Personal text is limited to 120 characters and the serialized board to 2,000 bytes. Storage failures leave the bundled board usable.
- This is an English communication aid. Emergency phrases speak words only. No calls, medication recommendations or symptom assessment.

## Release gates

1. Require speech-language pathologist and clinical review of phrasing, symbol comprehension, pain, food/drink, medication and emergency language. Verify regional suitability of the inherited US 911 phrase before distribution.
2. On Android and iOS test airplane-mode cold launch, voice availability, silent mode, a real interruption, Stop, rapid changes, navigation blur, backgrounding and resume. Verify no delayed speech. Check engine network behavior.
3. Test VoiceOver and TalkBack reading order, large fonts, small screens, keyboard, orientation, tab bar clearance and switch access. Review with AAC users.
4. Check separate users and guests, persistence after restart, locked storage, full board and failed edits. Confirm no personal text appears in logs or outgoing requests.

Run `node --test tests/board.test.mjs` on Node 24 and `npx tsc --noEmit` with installed dependencies.

## Visual checks

React Native Web, 390 × 844, board component only. Synthetic data and substitute speech, storage and focus adapters. Native verification remains pending.

[Needs](needs.png) · [Pain](pain.png) · [Favorites](favorites.png)
