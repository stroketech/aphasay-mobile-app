# Privacy declarations for review

Draft inventory for App Privacy and Data safety. Reconcile actual signed binaries, processor contracts, network observations and deletion behavior before answering either console. Do not select “no data collected” based on device storage. OS permission and a setup disclosure are insufficient evidence of consent to third-party processing.

| Evidence in src | Data and purpose | Decision to verify |
| --- | --- | --- |
| screens/aphasay/TalkScreen, hooks/fastcheck/useFastSpeechCheck, services/ai/openaiTranscription | Recorded voice sent to OpenAI for transcription. FAST responses can reveal health information. | Audio, health and user content. Obtain explicit pre-transfer consent for both entry points. Test refusal, interruption, cleanup and retention. |
| services/ai/contextInjection, aiPipeline, openaiReconstruction | Transcript plus available names, relationships, aphasia details, needs, routines, medication details and recent topics can go to OpenAI for suggested wording. | Contact info, sensitive health data and user content. Minimize context, verify caregiver authority and test with a missing profile. |
| services/ai/aiPipeline, elevenLabs, openaiTTS | Phrase or suggested text and voice selection can go to ElevenLabs or OpenAI, with device fallback. | Check text content, voice identifiers, fallback consent and any voice sample uploads separately. A tap on Quick Phrases can initiate processing. |
| screens/fastcheck/ResultScreen, services/device/location and emergency | Foreground coordinates for dispatcher script. Dialer receives a telephone URL. SMS helper can compose location and symptoms. | Verify actual SMS reachability, recipients and explicit confirmation. Check precise versus approximate and any transfer before declaring collection. |
| components/tracking, screens/selfi, stores/useSelfiStore | Camera frames and derived movement observations for exercises and FAST. | Verify on-device boundary, stored calibration, derived results, SDK telemetry and absence of frame uploads. Review facial data handling. |
| config/supabase, stores/useAuthStore, utils/mmkvStorage, stores/useSessionStore | Supabase session restoration, local AsyncStorage profile and session history including transcript and audio URI. | Trace returning sessions even without login UI. Review email, IDs, authentication tokens, backup, recordings, device transfer, shared device isolation, sign-out and deletion. |

## Required evidence

- [ ] Use synthetic fixtures and mocked providers. Verify zero third-party requests before informed opt-in, after denial and after withdrawal. Repeat for existing installs that bypass onboarding. Disable unverified network features. Do not store raw payloads, secrets or recordings in QA logs.
- [ ] Record data type, purpose, recipient, retention, linked identity, optionality, tracking, sharing exceptions, transport protection and deletion route per platform. Include SDK diagnostics. Confirm the published policy matches the build and is accessible in-app.
- [ ] Inspect archived iOS privacy reports, embedded SDK manifests, required-reason APIs and Info.plist. Do not invent approved reasons. Inspect the final merged AAB permissions and backup rules. Only camera, microphone and foreground location have intended runtime prompts. Verify no background recording or broad media access.
- [ ] The EAS pre-install hook rejects two public provider variables. It cannot inspect every local export, cached key, build step or remote response. Check compiled assets for credentials without printing values. Never ship vendor keys. Review the unused get-api-keys helper, rotate exposed credentials if found and require a secure provider architecture before enabling hosted AI.
- [ ] Privacy and clinical owners sign off on final console responses and any AI or health disclosures. Keep AphaSay conversations, recordings and practice private across HealStroke sign-in changes.

[Apple privacy](https://developer.apple.com/app-store/app-privacy-details/) · [App Review](https://developer.apple.com/app-store/review/guidelines/) · [Google Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) · [Google Health declaration](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en)
