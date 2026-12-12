# Conversation cards

Open Speak → Conversation cards. These are React Native Web component captures at 390 × 844 with simulated navigation, default theme colors and tab inset. They omit the surrounding native app. All examples are synthetic.

[Choose a person](people.png) · [Healthcare phrases](healthcare.png) · [Show a message](card.png) · [Custom wording](edit.png) · [Someone new](map.png)

## Verification

- Six Node tests cover phrase structure, validation, replay, cancellation, late callbacks and stop failures. TypeScript passes with the current lockfile.
- Chromium checks covered keyboard focus, accessible names and headings, editor focus, silent previews and a 320 × 640 viewport with doubled text. Backgrounding cleared typed text and stopped playback.
- The browser preview used Expo Speech with simulated device callbacks for completion, errors and cancellation. Chromium also exercised the real speech engine’s no-voice error. Audible playback and native screen-reader behavior need device testing.

## Before release

- Require speech-language pathologist and clinical review of the wording and symbols, especially healthcare requests. Record the reviewer, version and decision in the PR. No diagnostic, treatment or emergency instructions are included.
- Run `node --test tests/conversation.test.mjs` with Node 24. On iOS and Android check VoiceOver and TalkBack focus after each screen change, increased text size, keyboard access, landscape and the floating tab bar.
- Tap a phrase and confirm silence. Press Speak, interrupt with Stop, then replay. Check incoming calls, silent mode, unavailable voices and airplane mode. The selected card should remain readable even without audio. Expo uses the platform speech service, which may use a network. Verify installed English voices and review device speech settings before speaking private information.
- Create a synthetic phrase. Check Back to phrases, then end, change person, switch tabs and background separately. Verify speech stops and returning reveals no custom text. Inspect app switcher snapshots on each OS. State clearing alone cannot guarantee screenshot protection.
- Keep this flow separate from profile, AI, recordings, analytics and practice history. No HealStroke runtime changes. Expo stop affects the shared system speech queue within the app. Recheck concurrent speech if a shared player is introduced.
