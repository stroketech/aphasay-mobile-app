import type { Word } from './round';

// Static Metro assets only. Development samples pending SLP review.
export const clips: Record<Word, [number, number]> = {
  cup: [require('./en-US/cup.wav'), require('./en-US/cup-slow.wav')],
  bowl: [require('./en-US/bowl.wav'), require('./en-US/bowl-slow.wav')],
  plate: [require('./en-US/plate.wav'), require('./en-US/plate-slow.wav')],
  spoon: [require('./en-US/spoon.wav'), require('./en-US/spoon-slow.wav')],
  book: [require('./en-US/book.wav'), require('./en-US/book-slow.wav')],
  pen: [require('./en-US/pen.wav'), require('./en-US/pen-slow.wav')],
  paper: [require('./en-US/paper.wav'), require('./en-US/paper-slow.wav')],
  pencil: [require('./en-US/pencil.wav'), require('./en-US/pencil-slow.wav')],
  shoe: [require('./en-US/shoe.wav'), require('./en-US/shoe-slow.wav')],
  sock: [require('./en-US/sock.wav'), require('./en-US/sock-slow.wav')],
  shirt: [require('./en-US/shirt.wav'), require('./en-US/shirt-slow.wav')],
  coat: [require('./en-US/coat.wav'), require('./en-US/coat-slow.wav')],
  key: [require('./en-US/key.wav'), require('./en-US/key-slow.wav')],
  door: [require('./en-US/door.wav'), require('./en-US/door-slow.wav')],
  chair: [require('./en-US/chair.wav'), require('./en-US/chair-slow.wav')],
  lamp: [require('./en-US/lamp.wav'), require('./en-US/lamp-slow.wav')],
  bread: [require('./en-US/bread.wav'), require('./en-US/bread-slow.wav')],
  rice: [require('./en-US/rice.wav'), require('./en-US/rice-slow.wav')],
  apple: [require('./en-US/apple.wav'), require('./en-US/apple-slow.wav')],
  cheese: [require('./en-US/cheese.wav'), require('./en-US/cheese-slow.wav')],
  dog: [require('./en-US/dog.wav'), require('./en-US/dog-slow.wav')],
  cat: [require('./en-US/cat.wav'), require('./en-US/cat-slow.wav')],
  bird: [require('./en-US/bird.wav'), require('./en-US/bird-slow.wav')],
  horse: [require('./en-US/horse.wav'), require('./en-US/horse-slow.wav')],
};
