require('esbuild').build({
  entryPoints: ['view.jsx'],
  bundle: true,
  outfile: 'bundle.js',
  define: { global: 'globalThis', __DEV__: 'false', 'process.env.NODE_ENV': '"production"' },
  alias: {
    'react-native': 'react-native-web',
    '@expo/vector-icons/MaterialCommunityIcons': './icon.jsx',
  },
  resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.jsx', '.json'],
  loader: { '.png': 'dataurl', '.js': 'jsx' },
  plugins: [
    {
      name: 'stub',
      setup(b) {
        b.onResolve({ filter: /^@react-navigation\/native$/ }, (args) =>
          /(?:PracticeEntry|DashboardScreen|SettingsScreen|TalkScreen|QuickPhrasesScreen)\.tsx$/.test(
            args.importer,
          )
            ? { path: require.resolve('./fake.js') }
            : undefined,
        );
        b.onResolve(
          {
            filter:
              /^(?:expo-audio|expo-speech|expo-secure-store)$|(?:device\/(?:talkClip|audioRecording)|networking\/apiKeyManager|ai\/(?:elevenLabs|aiPipeline)|practice\/(?:listen\/ListenPractice|everyday\/EverydayPreview))$/,
          },
          () => ({ path: require.resolve('./fake.js') }),
        );
        b.onResolve(
          {
            filter:
              /(?:^expo-linear-gradient$|^react-native-mediapipe$|components\/tracking$|hooks\/(?:fastcheck|selfi|useFaceTracking)|device\/(?:haptics|emergency|location)$)/,
          },
          () => ({
            path: require.resolve('./fake.js'),
          }),
        );
        b.onResolve({ filter: /stores\/use|device\/permissions/ }, () => ({
          path: require.resolve('./fake.js'),
        }));
      },
    },
  ],
});
