import {
  advance,
  begin,
  type Pack,
  type Session,
  type Action,
} from './runtime';

// A one-item launch has its own in-memory state. It cannot resume or clear
// the parent deck and never creates skipped rows for preceding activities.
export function singlePack(pack: Pack, id: string): Pack {
  const items = pack.items.filter((t) => t.id === id);
  if (items.length !== 1) throw Error('Unknown or duplicate activity');
  return { ...pack, items };
}
export function startVisit(session: Session = begin()) {
  return { session, clues: 0, replays: 0 };
}
export type Visit = ReturnType<typeof startVisit>;
export function stepVisit(
  pack: Pack,
  visit: Visit,
  itemId: string,
  event: Action,
): Visit {
  const item = pack.items[visit.session.attempts.length];
  if (!item || item.id !== itemId) return visit;
  const session = advance(pack, visit.session, event);
  if (
    session.round === visit.session.round &&
    session.attempts === visit.session.attempts
  )
    return visit;
  const before = visit.session.round,
    after = session.round;
  if (session.attempts.length !== visit.session.attempts.length)
    return { ...visit, session };
  const clue =
    (!before.hintShown && after.hintShown) ||
    (!before.reveal && after.reveal) ||
    (!before.answerPlayed && after.answerPlayed);
  const repeat = event.type === 'stimulusDone' && before.heard && after.heard;
  return {
    ...visit,
    session,
    clues: visit.clues + Number(clue),
    replays: visit.replays + Number(repeat),
  };
}
export function singleOutcome(visit: Visit) {
  const [attempt] = visit.session.attempts;
  if (visit.session.attempts.length !== 1) return undefined;
  const result =
    attempt.result === 'skipped' ? ('skip' as const) : attempt.result;
  return { result, clues: visit.clues, replays: visit.replays };
}

// Each response type belongs to one short list, including future additions.
export const topics = {
  'Listen and respond': ['listen', 'directions', 'repeat', 'yesno'],
  'Pictures and descriptions': [
    'picture',
    'name',
    'action',
    'features',
    'describe',
  ],
  'Words and categories': ['groups', 'pairs', 'association', 'category'],
  'Reading and writing': ['spell', 'sequence', 'read', 'completion', 'aloud'],
  'Everyday conversations': ['conversation', 'functional', 'repair', 'script'],
} as const satisfies Record<
  string,
  readonly Pack['items'][number]['response']['kind'][]
>;
export type Topic = keyof typeof topics;
export function forTopic(pack: Pack, topic: Topic) {
  const kinds: readonly string[] = topics[topic];
  return pack.items.filter((i) => kinds.includes(i.response.kind));
}
