// Non-clinical, local-only suggestion prototype. Never use as an access gate.
const evidence = new Set(['independent','supported','not-yet']);
const byId = (a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const compatible = (item, scope) =>
  item.locale === scope.locale &&
  item.version === scope.version &&
  item.modality === scope.modality;

/**
 * Pure harness: one recommendation. Inputs are normalized per-profile local records.
 * Neutral events neither count toward mastery nor erase the prior scored observation.
 */
export function suggestPractice(catalog, history, scope) {
  const items = catalog.filter(item => compatible(item, scope)).sort(byId);
  const itemById = new Map(items.map(item => [item.id,item]));
  const rows = history
    .filter(row => compatible(row, scope) && evidence.has(row.result) &&
      itemById.has(row.itemId) && typeof row.sessionId === 'string' &&
      row.sessionId.length && Number.isFinite(row.at) && row.at <= scope.now)
    .toSorted((a,b) => b.at-a.at);
  const latest = new Map();
  for (const row of rows) if (!latest.has(row.itemId)) latest.set(row.itemId,row);
  const ready = new Set();
  for (const item of items) {
    const independent = items.filter(other => other.concept === item.concept)
      .map(other => latest.get(other.id)).filter(row => row?.result === 'independent');
    if (new Set(independent.map(row => row.sessionId)).size >= 2) ready.add(item.concept);
  }
  const available = items.filter(item => item.requires.every(concept => ready.has(concept)));
  const seen = new Set(history.filter(row => compatible(row,scope) && evidence.has(row.result))
    .map(row => row.itemId));
  const reviewAfter = scope.now - 14 * 86400000;
  const seenToday = new Set(history.filter(row => compatible(row,scope) && row.sessionId === scope.sessionId).map(row => row.itemId));
  const eligibleNow = available.filter(item => !seenToday.has(item.id));
  for (const review of latest.values()) {
    if (review.result === 'independent' || review.at < reviewAfter || review.sessionId === scope.sessionId) continue;
    const original = itemById.get(review.itemId);
    if (ready.has(original.concept) || !available.includes(original)) continue;
    const alternate = eligibleNow.find(item => item.concept === original.concept && item.id !== original.id && !seen.has(item.id));
    if (alternate) return {itemId:alternate.id,reason:'optional-review'};
    if (eligibleNow.includes(original)) return {itemId:original.id,reason:'optional-review'};
  }
  const advance = eligibleNow.find(item => !seen.has(item.id) && !ready.has(item.concept));
  return advance ? {itemId:advance.id,reason:'unseen-example'} : null;
}
