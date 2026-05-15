// Expo config plugin that survives `expo prebuild --clean`:
//
//   1. Copies MediaPipe `.task` model files from `assets/models/` into
//      `android/app/src/main/assets/` so the native loader can find them.
//   2. Patches `android/app/build.gradle` so AAPT does NOT compress the
//      `.task` (and `.tflite`, `.bin`) extensions in the release APK.
//      Without this, MediaPipe can't mmap the model in release builds
//      and detection silently fails.
//
// Wired in `app.json` under `plugins`.

const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('@expo/config-plugins');

const MODEL_FILES = ['face_landmarker.task', 'pose_landmarker.task'];

function copyMediaPipeModels(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const projectRoot = cfg.modRequest.projectRoot;
      const srcDir = path.join(projectRoot, 'assets', 'models');
      const destDir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'assets',
      );
      if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

      for (const name of MODEL_FILES) {
        const src = path.join(srcDir, name);
        const dest = path.join(destDir, name);
        if (!fs.existsSync(src)) {
          console.warn(
            `[withMediaPipeAssets] source model missing: ${src} — skipping`,
          );
          continue;
        }
        fs.copyFileSync(src, dest);
      }
      return cfg;
    },
  ]);
}

function patchBuildGradleNoCompress(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const gradlePath = path.join(
        cfg.modRequest.platformProjectRoot,
        'app',
        'build.gradle',
      );
      if (!fs.existsSync(gradlePath)) return cfg;

      let contents = fs.readFileSync(gradlePath, 'utf8');
      const marker = "noCompress 'task'";
      if (contents.includes(marker)) return cfg; // already patched

      // Append the noCompress directives inside the existing
      // `androidResources { … }` block, immediately after ignoreAssetsPattern.
      contents = contents.replace(
        /(androidResources\s*\{[^}]*ignoreAssetsPattern[^\n]*)\n/,
        `$1\n` +
          `        // Added by plugins/withMediaPipeAssets.js — keep MediaPipe model files\n` +
          `        // uncompressed so the native code can mmap them in release APKs.\n` +
          `        noCompress 'task'\n` +
          `        noCompress 'tflite'\n` +
          `        noCompress 'bin'\n`,
      );
      fs.writeFileSync(gradlePath, contents);
      return cfg;
    },
  ]);
}

module.exports = function withMediaPipeAssets(config) {
  config = copyMediaPipeModels(config);
  config = patchBuildGradleNoCompress(config);
  return config;
};
