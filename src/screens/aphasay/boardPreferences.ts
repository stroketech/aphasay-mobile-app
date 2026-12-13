// Only presentation choices can persist. No consent, searches, words or activity.
export const defaults = {
  large: false,
  simple: false,
  contrast: false,
  slow: false,
  symbols: true,
  offlineOnly: false,
};
export type Preferences = typeof defaults;

export function preferenceKey(boardKey: string) {
  return 'boardOptions.v1.' + boardKey;
}

export function parseOptions(raw: string | null): Preferences {
  if (raw === null) return defaults;
  const input = JSON.parse(raw);
  const options = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof Preferences)[]) {
    if (typeof input?.[key] !== 'boolean') throw Error('Invalid board options');
    options[key] = input[key];
  }
  return options;
}
