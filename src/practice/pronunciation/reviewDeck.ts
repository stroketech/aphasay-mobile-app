import type { Clip, Word } from './playback';

const ids = ['sun', 'moon', 'star'];
function words(locale: string, labels: string[]): Word[] {
  return ids.map((id, index) => ({ id: 'sky.' + id, text: labels[index], locale, revision: '1' }));
}

export const english = words('en-US', ['Sun', 'Moon', 'Star']);
export const spanish = words('es-419', ['Sol', 'Luna', 'Estrella']);

// Review builds only. Do not mark approved without recording sign-off.
export const englishSamples: Clip[] = [
  { ...english[0], asset: require('../../../assets/pronunciation/sun.wav'), review: 'pending' },
  { ...english[1], asset: require('../../../assets/pronunciation/moon.wav'), review: 'pending' },
  { ...english[2], asset: require('../../../assets/pronunciation/star.wav'), review: 'pending' },
];

export const samples: Clip[] = [
  ...englishSamples,
  { ...spanish[0], asset: require('../../../assets/pronunciation/es-419/sol.wav'), review: 'pending' },
  { ...spanish[1], asset: require('../../../assets/pronunciation/es-419/luna.wav'), review: 'pending' },
  { ...spanish[2], asset: require('../../../assets/pronunciation/es-419/estrella.wav'), review: 'pending' },
];
