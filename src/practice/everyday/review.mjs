// Generate only from bundled editorial fields. No app storage, sessions or profiles.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync(new URL('./packs.json', import.meta.url)));
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const { locale, source_version, review } = catalog;
if (review.clinical_review_status !== 'pending' || review.rights_status !== 'pending') {
  throw Error('This worksheet is only for unapproved drafts.');
}
const lines = [
  '# Everyday language review',
  '',
  '**Pending clinical, community and audio rights review**',
  '',
  'English (US) · ' + source_version + ' · ' + catalog.packs.length + ' topics',
  '',
  'Use this sheet alongside the development preview. Record decisions privately by item ID, locale, version and fingerprint. Keep participant names, health details and recordings out of GitHub.',
  '',
  'For each item, check the following.',
  '',
  '- Can a reader distinguish the choices without guessing an unstated preference? Flag other reasonable answers.',
  '- Does the first clue help without giving away the response? Is the example natural for an adult?',
  '- Compare both linked clips with the text at normal speed and at 0.8× in the preview. Check missing words, pronunciation and pacing.',
  '- Check the icon with the text hidden, then the text without sound. Review clarity and effort with people with aphasia.',
  '- Record SLP, community and audio rights decisions separately. Re-review changed items. This sheet cannot approve release.',
  '',
  review.audio_provenance,
];
for (const pack of catalog.packs) {
  lines.push('', '## ' + pack.title, '', 'Context icon · `' + pack.visual_asset_id + '`');
  for (const item of pack.items) {
    const fingerprint = digest([locale, source_version, pack.title, pack.visual_asset_id, item]);
    const link = (name, id, hash) => {
      if (!/^[a-zA-Z0-9.-]+$/.test(id)) throw Error('Invalid asset ID');
      const path = 'audio/' + id + '.mp3';
      const bytes = readFileSync(new URL(path, import.meta.url));
      if (createHash('sha256').update(bytes).digest('hex') !== hash)
        throw Error('Changed clip ' + id);
      return '[' + name + '](../' + path + ')';
    };
    lines.push(
      '',
      '### ' + item.goal,
      '',
      item.stimulus + ' **' + item.prompt + '**',
      '',
      '- Choices · ' + item.response.choices.join(' / '),
      '- Clue · ' + item.semantic_cue,
      '- Example · ' + item.model_cue,
      '- ' +
        link('Question audio', item.audio_asset_id, item.audio_sha256) +
        ' · ' +
        link('Example audio', item.model_audio_asset_id, item.model_audio_sha256),
      '',
      '`' + item.exercise_id + '` · ' + locale + ' · `' + fingerprint.slice(0, 16) + '`',
    );
  }
}
console.log(lines.join('\n'));
