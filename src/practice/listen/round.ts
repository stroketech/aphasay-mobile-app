export const scope = {
  curriculum: 'listen-match',
  locale: 'en-US',
  version: '2',
  review: 'pending',
} as const;
export const groups = {
  table: ['cup', 'bowl', 'plate', 'spoon'],
  desk: ['book', 'pen', 'paper', 'pencil'],
  clothing: ['shoe', 'sock', 'shirt', 'coat'],
  home: ['key', 'door', 'chair', 'lamp'],
  food: ['bread', 'rice', 'apple', 'cheese'],
  animals: ['dog', 'cat', 'bird', 'horse'],
} as const;
export const words = Object.values(groups).flat();
export type Word = (typeof words)[number];
export const levels = [2, 3, 4, 'related'] as const;
export type Level = (typeof levels)[number];
export const lengths = [4, 8, 12, 24] as const;
export type Length = (typeof lengths)[number];
type Result = 'independent' | 'supported' | 'miss' | 'skipped';

function shuffle<T>(items: readonly T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function start(level: Level = 2, length: Length = 4) {
  const count = level === 'related' ? 4 : level;
  const categories: readonly (readonly Word[])[] = Object.values(groups);
  // Mixed rounds draw one word per category. Related rounds stay within one set.
  const deck = shuffle(words)
    .slice(0, length)
    .map((target) => {
      const family = categories.find((group) => group.includes(target))!;
      const others =
        level === 'related'
          ? family.filter((word) => word !== target)
          : shuffle(categories.filter((group) => group !== family))
              .slice(0, count - 1)
              .map((group) => shuffle(group)[0]);
      return { target, choices: shuffle([target, ...others]) };
    });
  return {
    level,
    count,
    deck,
    index: 0,
    plays: 0,
    replays: 0,
    clues: 0,
    results: [] as Result[],
    audio: 'idle' as 'idle' | 'playing' | 'heard' | 'failed',
    request: 0,
    slow: false,
    clue: false,
    interrupted: false,
    readerUsed: false,
  };
}
type State = ReturnType<typeof start>;
type Action =
  | { type: 'play'; slow: boolean }
  | { type: 'end'; request: number; ok: boolean }
  | { type: 'interrupt' | 'reader' | 'clue' | 'skip' | 'next' }
  | { type: 'answer'; word: Word; assisted: boolean };

export function reduce(s: State, a: Action): State {
  const item = s.deck[s.index];
  if (!item) return s;
  if (s.results[s.index]) {
    return a.type === 'next'
      ? {
          ...s,
          index: s.index + 1,
          plays: 0,
          audio: 'idle',
          clue: false,
          interrupted: false,
          readerUsed: false,
          slow: false,
        }
      : s;
  }
  switch (a.type) {
    case 'next':
      return s;
    case 'play':
      return { ...s, audio: 'playing', request: s.request + 1, slow: a.slow };
    case 'reader':
      return { ...s, readerUsed: true };
    case 'interrupt':
      if (s.audio !== 'playing') return s;
      return { ...s, audio: 'failed', interrupted: true };
    case 'end':
      if (s.audio !== 'playing' || a.request !== s.request) return s;
      return a.ok
        ? { ...s, audio: 'heard', plays: s.plays + 1, replays: s.replays + Number(s.plays > 0) }
        : { ...s, audio: 'failed', interrupted: true };
    case 'clue':
      return s.clue ? s : { ...s, clue: true, clues: s.clues + 1, audio: 'idle' };
    case 'skip':
      return { ...s, audio: 'idle', results: [...s.results, 'skipped'] };
    case 'answer': {
      if (
        !item.choices.includes(a.word) ||
        s.audio === 'playing' ||
        (!s.clue && s.audio !== 'heard')
      )
        return s;
      const supported = a.assisted || s.readerUsed || s.clue || s.interrupted;
      const result = a.word !== item.target ? 'miss' : supported ? 'supported' : 'independent';
      return { ...s, results: [...s.results, result] };
    }
  }
}
