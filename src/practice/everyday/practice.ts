export type Step = {
  index: number;
  cue: 0 | 1 | 2;
  answer?: 'retry' | 'matched';
  retried?: boolean;
};

export const start: Step = { index: 0, cue: 0 };
export type Action = 'hint' | 'match' | 'retry' | 'skip' | 'next';

export function advance(step: Step, action: Action): Step {
  if (step.answer === 'matched') {
    return action === 'next' ? { ...start, index: step.index + 1 } : step;
  }
  switch (action) {
    case 'hint':
      return { ...step, cue: step.cue === 0 ? 1 : 2 };
    case 'retry':
      return { ...step, retried: true, answer: 'retry' };
    case 'match':
      return { ...step, answer: 'matched' };
    case 'skip':
      return { ...start, index: step.index + 1 };
    default:
      return step;
  }
}
