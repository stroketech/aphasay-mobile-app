type Status = {
  didJustFinish: boolean;
  playing: boolean;
  duration: number;
  isLoaded: boolean;
  mute: boolean;
  playbackState: string;
};
type Player = {
  addListener(event: 'playbackStatusUpdate', fn: (s: Status) => void): { remove(): void };
  play(): void;
  pause(): void;
  release(): void;
  remove(): void;
};

export function playOnce(create: () => Player, report: (heard: boolean) => void) {
  let player: Player | undefined;
  let subscription: { remove(): void } | undefined;
  let started = false;
  let closed = false;
  // Bound a hung audio device only. A learner can take unlimited time.
  const watchdog = setTimeout(() => finish(false), 8000);
  function finish(heard?: boolean) {
    if (closed) return;
    closed = true;
    clearTimeout(watchdog);
    subscription?.remove();
    player?.pause();
    player?.remove();
    player?.release();
    if (heard !== undefined) report(heard);
  }
  try {
    player = create();
    subscription = player.addListener('playbackStatusUpdate', (status) => {
      if (status.mute || ['failed', 'error'].includes(status.playbackState)) finish(false);
      else if (status.didJustFinish) finish(status.isLoaded && status.duration > 0);
      else if (status.playing) started = true;
      else if (started) finish(false);
    });
    if (!closed) player.play();
  } catch {
    finish(false);
  }
  return () => finish();
}
