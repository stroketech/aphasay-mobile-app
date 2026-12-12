export const words = ['cup', 'book', 'shoe', 'key'] as const;
export type Word = (typeof words)[number];
type Count = 2 | 3 | 4;
type Result = 'independent' | 'supported' | 'miss' | 'skipped';

function shuffle<T>(items: readonly T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function start(count: Count = 2) {
  const deck = shuffle(words).map((target) => {
    const others = shuffle(words.filter((word) => word !== target));
    return { target, choices: shuffle([target, ...others.slice(0, count - 1)]) };
  });
  return {
    count,
    deck,
    index: 0,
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
      return a.ok ? { ...s, audio: 'heard' } : { ...s, audio: 'failed', interrupted: true };
    case 'clue':
      return { ...s, clue: true, audio: 'idle' };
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
