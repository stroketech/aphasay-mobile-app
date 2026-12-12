// Structural adapter for the draft reading contract in #15. The preview
// keeps clip IDs and model cues in the source catalog, keyed by exercise_id.
type ReadingSource = {
  exercise_id: string;
  goal: string;
  stimulus: string;
  prompt: string;
  semantic_cue: string;
  response: { type: string; choices: string[]; accepted_answers: string[] };
};

export function readingDraft(items: ReadingSource[], locale: string, version: string) {
  if (locale !== 'en-US' || !version || !items.length ||
      new Set(items.map(item => item.exercise_id)).size !== items.length) {
    throw Error('Invalid everyday reading pack');
  }
  return {
    version: 1 as const,
    locale: 'en-US' as const,
    source: 'aphasay-everyday@' + version,
    review: 'pending' as const,
    publishable: false as const,
    items: items.map(item => {
      const { choices, accepted_answers, type } = item.response;
      const options = choices.map((label, i) => ({ id: 'option-' + i, label }));
      const target = options.find(o => o.label === accepted_answers[0]);
      if (type !== 'single_choice' || !target || accepted_answers.length !== 1 ||
          choices.length !== 2 || new Set(choices.map(s => s.trim().toLowerCase())).size !== 2 ||
          choices.some(s => !s.trim())) throw Error('Ambiguous reading task');
      return {
        id: item.exercise_id,
        title: item.goal,
        prompt: item.stimulus + '\n' + item.prompt,
        hint: item.semantic_cue,
        response: { kind: 'read' as const, options, target: target.id },
      };
    }),
  };
}
