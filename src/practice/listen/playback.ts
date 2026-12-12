type Status = {
  didJustFinish: boolean;
  playing: boolean;
  duration: number;
  isLoaded: boolean;
  mute: boolean;
  playbackState: string;
  isBuffering?: boolean;
};
type Player = {
  addListener(event: 'playbackStatusUpdate', fn: (s: Status) => void): { remove(): void };
  play(): void;
  pause(): void;
  release(): void;
  remove(): void;
};

// A native interruption can invalidate a player before teardown. Attempt each
// remaining operation even if one handle is already gone.
function cleanup(operation: () => void) {
  try {
    operation();
  } catch {
    /* already detached */
  }
}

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
    cleanup(() => subscription?.remove());
    cleanup(() => player?.pause());
    cleanup(() => player?.remove());
    cleanup(() => player?.release());
    if (heard !== undefined) report(heard);
  }
  try {
    player = create();
    subscription = player.addListener('playbackStatusUpdate', (status) => {
      if (closed) return;
      if (status.mute || ['failed', 'error'].includes(status.playbackState)) finish(false);
      else if (status.didJustFinish)
        finish(
          started && status.isLoaded && Number.isFinite(status.duration) && status.duration > 0,
        );
      else if (status.playing) started = true;
      else if (started && !status.isBuffering) finish(false);
    });
    if (closed) cleanup(() => subscription?.remove());
    else player.play();
  } catch {
    finish(false);
  }
  return () => finish();
}
