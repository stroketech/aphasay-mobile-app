import { createPlayback, type Clip } from './pronunciation/playback';
import { prepare, openClip } from './pronunciation/native';
import { clips } from './listen/clips';
export const assets: Record<string, number> = {
  Hot: require('./audio/hot.mp3'),
  Open: require('./audio/open.mp3'),
  Full: require('./audio/full.mp3'),
  Cold: require('./audio/cold.mp3'),
  Empty: require('./audio/empty.mp3'),
  Closed: require('./audio/closed.mp3'),
  Banana: require('./audio/banana.mp3'),
  Pear: require('./audio/pear.mp3'),
  Coat: require('./audio/coat.mp3'),
  Hat: require('./audio/hat.mp3'),
  Apple: require('./audio/apple.mp3'),
  Fruit: require('./audio/fruit.mp3'),
  Clothing: require('./audio/clothing.mp3'),
  'Good morning': require('./audio/repeat.mp3'),
  Pouring: require('./audio/pour.mp3'),
  'Water is pouring into a cup.': require('./audio/describe.mp3'),
  'A train and a bus.': require('./audio/category.mp3'),
  'Could I have water, please?': require('./audio/conversation.mp3'),
  'Choose the key, then the book.': require('./audio/directions.mp3'),
  'Could you say that again?': require('./audio/repair.mp3'),
  'The door is open.': require('./audio/aloud.mp3'),
  'Hello. I am here for my appointment.': require('./audio/script.mp3'),
  Cup: clips.cup[0],
  Shoe: clips.shoe[0],
};
const catalog: Clip[] = Object.entries(assets).map(([text, asset]) => ({
  text,
  id: text,
  asset,
  locale: 'en-US',
  revision: '1',
  review: 'pending',
}));
export function offlinePlayer() {
  let report: ((ok: boolean) => void) | undefined;
  const audio = createPlayback(
    prepare,
    openClip,
    (_, status) => {
      if (status === 'loading' || status === 'playing') return;
      const callback = report;
      report = undefined;
      callback?.(status === 'idle');
    },
    { clips: catalog, preview: __DEV__ },
  );
  return {
    play(text: string, finish: (ok: boolean) => void) {
      report = finish;
      void audio.play({ text, id: text, locale: 'en-US', revision: '1' });
    },
    stop() {
      report = undefined;
      audio.dispose();
    },
  };
}
