import type { Word } from './round';

// Static Metro assets only. Development samples pending SLP review.
export const clips: Record<Word, [number, number]> = {
  cup: [require('./en-US/cup.wav'), require('./en-US/cup-slow.wav')],
  book: [require('./en-US/book.wav'), require('./en-US/book-slow.wav')],
  shoe: [require('./en-US/shoe.wav'), require('./en-US/shoe-slow.wav')],
  key: [require('./en-US/key.wav'), require('./en-US/key-slow.wav')],
};
