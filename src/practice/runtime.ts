// Framework-free consumer contract. Private attempts never enter the authored pack.
export type Tile = { id: string; label: string };
type Link = { from: string; to: string };
type Match = {
  kind: 'pairs' | 'groups';
  left: Tile[];
  right: Tile[];
  links: Link[];
};
export type Response =
  | Match
  | {
      kind:
        | 'listen'
        | 'read'
        | 'picture'
        | 'yesno'
        | 'association'
        | 'completion'
        | 'functional';
      options: Tile[];
      target: string;
    }
  | { kind: 'name'; asset: 'cup-v1'; answer: string }
  | {
      kind:
        | 'repeat'
        | 'action'
        | 'describe'
        | 'category'
        | 'conversation'
        | 'repair'
        | 'aloud'
        | 'script';
      answer: string;
    }
  | { kind: 'directions'; instruction: string; tiles: Tile[]; order: string[] }
  | {
      kind: 'features';
      steps: { prompt: string; options: Tile[]; target: string }[];
    }
  | { kind: 'sequence' | 'spell'; tiles: Tile[]; order: string[] };
export type Activity = {
  id: string;
  title: string;
  prompt: string;
  hint: string;
  response: Response;
};
export type Pack = {
  version: 1;
  locale: 'en-US' | 'es-419';
  source: string;
  review: 'pending';
  publishable: false;
  items: Activity[];
};

function tiles(x: unknown): x is Tile[] {
  return (
    Array.isArray(x) &&
    x.length >= 2 &&
    x.length <= 6 &&
    x.every(
      (t) =>
        t &&
        typeof t.id === 'string' &&
        /^[\w-]+$/.test(t.id) &&
        typeof t.label === 'string' &&
        t.label.trim(),
    ) &&
    new Set(x.map((t) => t.id)).size === x.length &&
    new Set(x.map((t) => t.label.trim().toLowerCase())).size === x.length
  );
}
export function importMatching(input: unknown): Activity {
  const reject = (): never => {
    throw Error('Invalid matching draft');
  };
  if (!input || typeof input !== 'object') return reject();
  const d = input as Record<string, unknown>;
  if (
    typeof d.id !== 'string' ||
    !d.id.trim() ||
    d.review !== 'pending' ||
    d.publishable !== false
  )
    return reject();
  const pairs = d.template === 'pair-association';
  if (!pairs && d.template !== 'category-grouping') return reject();
  const left = pairs ? d.left : d.items,
    right = pairs ? d.right : d.groups;
  if (
    !tiles(left) ||
    !tiles(right) ||
    new Set([...left, ...right].map((t) => t.id)).size !==
      left.length + right.length
  )
    return reject();
  const links = pairs
    ? d.relationships
    : left.map((t) => ({
        from: t.id,
        to: (t as Tile & { groupId: string }).groupId,
      }));
  if (
    !Array.isArray(links) ||
    links.length !== left.length ||
    !left.every((t) => links.some((l) => l?.from === t.id)) ||
    !right.every(
      (t) => links.filter((l) => l?.to === t.id).length === (pairs ? 1 : 3),
    ) ||
    (pairs
      ? left.length !== right.length || left.length > 4
      : left.length !== 6 || right.length !== 2)
  )
    return reject();
  const tile = ({ id, label }: Tile) => ({ id, label });
  return {
    id: d.id,
    title: pairs ? 'Word pairs' : 'Sort words',
    prompt: pairs
      ? d.topic === 'opposites'
        ? 'Choose a word, then its opposite.'
        : 'Choose two related words.'
      : 'Choose a word, then its group.',
    hint:
      left[0].label +
      ' goes with ' +
      right.find((t) => t.id === links.find((l) => l.from === left[0].id).to)!
        .label +
      '.',
    response: {
      kind: pairs ? 'pairs' : 'groups',
      left: left.map(tile),
      right: right.map(tile),
      links: links.map(({ from, to }) => ({ from, to })),
    },
  };
}

export type Result =
  | 'independent'
  | 'supported'
  | 'not-yet'
  | 'unscored'
  | 'skipped';
export type Attempt = {
  itemId: string;
  modality: Response['kind'];
  result: Result;
  usedCue: boolean;
  answerPlayed: boolean;
  heard: boolean;
};
export type Round = {
  hintShown: boolean;
  selected: string;
  done: string[];
  supported: boolean;
  answerPlayed: boolean;
  heard: boolean;
  reveal: boolean;
  message: string;
};
export const start = (): Round => ({
  selected: '',
  done: [],
  supported: false,
  hintShown: false,
  answerPlayed: false,
  heard: false,
  reveal: false,
  message: '',
});
export type Event =
  | {
      type:
        | 'assisted'
        | 'hint'
        | 'reveal'
        | 'undo'
        | 'stimulusDone'
        | 'answerDone'
        | 'failed';
    }
  | { type: 'tap'; id: string };
export function update(r: Response, s: Round, e: Event): Round {
  switch (e.type) {
    case 'assisted':
      return s.supported ? s : { ...s, supported: true };
    case 'hint':
      return { ...s, supported: true, hintShown: true, message: 'Hint shown.' };
    case 'reveal':
      return { ...s, supported: true, reveal: true, message: 'Answer shown.' };
    case 'failed':
      return {
        ...s,
        message: 'Audio unavailable. Try again or show the answer.',
      };
    case 'answerDone':
      return 'answer' in r && r.kind !== 'repeat' && r.kind !== 'aloud'
        ? {
            ...s,
            supported: true,
            answerPlayed: true,
            message: 'Answer played.',
          }
        : s;
    case 'stimulusDone':
      return r.kind === 'listen' || r.kind === 'directions'
        ? { ...s, heard: true, message: 'Choose a word.' }
        : s;
    case 'undo':
      return {
        ...s,
        selected: '',
        done: s.selected ? s.done : s.done.slice(0, -1),
        message: '',
      };
  }
  const id = e.id;
  if (s.done.includes(id)) return s;
  const retry = { ...s, supported: true, message: 'Try again, or use a hint.' };
  switch (r.kind) {
    case 'features': {
      const step = r.steps[s.done.length];
      if (!step?.options.some((t) => t.id === id)) return s;
      return step.target === id
        ? { ...s, done: [...s.done, id], message: 'Matched.' }
        : retry;
    }
    case 'groups':
    case 'pairs': {
      const left = r.left.find((t) => t.id === id);
      if (left)
        return { ...s, selected: id, message: left.label + ' selected.' };
      if (!s.selected || !r.right.some((t) => t.id === id)) return s;
      if (!r.links.some((l) => l.from === s.selected && l.to === id))
        return retry;
      return {
        ...s,
        done: [...s.done, s.selected],
        selected: '',
        message: 'Matched.',
      };
    }
    case 'directions':
    case 'spell':
    case 'sequence':
      if (s.done.length >= r.order.length) return s;
      if (r.kind === 'directions' && !s.heard && !s.reveal) return s;
      if (!r.tiles.some((t) => t.id === id)) return s;
      return r.order[s.done.length] === id
        ? { ...s, done: [...s.done, id], message: 'Added.' }
        : retry;
    case 'listen':
    case 'picture':
    case 'yesno':
    case 'association':
    case 'completion':
    case 'functional':
    case 'read':
      if (
        s.done.length ||
        !r.options.some((t) => t.id === id) ||
        (r.kind === 'listen' && !s.heard && !s.reveal)
      )
        return s;
      return id === r.target
        ? { ...s, done: [id], message: 'Matched.' }
        : retry;
    default:
      return s;
  }
}
export function complete(r: Response, s: Round) {
  switch (r.kind) {
    case 'features':
      return s.done.length === r.steps.length;
    case 'pairs':
    case 'groups':
      return s.done.length === r.left.length;
    case 'sequence':
    case 'directions':
    case 'spell':
      return s.done.length === r.order.length;
    case 'listen':
    case 'picture':
    case 'yesno':
    case 'association':
    case 'completion':
    case 'functional':
    case 'read':
      return s.done.length === 1;
    default:
      return false;
  }
}
export type Session = { round: Round; attempts: Attempt[] };
export const begin = (): Session => ({ round: start(), attempts: [] });
export type Action =
  | Event
  | { type: 'finish'; itemId: string; rating?: 'tried' | 'not-yet' | 'skip' };
export function advance(pack: Pack, state: Session, e: Action): Session {
  const item = pack.items[state.attempts.length];
  if (!item) return state;
  const r = item.response,
    s = state.round;
  if (e.type !== 'finish') return { ...state, round: update(r, s, e) };
  if (e.itemId !== item.id) return state;
  const self = 'answer' in r;
  const result: Result =
    e.rating === 'skip'
      ? 'skipped'
      : self && e.rating === 'not-yet'
        ? 'not-yet'
        : (self ? e.rating === 'tried' : complete(r, s))
          ? s.supported
            ? 'supported'
            : 'independent'
          : 'unscored';
  return {
    round: start(),
    attempts: [
      ...state.attempts,
      {
        itemId: item.id,
        modality: r.kind,
        result,
        usedCue: s.hintShown || s.answerPlayed || s.reveal,
        answerPlayed: s.answerPlayed,
        heard: s.heard,
      },
    ],
  };
}

// Invalidate on replacement, navigation, interruption or failure. Only one terminal callback wins.
export function playbackGate() {
  let token = 0;
  return {
    cancel() {
      token++;
    },
    begin(done: () => void, failed: () => void) {
      const current = ++token;
      const once = (fn: () => void) => () => {
        if (token === current) {
          token++;
          fn();
        }
      };
      return {
        active: () => token === current,
        onDone: once(done),
        onError: once(failed),
        onStopped: once(failed),
      };
    },
  };
}
