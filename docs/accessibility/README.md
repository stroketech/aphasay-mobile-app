# AphaSay screen review

Source baseline 28f29e0 • December 12, 2026 • Review required before release

Coverage includes all 32 Screen files under src/screens, the unregistered placeholder, and shared navigation. CheckFlow hosts five steps. Login and VoiceCloneSetup have no route in the inspected navigators. This is a source review with selective browser verification. The table records risks and proposed checks, not patient observations or a clinical evaluation. **Changed** indicates a change in this branch. Other rows are follow-up work.

## First priorities

1. Review FAST wording and emergency access with clinical and safety owners. Result waits for location before calling. Test denied, slow and unavailable location with a simulated dialer. Never place a real test call. Verify the photo fallback advertised in PermissionCheck before relying on it.
2. Have a speech-language pathologist and people with aphasia review the new welcome text, role choices and session metric labels. Verify that users distinguish a camera measurement from progress. The previous improvement message was constant. The displayed average still uses the existing rounded jawOpeningPx value, including the existing empty-session behavior.
3. Privacy review must cover the full recording flow. The previous setup guarantee of local processing contradicted services/ai/openaiTranscription.ts, hooks/fastcheck/useFastSpeechCheck.ts and services/ai/aiPipeline.ts. Device permission alone does not demonstrate consent to upload. Confirm the separate recording work covers explicit consent, retention and deletion. No changes here to requests, network clients, sharing or storage.

## Screen inventory

| Screen | Language, hierarchy and mental effort | One hand, icons and text size |
| --- | --- | --- |
| Disclaimer | Long warning precedes acknowledgement. Review urgent content order. | Warning icon has text. Test the fixed 52-high control at maximum scale. |
| Welcome **Changed** | One overview with the same three feature names used in navigation. No slide position to remember. | Swipe and dots replaced with one scrolling page and a labeled start action. |
| RoleSelect **Changed** | First-person choices and one instruction replace setup jargon. | Whole cards act as radios. Check mark, checked state and reachable Back help recovery. |
| Permissions **Changed** | Named requests, reason, optional path and written status per device capability. | Replaces repeated Allow and check icons with wrapping controls and text. Test returning from phone settings. |
| ProfileSetup **Changed** | Explicit requirements by role. Shorter relationship prompt. | Scrollable actions with Back. Check floating labels and keyboard at maximum scale. |
| Complete **Changed** | One suggestion without personal names or symptom triage. | Check with text, scalable Open action. Verify screen reader focus after transition. |
| Dashboard | Multiple starts, shortcuts and stats compete. Test finding Talk first. | Compare Talk FAB and settings icon reach with large labels and new bar. |
| VoiceBridgeHome | Start Speaking and shortcuts compete with the floating action. Prefer one consistent verb. | Check focus order of duplicate actions and clearance over the last shortcut. |
| Talk | Ready and recording cues help. Verify stop and retry are unmistakable. | Start and Stop have labels. Verify every secondary press target and orientation with one thumb. |
| MultiOption | Selection currently returns without using the text. Clarify intent with conversation owner. | Chevron and three-line limit risk hiding differences. Test long alternatives. |
| QuickPhrases | Seven categories increase scanning. Verify the user can predict immediate playback. | Check wrapping chips and last-row reach behind Add Phrase. |
| QuickPhraseEditor | Separate phrase and category clearly. | Four-line input and fixed Save height need keyboard and scaling tests. |
| PatientProfileSetup | Single name is clear. Check whether Patient is understood across roles. | Save has icon and label but fixed height. Verify keyboard dismissal. |
| CaregiverDashboard | Type, severity and activity combine sensitive fields. Confirm visibility and meaning. | Heart and history icons have text. Test long profile names and descriptions. |
| ProgressDashboard | Explain whose confidence is shown. Avoid interpretation as recovery. | Two-column stats should reflow for large percentages and labels. |
| SessionHistory | Replace reconstruction jargon with a recognizable description. | One-line titles can hide distinguishing words. Test similar openings and row reach. |
| SessionDetail | Error types and tags need ordinary-language explanations. | Verify long values beside clock and timer icons and readable alternatives. |
| Home (FAST) | Check and Practice must be distinct at first glance. Require clinical review. | Test alert versus school icons with labels, and last action above tabs. |
| PracticeMode | Verify practice distinction persists after Start. | Play icon has a label. Check start and cancel sizes and spacing. |
| CheckFlow | Practice badge and step content compete on small screens. | Test bottom Cancel separately from child actions and compact badge scaling. |
| PermissionCheck | Multiple instructions precede access. Review upload fallback and automatic advance. | Check-only status and identical Allow buttons need named alternatives. |
| FaceCheck | Separate preparation, tracking and retry prompts. | Keep camera and feedback visible with large text. Test 52-high actions. |
| ArmCheck | Phone setup and multi-step directions require recall. Test stepwise prompts. | Both arms are occupied. Test hands-free progression and numbered cues. |
| SpeechCheck | Phrase, recording and timer compete. Verify which words to read. | Test replay or retry discoverability, microphone label and scaled phrase. |
| Result | Call, script and status require clinical review and clear priority. | Test Call reach, large dispatcher text and status meaning without color. |
| SelfiHome | Distinguish calibration from starting exercises. | Re-calibration has an accessible name. Verify sighted recognition of tune icon and list reach. |
| Calibration | Explain baseline in plain words and show one step at a time. | No scroll container. Test camera, Start and Done on short screens. |
| Exercise | Three live stats compete with instructions. Evaluate a simpler view independently of scoring. | Fixed actions and non-scrolling stats risk crowding. Test propped device. |
| SessionSummary **Changed** | Removed canned coaching. Named the measured quantity and expanded Reps. | Stacked statistics with larger text and flexible Done height. |
| Settings | Account, speech, emergency, credentials and deletion share a long list. Group advanced actions separately. | Test truncated identity text, switch names and destructive icons at large scale. |
| Login (unregistered) | Check sign-in versus account creation and recovery language before routing. | Test keyboard, icon duplication and 52-high submit action. |
| VoiceCloneSetup (unregistered) | Review plan, consent and upload states before exposure. | Test mic, stop and re-record labels and scrolling at large scale with fake audio. |
| Placeholder (unregistered) | Exposes route name and developer copy. Keep unreachable. | No action or scroll. Do not use as a fallback screen. |

## Navigation and coordination

**Changed** FlatHeader now shows Back alongside the chevron, lets titles wrap and stacks at large scale. FloatingTabBar reserves its own space and safe area. Root FAB offsets account for this. Home replaces Dashboard in visible navigation only. Confirm nested screens still hide the bar, landscape safe areas, both hands, and large Settings labels on native devices.

PR #11 adds a guest PracticeEntry and scroll container to RoleSelect. When combining, retain its guest entry inside SetupPage before the role question and use a single scroll container. Test guest access without choosing a role. Leave the activity contracts, matching, scoring and session data to #2 and the linked HealStroke coordination issue. No shared-runtime edits here.

## Verification

Browser captures use React Native Web, Paper and synthetic stores, permissions and navigation. No microphone, camera, accounts or paid services. The harness renders the changed components at 390 × 844 and checks seven cases at 320 × 568. A 28px CSS text stress check on RoleSelect approximates enlarged text. It cannot substitute for Dynamic Type, Android font scaling, VoiceOver, TalkBack, physical reach or a complete native stack.

[Welcome](welcome.png) · [Role selection](role.png) · [Access](access.png) · [Profile](profile.png) · [Session summary](summary.png)

For reproduction, use a disposable checkout. The manifest requests Vision Camera 5 while the lock resolves 4.7.3. In that copy only, align the manifest to 4.7.3 for validation. This does not establish camera compatibility with v5. Use Node 24, Python Playwright and a local Chromium executable. The harness aliases native dependencies only in the test bundle.

```sh
npm pkg set dependencies.react-native-vision-camera=4.7.3
npm ci --legacy-peer-deps --ignore-scripts
npm install --no-save --legacy-peer-deps --ignore-scripts react-dom@19.1.0 react-native-web@0.21.4 esbuild@0.25.12
node_modules/.bin/tsc --noEmit
cd tests/accessibility
node build.cjs
CHROME=/path/to/chromium python check.py
```

Before merging, repeat both roles on iOS and Android at default and maximum text, in portrait and landscape, with screen readers and each hand. Deny each permission, go back, change role, finish with the keyboard visible and confirm there are no hidden actions or duplicated announcements. Validate normal and comfort palettes. Use synthetic fixtures throughout.
