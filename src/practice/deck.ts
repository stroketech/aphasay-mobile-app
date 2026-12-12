import drafts from './matching.json';
import { importMatching, type Pack } from './runtime';
const choices = (...labels: string[]) =>
  labels.map((label) => ({ id: label.toLowerCase(), label }));
export const deck: Pack = {
  version: 1,
  locale: 'en-US',
  source:
    'Practice Studio PR 57 matchingDrafts(v1) + AphaSay synthetic fixtures',
  review: 'pending',
  publishable: false,
  items: [
    ...drafts.map(importMatching),
    {
      id: 'listen-1',
      title: 'Listen & Match',
      prompt: 'Listen, then choose the word.',
      hint: 'It grows on a tree.',
      response: {
        kind: 'listen',
        options: [
          { id: 'coat', label: 'Coat' },
          { id: 'pear', label: 'Pear' },
          { id: 'chair', label: 'Chair' },
        ],
        target: 'pear',
      },
    },
    {
      id: 'name-1',
      title: 'Picture naming',
      prompt: 'What is this?',
      hint: 'You can drink from it.',
      response: { kind: 'name', asset: 'cup-v1', answer: 'Cup' },
    },
    {
      id: 'order-1',
      title: 'Build a sentence',
      prompt: 'Start with “I”.',
      hint: 'The next word is “like”.',
      response: {
        kind: 'sequence',
        tiles: [
          { id: 'tea', label: 'tea' },
          { id: 'i', label: 'I' },
          { id: 'like', label: 'like' },
        ],
        order: ['i', 'like', 'tea'],
      },
    },
    {
      id: 'spell-1',
      title: 'Spelling',
      prompt: 'Spell the word for a pet that barks.',
      hint: 'Start with D.',
      response: {
        kind: 'spell',
        tiles: [
          { id: 'o', label: 'O' },
          { id: 'd', label: 'D' },
          { id: 'g', label: 'G' },
        ],
        order: ['d', 'o', 'g'],
      },
    },
    {
      id: 'read-1',
      title: 'Reading',
      prompt: 'The shop opens at nine. When does it open?',
      hint: 'Look for a number.',
      response: {
        kind: 'read',
        options: [
          { id: 'nine', label: 'Nine' },
          { id: 'six', label: 'Six' },
        ],
        target: 'nine',
      },
    },
    {
      id: 'repeat-1',
      title: 'Repeat a phrase',
      prompt: 'Say the phrase if you like.',
      hint: 'Try one word at a time.',
      response: { kind: 'repeat', answer: 'Good morning' },
    },

    {
      id: 'picture-1',
      title: 'Choose a picture',
      prompt: 'Which one is a key?',
      hint: 'Look for a ring and teeth.',
      response: {
        kind: 'picture',
        options: choices('Book', 'Key', 'Cup'),
        target: 'key',
      },
    },
    {
      id: 'action-1',
      title: 'Name the action',
      prompt: 'What is happening?',
      hint: 'Think about moving water into a cup.',
      response: { kind: 'action', answer: 'Pouring' },
    },
    {
      id: 'features-1',
      title: 'Describe a key',
      prompt: 'Think about a key.',
      hint: 'Think about opening a front door.',
      response: {
        kind: 'features',
        steps: [
          {
            prompt: 'What is it often made of?',
            options: choices('Metal', 'Paper'),
            target: 'metal',
          },
          {
            prompt: 'What does it fit into?',
            options: choices('Cup', 'Lock'),
            target: 'lock',
          },
          {
            prompt: 'Where could you keep it?',
            options: choices('Pocket', 'Cloud'),
            target: 'pocket',
          },
        ],
      },
    },
    {
      id: 'conversation-1',
      title: 'At a café',
      prompt:
        'The server asks what you would like to drink. Try asking for water.',
      hint: 'Start with “Could I…”',
      response: { kind: 'conversation', answer: 'Could I have water, please?' },
    },
    {
      id: 'directions-1',
      title: 'Follow directions',
      prompt: 'Listen, then tap two words in order.',
      hint: 'Start with the key.',
      response: {
        kind: 'directions',
        instruction: 'Choose the key, then the book.',
        tiles: choices('Book', 'Shoe', 'Key'),
        order: ['key', 'book'],
      },
    },
    {
      id: 'functional-1',
      title: 'Plan a trip',
      prompt:
        'The bus leaves at 10. Which arrival time gets you to the stop before it leaves?',
      hint: 'Choose the earlier time.',
      response: {
        kind: 'functional',
        options: choices('10:15', '9:45'),
        target: '9:45',
      },
    },
    {
      id: 'yesno-1',
      title: 'Yes or no',
      prompt: 'Does a week have seven days?',
      hint: 'Count Monday through Sunday.',
      response: { kind: 'yesno', options: choices('Yes', 'No'), target: 'yes' },
    },
    {
      id: 'association-1',
      title: 'Related words',
      prompt: 'Which goes with a toothbrush?',
      hint: 'Think about cleaning teeth.',
      response: {
        kind: 'association',
        options: choices('Gloves', 'Toothpaste', 'Pillow'),
        target: 'toothpaste',
      },
    },
    {
      id: 'completion-1',
      title: 'Finish the sentence',
      prompt: 'I put my socks on my …',
      hint: 'Think about shoes.',
      response: {
        kind: 'completion',
        options: choices('Feet', 'Ears', 'Elbows'),
        target: 'feet',
      },
    },
    {
      id: 'describe-1',
      title: 'Describe the scene',
      prompt: 'Say something about this picture.',
      hint: 'What is going into the cup?',
      response: { kind: 'describe', answer: 'Water is pouring into a cup.' },
    },
    {
      id: 'category-1',
      title: 'Find more words',
      prompt: 'Name two ways to travel.',
      hint: 'Think about roads or railways.',
      response: { kind: 'category', answer: 'A train and a bus.' },
    },
    {
      id: 'repair-1',
      title: 'Ask for repetition',
      prompt: 'You missed what a friend said. Ask to hear it again.',
      hint: 'Start with “Could you…”',
      response: { kind: 'repair', answer: 'Could you say that again?' },
    },
    {
      id: 'aloud-1',
      title: 'Read aloud',
      prompt: 'Read this line if you like.',
      hint: 'Read a word at a time.',
      response: { kind: 'aloud', answer: 'The door is open.' },
    },
    {
      id: 'script-1',
      title: 'Practice a greeting',
      prompt: 'Greet the receptionist and say why you are here.',
      hint: 'Start with “Hello”.',
      response: {
        kind: 'script',
        answer: 'Hello. I am here for my appointment.',
      },
    },
  ],
};
