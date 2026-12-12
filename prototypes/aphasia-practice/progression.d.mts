type Scope = { locale: string; version: string; modality: string };
export function suggestPractice(
  items: (Scope & { id: string; concept: string; requires: string[] })[],
  rows: (Scope & { sessionId: string; itemId: string; at: number; result: string })[],
  scope: Scope & { now: number; sessionId: string },
): { itemId: string; reason: 'optional-review' | 'unseen-example' } | null;
