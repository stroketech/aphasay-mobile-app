// Stable keys keep favorites intact when the board is rearranged.
const groups = {
  Needs: [
    ['yes', '✅', 'Yes'],
    ['no', '✋', 'No'],
    ['help', '🙋', 'Help me please'],
    ['stop', '🛑', 'Please stop'],
    ['unsure', '❓', 'I am not sure'],
    ['bath', '🚽', 'I need the bathroom'],
    ['water', '💧', 'I need water'],
    ['rest', '🛏️', 'I need to rest'],
    ['food', '🍽️', 'I am hungry'],
    ['wait', '⏳', 'Please wait'],
    ['again', '🔁', 'Please say that again'],
    ['slow', '🐢', 'Please speak slowly'],
    ['time', '⏳', 'I need more time'],
    ['write', '✍️', 'Please write it down'],
    ['meds', '💊', 'I need my medication'],
    ['doctor', '🩺', 'Call my doctor'],
    ['dizzy', '💫', 'I feel dizzy'],
  ],
  Pain: [
    ['hurt', '🩹', 'I am in pain'],
    ['here', '👇', 'It hurts here'],
    ['head', '🤕', 'I have a headache'],
    ['back', '🩹', 'My back hurts'],
    ['arm', '💪', 'My arm hurts'],
    ['leg', '🦵', 'My leg hurts'],
    ['more', '⬆️', 'It hurts more'],
    ['less', '⬇️', 'It hurts less'],
  ],
  Emotions: [
    ['happy', '🙂', 'I am happy'],
    ['sad', '😢', 'I am sad'],
    ['angry', '😣', 'I am frustrated'],
    ['love', '❤️', 'I love you'],
    ['fear', '😟', 'I am scared'],
    ['calm', '😌', 'I feel calm'],
  ],
  People: [
    ['family', '👪', 'I want my family'],
    ['friend', '🤝', 'I want my friend'],
    ['nurse', '🩺', 'I need a nurse'],
    ['carer', '🤲', 'I need my caregiver'],
  ],
  Places: [
    ['home', '🏠', 'I want to go home'],
    ['garden', '🌿', 'I want to go outside'],
    ['room', '🛏️', 'I want to go to my room'],
    ['clinic', '🏥', 'I want to go to the clinic'],
  ],
  Activities: [
    ['music', '🎵', 'I want music'],
    ['tv', '📺', 'I want to watch TV'],
    ['read', '📖', 'I want to read'],
    ['chat', '💬', 'I want to talk'],
  ],
  Greetings: [
    ['hello', '👋', 'Hello'],
    ['morning', '🌞', 'Good morning'],
    ['how', '💬', 'How are you?'],
    ['thanks', '🙏', 'Thank you'],
    ['bye', '👋', 'Goodbye'],
  ],
  Emergency: [
    ['now', '🆘', 'I need help now'],
    ['wrong', '⚠️', 'Something is wrong'],
    ['call', '📞', 'Call 911'],
  ],
};
export type Group = keyof typeof groups;
export const categories = Object.keys(groups) as Group[];
export const icons = ['💬', '❤️', '🏠', '📞', '🚽', '🥤', '🛏️', '🤲', '🎵', '🩹', '👋', '⌚'];
export type Phrase = { icon?: string; id: string; text: string; group: Group };
export type Card = Phrase & { symbol?: string };
export type Board = { custom: Phrase[]; stars: string[] };
export const defaults: Card[] = categories.flatMap((group) =>
  groups[group].map(([id, symbol, text]) => ({ id, symbol, text, group })),
);
export const empty: Board = { custom: [], stars: [] };

export function visible(board: Board, group: Filter) {
  const cards: Card[] = [...board.custom, ...defaults];
  if (group === 'All') return cards;
  if (group === 'My cards') return board.custom as Card[];
  if (group === 'Favorites') return board.stars.flatMap((id) => cards.filter((c) => c.id === id));
  return cards.filter((c) => c.group === group);
}
export function toggle(board: Board, id: string): Board {
  const stars = board.stars;
  return { ...board, stars: stars.includes(id) ? stars.filter((s) => s !== id) : [...stars, id] };
}
export function remove(board: Board, id: string): Board {
  return {
    custom: board.custom.filter((p) => p.id !== id),
    stars: board.stars.filter((s) => s !== id),
  };
}
export function decode(raw: string | null): Board {
  if (raw === null) return empty;
  const data = JSON.parse(raw);
  if (!Array.isArray(data?.custom) || !Array.isArray(data?.stars)) throw Error('Invalid board');
  const ids = new Set(defaults.map((c) => c.id));
  for (const p of data.custom) {
    if (
      typeof p?.id !== 'string' ||
      !/^u\d+$/.test(p.id) ||
      ids.has(p.id) ||
      (p.icon !== undefined && !icons.includes(p.icon)) ||
      !categories.includes(p.group) ||
      typeof p.text !== 'string' ||
      !p.text.trim() ||
      p.text.length > 120
    )
      throw Error('Invalid phrase');
    ids.add(p.id);
  }
  if (data.stars.some((id: string) => !ids.has(id))) throw Error('Invalid favorite');
  return {
    custom: data.custom.map(({ id, text, group, icon }: Phrase) => ({ id, text, group, icon })),
    stars: [...new Set<string>(data.stars)],
  };
}

// Serialize reads after in-flight writes even when navigating away and back.
let pending = Promise.resolve();
export function ordered<T>(task: () => Promise<T>) {
  const result = pending.then(task);
  pending = result.then(
    () => {},
    () => {},
  );
  return result;
}

type Engine = {
  stop: () => Promise<void>;
  speak: (
    text: string,
    options: {
      language: string;
      rate: number;
      onDone: () => void;
      onStopped: () => void;
      onError: () => void;
    },
  ) => void;
};
export type Status = 'idle' | 'playing' | 'failed';
export function player(engine: Engine, status: (value: Status) => void, limit = 45000) {
  let generation = 0;
  let active = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function halt() {
    try {
      return engine.stop();
    } catch {
      return Promise.reject(new Error('Stop unavailable'));
    }
  }
  return {
    async play(text: string, rate = 0.9) {
      const token = ++generation;
      active = true;
      status('playing');
      function finish(next: Status) {
        if (token !== generation) return;
        clearTimeout(timer);
        active = false;
        generation++;
        status(next);
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (token !== generation) return;
        finish('failed');
        void halt().catch(() => {});
      }, limit);
      try {
        await halt();
        if (token !== generation) return;
        engine.speak(text, {
          language: 'en-US',
          rate,
          onDone: () => finish('idle'),
          onStopped: () => finish('idle'),
          onError: () => finish('failed'),
        });
      } catch {
        finish('failed');
      }
    },
    stop() {
      if (!active) return;
      const token = ++generation;
      active = false;
      status('idle');
      clearTimeout(timer);
      void halt().catch(() => {
        if (token === generation) status('failed');
      });
    },
  };
}

export type Filter = Group | 'Favorites' | 'All' | 'My cards';
export const filters: Filter[] = ['Favorites', 'My cards', 'All', ...categories];
export const normalize = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
export function search(board: Board, filter: Filter, query: string) {
  const words = normalize(query).split(' ');
  return visible(board, filter).filter((card) => {
    const haystack = normalize(card.group + ' ' + card.text);
    return words.every((w) => haystack.includes(w));
  });
}
export function draftId(board: Board, now = Date.now()) {
  while (board.custom.some((p) => p.id === 'u' + now)) now++;
  return 'u' + now;
}
export function change(board: Board, draft: Phrase, star: boolean) {
  const phrase = { ...draft, text: draft.text.trim().replace(/\s+/g, ' ') };
  if (!phrase.text || phrase.text.length > 120)
    throw Error('Enter a phrase of 1 to 120 characters.');
  if (
    visible(board, phrase.group).some(
      (p) => p.id !== phrase.id && normalize(p.text) === normalize(phrase.text),
    )
  )
    throw Error('This phrase is already in ' + phrase.group + '.');
  const custom = board.custom.some((p) => p.id === phrase.id)
    ? board.custom.map((p) => (p.id === phrase.id ? phrase : p))
    : [phrase, ...board.custom];
  return {
    custom,
    stars: board.stars.includes(phrase.id) === star ? board.stars : toggle(board, phrase.id).stars,
  };
}
export function promote(board: Board, id: string) {
  if (!board.stars.includes(id)) return board;
  return { ...board, stars: [id, ...board.stars.filter((s) => s !== id)] };
}
export function bytes(board: Board) {
  return encodeURIComponent(JSON.stringify(board)).replace(/%../g, 'x').length;
}
export function columns(width: number, scale: number, large: boolean) {
  return Math.max(
    1,
    Math.min(
      large ? 2 : 4,
      Math.floor((Math.min(width, 960) - 20) / ((large ? 265 : 162) * Math.max(1, scale))),
    ),
  );
}
export async function commitBoard(
  read: () => Promise<string | null>,
  write: (raw: string) => Promise<void>,
  before: Board,
  after: Board,
) {
  if (bytes(after) > 2000) throw Error('full');
  return ordered(async () => {
    const stored = decode(await read());
    // A write may have reached SecureStore even when its acknowledgement was lost.
    // Normalize property order and reject malformed data before comparison.
    const canonical = JSON.stringify(stored);
    if (canonical === JSON.stringify(decode(JSON.stringify(after)))) return;
    if (canonical !== JSON.stringify(decode(JSON.stringify(before)))) throw Error('stale');
    await write(JSON.stringify(after));
  });
}

// A personal card may reuse identical bundled words. Never approximate, strip
// punctuation or match a substring: that could change the intended meaning.
export function recordingFor(card: Card) {
  return defaults.find((c) => c.text === card.text)?.id;
}
