import { Platform } from 'react-native';
import { AudioModule, RecordingPresets, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';

// History can contain external URLs. Never delete arbitrary paths from persisted state.
export function deleteTalkClip(uri: string) {
  if (uri.startsWith('blob:')) {
    URL.revokeObjectURL(uri);
    return;
  }
  const root = Paths.cache.uri.replace(/\/$/, '') + '/';
  if (
    !uri.startsWith(root) ||
    !/^(Audio|ExpoAudio)\/recording-[a-f0-9-]{36}\.m4a$/i.test(uri.slice(root.length))
  ) {
    throw new Error('Unknown recording path');
  }
  const file = new File(uri);
  if (file.exists) file.delete();
  if (file.exists) throw new Error('Recording still present');
}

// Own the native objects independently of Fast Check and voice enrollment.
export class TalkClip {
  private ownsMode = false;
  private recorder?: InstanceType<typeof AudioModule.AudioRecorder>;
  private player?: ReturnType<typeof createAudioPlayer>;
  private poll?: ReturnType<typeof setInterval>;
  private timeout?: ReturnType<typeof setTimeout>;
  uri = '';
  seconds = 0;

  async start(
    cancelled: () => boolean,
    update: (seconds: number) => void,
    interrupted: () => void,
  ) {
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    this.ownsMode = true;
    if (cancelled()) return;
    const preset = RecordingPresets.HIGH_QUALITY;
    const options =
      Platform.OS === 'ios' ? preset.ios : Platform.OS === 'android' ? preset.android : preset.web;
    const rec = (this.recorder = new AudioModule.AudioRecorder({
      ...preset,
      ...options,
      isMeteringEnabled: false,
    }));
    await rec.prepareToRecordAsync();
    if (cancelled()) return;
    rec.record();
    this.poll = setInterval(() => {
      try {
        const status = rec.getStatus();
        if (!status.isRecording) return interrupted();
        update(Math.floor(status.durationMillis / 1000));
      } catch {
        interrupted();
      }
    }, 500);
  }

  async finish() {
    clearInterval(this.poll);
    const rec = this.recorder;
    if (!rec) return this.restoreMode();
    try {
      this.uri = rec.uri || '';
      try {
        this.seconds = Math.round(rec.getStatus().durationMillis / 1000);
      } finally {
        await rec.stop();
      }
      this.uri = rec.uri || this.uri;
      if (!this.uri) throw new Error('Missing recording');
    } finally {
      this.recorder = undefined;
      try {
        rec.release();
      } finally {
        await this.restoreMode();
      }
    }
  }

  private async restoreMode() {
    if (this.ownsMode) {
      this.ownsMode = false;
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    }
  }

  play(done: (failed: boolean) => void) {
    const player = (this.player = createAudioPlayer(this.uri));
    player.addListener('playbackStatusUpdate', (status) => {
      if (this.player === player && status.didJustFinish) done(false);
    });
    this.timeout = setTimeout(() => done(true), (this.seconds + 10) * 1000);
    player.play();
  }

  stopPlayer() {
    clearTimeout(this.timeout);
    const player = this.player;
    this.player = undefined;
    player?.remove();
  }

  erase() {
    this.stopPlayer();
    if (this.uri) deleteTalkClip(this.uri);
    this.uri = '';
  }
}
