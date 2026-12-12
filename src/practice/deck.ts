import drafts from './matching.json';
import { importMatching, type Pack } from './runtime';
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
  ],
};
