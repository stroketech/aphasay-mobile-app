// Only authored practice items. Never pass a conversation, recording or URL.
export type Word = { id: string; locale: string; text: string; revision: string };
export type Clip = Word & { asset: number; review: 'approved' | 'pending' };
export type Voice = {
  locale: string;
  approved: boolean;
  offline: boolean;
  start: (text: string, finish: (ok: boolean) => void) => () => void;
};
export type Playback = 'idle' | 'loading' | 'playing' | 'unavailable' | 'interrupted';
export interface Player {
  play(): void;
  release(): void;
  rewind(): Promise<void>;
  listen(cb: (event: 'playing' | 'ended' | 'interrupted' | 'error') => void): () => void;
}

export function resolveAudio(word: Word, clips: readonly Clip[], voices: readonly Voice[], preview = false) {
  const locale = word.locale.toLowerCase();
  if (!word.text.trim() || !word.id || !word.revision || !/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(locale)) return;
  const matches = (c: Clip) => c.id === word.id && c.revision === word.revision &&
    c.locale.toLowerCase() === locale && c.text === word.text && Number.isInteger(c.asset) &&
    c.asset > 0;
  const clip = clips.find(c => matches(c) && c.review === 'approved');
  if (clip) return clip;
  const voice = voices.find(v => v.approved && v.offline && v.locale.toLowerCase() === locale);
  if (voice) return voice;
  if (preview) return clips.find(c => matches(c) && c.review === 'pending');
}

export function createPlayback(
  prepare: () => Promise<void>,
  open: (asset: number) => Player,
  report: (id: string, state: Playback) => void,
  catalog: { clips: readonly Clip[]; voices?: readonly Voice[]; preview?: boolean },
  timeoutMs = 10000,
) {
  let generation = 0;
  let cached: { asset: number; player: Player } | undefined;
  let cancel: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let active = '';

  function reset(keepCache = false) {
    generation++;
    clearTimeout(timer);
    active = '';
    const cleanup = cancel;
    cancel = undefined;
    try { cleanup?.(); } catch { /* native subscription already removed */ }
    if (!keepCache && cached) {
      const previous = cached;
      cached = undefined;
      try { previous.player.release(); } catch { /* player already released */ }
    }
  }

  async function play(word: Word) {
    const source = resolveAudio(word, catalog.clips, catalog.voices ?? [], catalog.preview);
    // Only a completed player can be reused. Never seek on an in-flight player.
    reset(!active && !!source && 'asset' in source && cached?.asset === source.asset);
    const token = generation;
    active = word.id;
    function finish(state: Playback) {
      if (token !== generation) return;
      reset(state === 'idle');
      report(word.id, state);
    }
    if (!source) return finish('unavailable');
    report(word.id, 'loading');
    // Bounds native failures only. No effect on selection or practice duration.
    timer = setTimeout(() => finish('unavailable'), timeoutMs);
    try {
      await prepare();
      if (token !== generation) return;
      if ('start' in source) {
        const stop = source.start(word.text, ok => finish(ok ? 'idle' : 'unavailable'));
        if (token !== generation) return stop();
        cancel = stop;
        report(word.id, 'playing');
        return;
      }
      if (cached) await cached.player.rewind();
      if (token !== generation) return;
      cached ??= { asset: source.asset, player: open(source.asset) };
      const player = cached.player;
      const unsubscribe = player.listen(event => {
        if (token !== generation) return;
        if (event === 'playing') report(word.id, 'playing');
        else finish(event === 'ended' ? 'idle' : event === 'error' ? 'unavailable' : 'interrupted');
      });
      // An adapter may report a terminal status synchronously while attaching.
      // Never start a released player or retain its listener in the next visit.
      if (token !== generation) return unsubscribe();
      cancel = unsubscribe;
      player.play();
    } catch {
      finish('unavailable');
    }
  }

  function stop() {
    const id = active;
    reset();
    if (id) report(id, 'interrupted');
  }
  return { play, stop, dispose: () => reset() };
}

// AP-011 pair/group tile IDs (e.g. "l0") are only unique within an activity.
// Keep the answer ID separate from this playback-only identity.
export function tileWord(activityId: string, tile: { id: string; label: string },
  locale: string, revision: string): Word {
  const id = activityId.trim() && tile.id.trim()
    ? encodeURIComponent(activityId) + '/' + encodeURIComponent(tile.id)
    : '';
  return { id, text: tile.label, locale, revision };
}
