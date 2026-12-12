import type { Session } from '../runtime';
import type { readingDraft } from './reading';

type Deck = ReturnType<typeof readingDraft>;
type Runtime = Pick<typeof import('../runtime'), 'begin' | 'advance' | 'complete'>;
export type Action = { type: 'hint' | 'next' | 'skip' | 'listen' } | { type: 'tap'; id: string };

export function practice(runtime: Runtime) {
  function start() {
    return { session: runtime.begin(), retried: false, listened: false };
  }
  function advance(deck: Deck, state: ReturnType<typeof start>, itemId: string, action: Action) {
    const { session } = state;
    const item = deck.items[session.attempts.length];
    if (!item || item.id !== itemId) return state;
    const matched = runtime.complete(item.response, session.round);
    if (action.type === 'next' || action.type === 'skip') {
      if (matched !== (action.type === 'next')) return state;
      const finished = runtime.advance(
        deck,
        session,
        action.type === 'skip'
          ? { type: 'finish', itemId, rating: 'skip' }
          : { type: 'finish', itemId },
      );
      return { ...start(), session: finished };
    }
    if (matched) return state;
    if (action.type === 'listen') {
      // Text is always visible. Requesting audio is support even on a failed load.
      return {
        ...state,
        listened: true,
        session: {
          ...session,
          round: { ...session.round, supported: true },
        },
      };
    }
    if (action.type === 'hint') {
      if (session.round.reveal) return state;
      return {
        ...state,
        session: runtime.advance(deck, session, {
          type: session.round.hintShown ? 'reveal' : 'hint',
        }),
      };
    }
    if (action.type !== 'tap' || !item.response.options.some((o) => o.id === action.id))
      return state;
    const next = runtime.advance(deck, session, action);
    return {
      ...state,
      session: next,
      retried: state.retried || !runtime.complete(item.response, next.round),
    };
  }
  return { start, advance };
}

export function skipped<T extends { exercise_id: string }>(items: T[], session: Session) {
  const ids = new Set(session.attempts.filter((a) => a.result === 'skipped').map((a) => a.itemId));
  return items.filter((item) => ids.has(item.exercise_id));
}
