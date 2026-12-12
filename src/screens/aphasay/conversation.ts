import type { SpeechOptions } from 'expo-speech';

export const groups = [
  {
    name: 'Healthcare team', icon: '🩺',
    phrases: [
      ['📝', 'Please write down the next steps.'],
      ['💬', 'Please ask me one question at a time.'],
      ['👂', 'Please explain that again in simple words.'],
      ['🔒', 'I would like to speak in private.'],
    ],
  },
  {
    name: 'Family', icon: '🏠',
    phrases: [
      ['⏳', 'Please give me time to finish.'],
      ['❤️', 'I’m glad you’re here.'],
      ['👥', 'Please stay with me for a while.'],
      ['✋', 'I need a quiet break.'],
    ],
  },
  {
    name: 'Someone new', icon: '👋',
    phrases: [
      ['💬', 'I use these cards to communicate.'],
      ['⏳', 'Please wait while I find my words.'],
      ['🗺️', 'Can you show me on a map?'],
      ['✍️', 'Please write that down for me.'],
    ],
  },
] as const;

export const limit = 160;
export function cleanPhrase(value: string) {
  return value.length <= limit ? value.trim() : '';
}

type Voice = {
  speak: (text: string, options: SpeechOptions) => void;
  stop: () => Promise<void>;
};
export type Status = 'ready' | 'speaking' | 'error';

export function createPlayer(voice: Voice, update: (status: Status) => void) {
  let active = false;
  let generation = 0;
  let stopping: Promise<void> | undefined;

  function stop() {
    if (!active) return;
    active = false;
    generation++;
    // Expo stop affects the whole queue. Never call it for an idle card.
    try {
      stopping = voice.stop().catch(() => {});
    } catch {
      stopping = undefined;
    }
    update('ready');
  }

  async function play(value: string) {
    const phrase = cleanPhrase(value);
    if (!phrase || active) return;
    const id = ++generation;
    active = true;
    update('speaking');
    if (stopping) await stopping;
    if (id !== generation) return;
    function finish(status: Status) {
      if (generation !== id || !active) return;
      active = false;
      update(status);
    }
    try {
      voice.speak(phrase, {
        language: 'en-US',
        rate: 0.9,
        onDone: () => finish('ready'),
        onStopped: () => finish('ready'),
        onError: () => finish('error'),
      });
    } catch {
      finish('error');
    }
  }
  return { play, stop };
}
