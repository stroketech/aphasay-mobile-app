type Clip = {
  play(): void;
  pause(): void;
  remove(): void;
  release(): void;
  setPlaybackRate(rate: number): void;
  addListener(
    event: 'playbackStatusUpdate',
    listener: (state: {
      didJustFinish: boolean;
      playing: boolean;
      playbackState: string;
      mute: boolean;
      isLoaded: boolean;
      duration: number;
    }) => void,
  ): { remove(): void };
};
type Result = 'playing' | 'finished' | 'interrupted' | 'failed' | 'idle';

// Separate player per utterance. Disposal invalidates late native events.
export function clipPlayer(
  create: (id: number) => Clip,
  report: (state: Result) => void,
  timeout = 10000,
) {
  let close: ((state?: Result) => void) | undefined;
  return {
    stop() {
      close?.('idle');
    },
    play(asset: number, slow: boolean) {
      close?.();
      let pauseTimer: ReturnType<typeof setTimeout> | undefined;
      let clip: Clip | undefined,
        sub: { remove(): void } | undefined,
        started = false;
      function finish(state?: Result) {
        if (close !== finish) return;
        close = undefined;
        clearTimeout(timer);
        clearTimeout(pauseTimer);
        try {
          sub?.remove();
        } catch {}
        try {
          clip?.pause();
        } catch {}
        try {
          clip?.remove();
        } catch {}
        try {
          clip?.release();
        } catch {}
        if (state) report(state);
      }
      close = finish;
      const timer = setTimeout(() => finish('failed'), timeout);
      report('playing');
      try {
        clip = create(asset);
        sub = clip.addListener('playbackStatusUpdate', (s) => {
          if (close !== finish) return;
          if (s.mute || ['error', 'failed'].includes(s.playbackState)) finish('failed');
          else if (s.didJustFinish) finish(s.isLoaded && s.duration > 0 ? 'finished' : 'failed');
          else if (s.playing) {
            started = true;
            clearTimeout(pauseTimer);
            pauseTimer = undefined;
          }
          // A final paused status can precede the native completion notification.
          else if (started && !pauseTimer)
            pauseTimer = setTimeout(() => finish('interrupted'), 200);
        });
        if (close !== finish) {
          sub.remove();
          return;
        }
        if (slow) clip.setPlaybackRate(0.75);
        clip.play();
      } catch {
        finish('failed');
      }
    },
  };
}
