import { tileWord, type Clip } from './playback';
import type { Pack, Tile } from '../runtime';

// Keep AP-011 answer IDs intact. Bind each recording to a specific source
// revision so that an edited English activity cannot inherit a stale translation.
const translations: Record<string, Record<string, [string, string, number]>> = {
  'match-0cd98673c05e2bbe': {
    l0: [
      'Hot',
      'Caliente',
      require('../../../assets/pronunciation/es-419/caliente.wav'),
    ],
    l1: [
      'Open',
      'Abierto',
      require('../../../assets/pronunciation/es-419/abierto.wav'),
    ],
    l2: [
      'Full',
      'Lleno',
      require('../../../assets/pronunciation/es-419/lleno.wav'),
    ],
    r0: [
      'Cold',
      'Frío',
      require('../../../assets/pronunciation/es-419/frio.wav'),
    ],
    r1: [
      'Closed',
      'Cerrado',
      require('../../../assets/pronunciation/es-419/cerrado.wav'),
    ],
    r2: [
      'Empty',
      'Vacío',
      require('../../../assets/pronunciation/es-419/vacio.wav'),
    ],
  },
  'group-e8b0ec6a90aacef5': {
    a0: [
      'Apple',
      'Manzana',
      require('../../../assets/pronunciation/es-419/manzana.wav'),
    ],
    a1: [
      'Pear',
      'Pera',
      require('../../../assets/pronunciation/es-419/pera.wav'),
    ],
    a2: [
      'Banana',
      'Plátano',
      require('../../../assets/pronunciation/es-419/platano.wav'),
    ],
    b0: [
      'Hat',
      'Sombrero',
      require('../../../assets/pronunciation/es-419/sombrero.wav'),
    ],
    b1: [
      'Coat',
      'Abrigo',
      require('../../../assets/pronunciation/es-419/abrigo.wav'),
    ],
    b2: [
      'Shoe',
      'Zapato',
      require('../../../assets/pronunciation/es-419/zapato.wav'),
    ],
    a: [
      'Fruit',
      'Fruta',
      require('../../../assets/pronunciation/es-419/fruta.wav'),
    ],
    b: [
      'Clothing',
      'Ropa',
      require('../../../assets/pronunciation/es-419/ropa.wav'),
    ],
  },
};

export function matchingCatalog(source: Pack, assets: Record<string, number>) {
  const clips: Clip[] = [];
  const spanish: Pack = {
    ...source,
    locale: 'es-419',
    items: [],
    source: 'AphaSay Latin American Spanish matching drafts v1',
  };
  for (const item of source.items) {
    const r = item.response;
    if (r.kind !== 'pairs' && r.kind !== 'groups') continue;
    const tiles = [...r.left, ...r.right];
    for (const tile of tiles) {
      if (assets[tile.label])
        clips.push({
          ...tileWord(item.id, tile, source.locale, String(source.version)),
          asset: assets[tile.label],
          review: 'pending',
        });
    }
    const map = translations[item.id];
    if (
      source.locale !== 'en-US' ||
      source.version !== 1 ||
      !map ||
      tiles.length !== Object.keys(map).length ||
      !tiles.every((t) => map[t.id]?.[0] === t.label)
    )
      continue;
    const translate = (tile: Tile) => {
      const [, label, asset] = map[tile.id];
      const translated = { id: tile.id, label };
      clips.push({
        ...tileWord(
          item.id,
          translated,
          spanish.locale,
          String(spanish.version),
        ),
        asset,
        review: 'pending',
      });
      return translated;
    };
    const pairs = r.kind === 'pairs';
    const left = r.left.map(translate),
      right = r.right.map(translate);
    const target = r.links.find((link) => link.from === left[0].id)!.to;
    spanish.items.push({
      id: item.id,
      title: pairs ? 'Palabras opuestas' : 'Agrupa las palabras',
      prompt: pairs
        ? 'Elige una palabra y después su opuesto.'
        : 'Elige una palabra y después su grupo.',
      hint:
        left[0].label +
        ' va con ' +
        right.find((t) => t.id === target)!.label +
        '.',
      response: { ...r, left, right },
    });
  }
  return { spanish, clips };
}
