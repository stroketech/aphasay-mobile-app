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
          args.importer.endsWith('/PracticeEntry.tsx') ? { path: require.resolve('./fake.js') } : undefined);
        b.onResolve({ filter: /stores\/use|device\/permissions/ }, () => ({
          path: require.resolve('./fake.js'),
        }));
      },
    },
  ],
});
