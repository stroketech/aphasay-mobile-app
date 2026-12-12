import {
  advance,
  begin,
  type Pack,
  type Session,
  type Attempt,
  type Result,
} from './runtime';

// The deck digest binds indices to exact authored content and order. Never serialize
// the profile, prompt, free text, audio, UI message, or arbitrary state fields.
const results: Result[] = [
  'independent',
  'supported',
  'not-yet',
  'unscored',
  'skipped',
];
function tileIds(pack: Pack, index: number) {
  const r = pack.items[index]?.response;
  if (!r) return [];
  if ('left' in r) return r.left.map((t) => t.id);
  if ('tiles' in r) return r.tiles.map((t) => t.id);
  if ('options' in r) return r.options.map((t) => t.id);
  if ('steps' in r) return r.steps.flatMap((s) => s.options.map((t) => t.id));
  return [];
}
export function encode(pack: Pack, session: Session, digest: string) {
  const ids = tileIds(pack, session.attempts.length);
  const r = session.round;
  return JSON.stringify([
    1,
    digest,
    session.attempts.map((a) => [
      results.indexOf(a.result),
      a.usedCue,
      a.answerPlayed,
      a.heard,
    ]),
    [
      r.hintShown,
      r.reveal,
      r.supported,
      r.answerPlayed,
      r.heard,
      r.done.map((id) => ids.indexOf(id)),
      r.selected ? ids.indexOf(r.selected) : null,
    ],
  ]);
}
export function restore(pack: Pack, digest: string, raw: string): Session {
  const invalid = (): never => {
    throw Error('Invalid or stale practice checkpoint');
  };
  if (raw.length > 1900) return invalid();
  const [v, hash, rows, round] = JSON.parse(raw);
  if (
    v !== 1 ||
    hash !== digest ||
    !Array.isArray(rows) ||
    rows.length >= pack.items.length ||
    !Array.isArray(round)
  )
    return invalid();
  const attempts: Attempt[] = rows.map(
    ([n, usedCue, answerPlayed, heard], index) => {
      const { id, response: r } = pack.items[index];
      const result = results[n];
      if (
        !Number.isInteger(n) ||
        !result ||
        ![usedCue, answerPlayed, heard].every((x) => typeof x === 'boolean') ||
        (answerPlayed &&
          (!usedCue ||
            !('answer' in r) ||
            r.kind === 'repeat' ||
            r.kind === 'aloud')) ||
        (heard && r.kind !== 'directions' && r.kind !== 'listen') ||
        (result === 'independent' && usedCue) ||
        (result === 'not-yet' && !('answer' in r)) ||
        ((r.kind === 'listen' || r.kind === 'directions') &&
          !heard &&
          (result === 'independent' || (result === 'supported' && !usedCue)))
      )
        return invalid();
      return {
        itemId: id,
        modality: r.kind,
        result,
        usedCue,
        answerPlayed,
        heard,
      };
    },
  );
  const [hint, reveal, supported, answer, heard, done, selected] = round;
  if (
    !Array.isArray(done) ||
    done.length > 8 ||
    !(selected === null || Number.isInteger(selected)) ||
    ![hint, reveal, supported, answer, heard].every(
      (x) => typeof x === 'boolean',
    )
  )
    return invalid();
  let state: Session = { ...begin(), attempts };
  const response = pack.items[attempts.length].response;
  if (hint) state = advance(pack, state, { type: 'hint' });
  if (reveal) state = advance(pack, state, { type: 'reveal' });
  if (answer) state = advance(pack, state, { type: 'answerDone' });
  if (heard) state = advance(pack, state, { type: 'stimulusDone' });
  // A retry is remembered without retaining the wrong answer.
  if (supported) state.round.supported = true;
  const ids = tileIds(pack, attempts.length);
  for (const position of done) {
    if (!Number.isInteger(position) || !ids[position]) return invalid();
    const id = ids[position];
    state = advance(pack, state, { type: 'tap', id });
    if (response.kind === 'pairs' || response.kind === 'groups') {
      const link = response.links.find((l) => l.from === id);
      if (!link) return invalid();
      state = advance(pack, state, { type: 'tap', id: link.to });
    }
  }
  if (selected !== null) {
    if (!ids[selected] || !('left' in response)) return invalid();
    state = advance(pack, state, { type: 'tap', id: ids[selected] });
  }
  if (encode(pack, state, digest) !== raw) return invalid();
  state.round.message = 'Practice resumed.';
  return state;
}

type Storage = {
  read: (key: string) => Promise<string | null>;
  write: (key: string, value: string) => Promise<void>;
  clear: (key: string) => Promise<void>;
};
export class SaveConflict extends Error {}
export function checkpointQueue(storage: Storage) {
  let tail = Promise.resolve();
  function enqueue<T>(run: () => Promise<T>) {
    const pending = tail.then(run);
    tail = pending.then(
      () => {},
      () => {},
    );
    return pending;
  }
  // Compare against the last acknowledged write inside the same queue as reads.
  // Two mounted visits must never silently replace each other's progress.
  function open(key: string) {
    return enqueue(async () => {
      let expected = await storage.read(key);
      return {
        raw: expected,
        save: (value: string | null) =>
          enqueue(async () => {
            const latest = await storage.read(key);
            if (latest !== expected)
              throw new SaveConflict('Practice changed in another visit');
            if (latest === value) return;
            if (value === null) await storage.clear(key);
            else await storage.write(key, value);
            expected = value;
          }),
      };
    });
  }
  return {
    open,
    read: (key: string) => enqueue(() => storage.read(key)),
    save: (key: string, value: string | null) =>
      enqueue(() =>
        value === null ? storage.clear(key) : storage.write(key, value),
      ),
  };
}
