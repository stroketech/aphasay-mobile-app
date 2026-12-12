// Export the existing brand mark without the nested transparent and white margins.
const sharp = require('sharp');
async function exportIcons() {
  const source = await sharp('assets/icon.png').flatten({ background: '#fff' }).png().toBuffer();
  const mark = await sharp(source).trim({ threshold: 20 }).png().toBuffer();
  for (const [size, file] of [[1024, 'assets/ios-store.png'], [512, 'release/play-icon.png']]) {
    const logo = await sharp(mark).resize(Math.round(size * 0.72)).png().toBuffer();
    const canvas = sharp({ create: { width: size, height: size, channels: 3, background: '#fff' } });
    const png = await canvas.composite([{ input: logo }]).png().toBuffer();
    const output = sharp(png);
    await (size === 1024 ? output.removeAlpha() : output.ensureAlpha()).png().toFile(file);
  }
}
exportIcons().catch(error => { console.error(error); process.exitCode = 1; });
