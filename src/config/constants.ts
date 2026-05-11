export const CheckConstants = {
  faceCheckDuration: 10,
  armCheckDuration: 10,
  speechCheckDuration: 15,
  faceDroopThreshold: 0.35,
  armDriftThreshold: 0.05,
  speechSimilarityThreshold: 0.6,
  speechConfidenceThreshold: 0.4,
  targetPhrase: "You can't teach an old dog new tricks",
  emergencyNumber: '911',
} as const;

export const AIConstants = {
  transcriptionModel: 'gpt-4o-transcribe',
  reconstructionModel: 'gpt-4o',
  ttsModel: 'tts-1-hd',
  elevenLabsModel: 'eleven_multilingual_v2',
  reconstructionTemperature: 0.3,
  highConfidenceThreshold: 0.8,
  mediumConfidenceThreshold: 0.5,
  openAIBaseURL: 'https://api.openai.com/v1',
  elevenLabsBaseURL: 'https://api.elevenlabs.io/v1',
} as const;

export const TTSVoices = [
  'alloy',
  'echo',
  'fable',
  'onyx',
  'nova',
  'shimmer',
] as const;

export type TTSVoice = (typeof TTSVoices)[number];

export const DisclaimerCopy = {
  title: 'Important Disclaimer',
  body: `This app is designed to help identify potential signs of stroke using the FAST method (Face, Arms, Speech, Time). It is NOT a medical device and should NOT be used as a substitute for professional medical evaluation.

If you or someone else is experiencing symptoms of a stroke, call 911 (or your local emergency number) immediately.

This app is intended for educational and screening purposes only. Results should not be considered a medical diagnosis. Always seek immediate medical attention if stroke is suspected.`,
  acknowledgeButton: 'I Understand',
} as const;
