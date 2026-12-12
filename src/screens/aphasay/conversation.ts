import type { SpeechOptions } from 'expo-speech';

export type Card = readonly [icon: string, message: string];

type Group = {
  name: string;
  icon: string;
  description: string;
  sections: readonly { title: string; cards: readonly Card[] }[];
};

export const groups: readonly Group[] = [
  {
    name: 'Healthcare team', icon: '🩺',
    description: 'Appointments, questions and next steps',
    sections: [
      { title: 'During the visit', cards: [
        ['💬', 'Please ask me one question at a time.'],
        ['👂', 'Please explain that again in simple words.'],
        ['👍', 'Please ask me yes-or-no questions.'],
        ['📍', 'Can I point to where it hurts?'],
      ] },
      { title: 'Before I leave', cards: [
        ['📝', 'Please write down the next steps.'],
        ['📅', 'When should I come back?'],
        ['☎️', 'Who can I call if I have questions?'],
        ['💊', 'Can we review my medication list together?'],
      ] },
      { title: 'Privacy and support', cards: [
        ['🔒', 'I would like to speak in private.'],
        ['👥', 'Can my support person stay with me?'],
        ['✋', 'Please ask me before you touch me.'],
        ['💬', 'Can you check that I understood?'],
      ] },
    ],
  },
  {
    name: 'Family', icon: '🏠',
    description: 'Time together, support and everyday plans',
    sections: [
      { title: 'Give me time', cards: [
        ['⏳', 'Please give me time to finish.'],
        ['💬', 'Please let me answer for myself.'],
        ['2️⃣', 'Can you give me two choices?'],
        ['✋', 'I need a quiet break.'],
      ] },
      { title: 'Spend time together', cards: [
        ['❤️', 'I’m glad you’re here.'],
        ['👥', 'Please stay with me for a while.'],
        ['☎️', 'Can we call someone together?'],
        ['📷', 'Let’s look at photos together.'],
      ] },
      { title: 'Make plans', cards: [
        ['📅', 'What are we doing today?'],
        ['📝', 'Please write the plan down for me.'],
        ['💬', 'Please ask me before making plans for me.'],
        ['⏳', 'Can we talk about this later?'],
      ] },
    ],
  },
  {
    name: 'Someone new', icon: '👋',
    description: 'Meeting people, getting around and shopping',
    sections: [
      { title: 'Start a conversation', cards: [
        ['💬', 'I use these cards to communicate.'],
        ['⏳', 'Please wait while I find my words.'],
        ['👂', 'Could you speak a little more slowly?'],
        ['✍️', 'Please write that down for me.'],
      ] },
      { title: 'Get around', cards: [
        ['🗺️', 'Can you show me on a map?'],
        ['🚻', 'Where is the restroom?'],
        ['🚌', 'Is this the right bus?'],
        ['🚪', 'Where is the entrance?'],
      ] },
      { title: 'At a shop or café', cards: [
        ['🛍️', 'How much does this cost?'],
        ['👉', 'I’d like this one, please.'],
        ['💳', 'Can I pay by card?'],
        ['🧾', 'Can I have a receipt, please?'],
      ] },
    ],
  },
];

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
  let dispatched = false;
  let generation = 0;
  let stopping: Promise<void> | undefined;

  function stop() {
    if (!active) return;
    active = false;
    generation++;
    // Expo stop affects the whole queue. Never call it for an idle card.
    if (dispatched) {
      dispatched = false;
      stopping = Promise.resolve().then(() => voice.stop()).catch(() => {});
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
      dispatched = false;
      update(status);
    }
    try {
      dispatched = true;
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
