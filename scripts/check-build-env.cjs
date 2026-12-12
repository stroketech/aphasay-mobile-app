// EAS runs this before installing dependencies. Never print secret values.
const forbidden = ['EXPO_PUBLIC_OPENAI_KEY', 'EXPO_PUBLIC_ELEVENLABS_KEY'];
if (forbidden.some(name => process.env[name])) {
  console.error('Build stopped. Remove public AI provider credentials from the build environment.');
  process.exitCode = 1;
}
