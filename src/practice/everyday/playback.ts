type Status = { currentTime: number; didJustFinish: boolean; playbackState: string };
type Player = {
  play(): void;
  pause(): void;
  remove(): void;
  setPlaybackRate(rate: number): void;
  addListener(name: 'playbackStatusUpdate', fn: (status: Status) => void): { remove(): void };
};

export type Track = 'prompt' | 'example';
export type AudioState = Track | 'idle' | 'failed';

// One owner per visible task. A stalled native player must never block reading.
export function playback(create: (asset: number) => Player, report: (s: AudioState) => void) {
  let current: { player: Player; subscription?: { remove(): void } } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function stop(state: AudioState = 'idle') {
    const old = current;
    current = undefined;
    clearTimeout(timer);
    if (old) {
      // Native handles can already be invalid after an interruption.
      try {
        old.subscription?.remove();
      } catch {}
      try {
        old.player.pause();
      } catch {}
      try {
        old.player.remove();
      } catch {}
    }
    report(state);
  }

  function play(asset: number | undefined, track: Track, slow: boolean) {
    stop();
    if (asset == null) return stop('failed');
    try {
      const player = create(asset);
      const owned: NonNullable<typeof current> = { player };
      current = owned;
      let position = -1;
      const watch = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (current === owned) stop('failed');
        }, 6000);
      };
      watch();
      owned.subscription = player.addListener('playbackStatusUpdate', (status) => {
        if (current !== owned) return;
        if (status.playbackState === 'failed' || status.playbackState === 'error')
          return stop('failed');
        if (status.didJustFinish) return stop();
        if (status.currentTime > position) {
          position = status.currentTime;
          watch();
        }
      });
      if (current !== owned) return;
      report(track);
      if (slow) player.setPlaybackRate(0.8);
      player.play();
    } catch {
      stop('failed');
    }
  }
  return { play, stop };
}
