import { suggestPractice } from '../../prototypes/aphasia-practice/progression.mjs';

export const modes = { read: 'Reading', listen: 'Listening', select: 'Choosing words' };
type Mode = keyof typeof modes;
export type Scope = { curriculum: string; locale: string; version: string };
export type Item = Scope & {
  id: string;
  goalId: string;
  label: string;
  modality: Mode;
  concept: string;
  requires: string[];
  bundled: boolean;
  review: 'pending' | 'approved';
};
export type Pack = Scope & { items: Item[] };
export type Outcome = {
  result: 'independent' | 'supported' | 'not-yet' | 'skip' | 'unscored';
  clues: number;
  replays: number;
};
export type Row = Scope & Outcome & {
  sessionId: string;
  itemId: string;
  modality: Mode;
  at: number;
};

export function available(pack: Pack) {
  return pack.items.filter(i => i.review === 'approved' && i.bundled &&
    i.curriculum === pack.curriculum && i.locale === pack.locale && i.version === pack.version);
}

// One completed activity per launch. Never spread runtime answers into storage.
export function record(item: Item, sessionId: string, at: number, outcome: Outcome): Row {
  const { curriculum, locale, version, modality, id: itemId } = item;
  const { clues, replays, result } = outcome;
  return { curriculum, locale, version, modality, itemId, sessionId, at, clues, replays,
    result: result === 'independent' && (clues || replays) ? 'supported' : result };
}

const count = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0;
export function history(pack: Pack, data: unknown, now: number): Row[] {
  if (!Array.isArray(data)) throw new Error('Unreadable practice history');
  const items = available(pack);
  const rows: Row[] = [];
  const seen = new Set<string>();
  for (const r of data) {
    const item = items.find(i => i.id === r?.itemId && i.modality === r?.modality);
    if (!item || r.curriculum !== pack.curriculum || r.locale !== pack.locale ||
      r.version !== pack.version || !count(r.at) || r.at > now ||
      typeof r.sessionId !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(r.sessionId) ||
      seen.has(r.sessionId) || !count(r.clues) || !count(r.replays) ||
      !['independent','supported','not-yet','skip','unscored'].includes(r.result)) continue;
    seen.add(r.sessionId);
    rows.push(record(item, r.sessionId, r.at, r));
  }
  return rows.sort((a,b) => b.at - a.at).slice(0, 100);
}

export function home(pack: Pack, data: Row[], now: number) {
  const items = available(pack);
  const goals = items.filter((i,index) => items.findIndex(j => j.goalId === i.goalId) === index);
  const rows = history(pack, data, now);
  const week = new Date(now);
  week.setHours(0,0,0,0);
  week.setDate(week.getDate() - 6);
  const recent = rows.filter(r => r.at >= week.getTime());
  const total = (result: Outcome['result']) => recent.filter(r => r.result === result).length;
  const last = rows.find(r => r.result !== 'skip' && r.result !== 'unscored');
  // Delegate eligibility and ranking to #3. The next launch has no attempts yet.
  const suggestion = last && suggestPractice(items, rows, {
    locale: pack.locale, version: pack.version, modality: last.modality, now, sessionId: '',
  });
  const pick = suggestion && items.find(i => i.id === suggestion.itemId && i.modality === last?.modality);
  return {
    goals, rows, recent, total,
    suggestion: pick && suggestion ? {
      item: pick,
      why: suggestion.reason === 'optional-review'
        ? 'You used support or had a question left to try. Here’s another chance to practice.'
        : 'Another activity for ' + modes[pick.modality].toLowerCase() + ', like your last session.',
    } : null,
  };
}
