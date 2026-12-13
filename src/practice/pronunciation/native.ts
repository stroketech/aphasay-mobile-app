import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { Player } from './playback';

export function prepare() {
  return setAudioModeAsync({
    playsInSilentMode: false,
    allowsRecording: false,
    shouldPlayInBackground: false,
  });
}

export function openClip(asset: number): Player {
  const player = createAudioPlayer(asset, { updateInterval: 50 });
  return {
    play: () => player.play(),
    rewind: () => player.seekTo(0, 0, 0),
    release() {
      try {
        player.pause();
      } finally {
        player.remove();
      }
    },
    listen(callback) {
      let started = false;
      const sub = player.addListener('playbackStatusUpdate', (status) => {
        if (status.mute || ['failed', 'error'].includes(status.playbackState)) {
          callback('error');
        } else if (status.didJustFinish) {
          // Expo can still report the previous end state while seeking. A
          // cached replay must start before its completion can count as heard.
          if (started) {
            const valid =
              status.isLoaded &&
              Number.isFinite(status.duration) &&
              status.duration > 0;
            callback(valid ? 'ended' : 'error');
          }
        } else if (status.playing) {
          if (!started) callback('playing');
          started = true;
        } else if (started && !status.isBuffering) {
          callback('interrupted');
        }
      });
      return () => sub.remove();
    },
  };
}
