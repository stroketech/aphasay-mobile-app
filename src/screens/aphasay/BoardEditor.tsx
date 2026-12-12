import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Board, Phrase, bytes, categories, change, icons, remove } from './board';
import { Button, Heading, s } from './BoardControls';

const names = [
  'Message',
  'Heart',
  'Home',
  'Phone',
  'Bathroom',
  'Drink',
  'Bed',
  'Help',
  'Music',
  'Bandage',
  'Wave',
  'Time',
];
export function BoardEditor({
  back,
  board,
  initial,
  starred,
  saving,
  save,
  exit,
  error,
}: {
  back: React.MutableRefObject<(() => void) | undefined>;
  board: Board;
  initial: Phrase;
  starred: boolean;
  saving: boolean;
  save: (next: Board, card?: Phrase) => void;
  exit: () => void;
  error: string;
}) {
  const [draft, set] = useState(initial);
  const [star, setStar] = useState(starred);
  const [confirm, ask] = useState<'delete' | 'discard'>();
  const existing = board.custom.some((c) => c.id === initial.id);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial) || star !== starred;
  React.useEffect(() => {
    back.current = () => (confirm ? ask(undefined) : dirty ? ask('discard') : exit());
    return () => {
      back.current = undefined;
    };
  }, [back, confirm, dirty, exit]);
  let message = '',
    next: Board | undefined;
  try {
    next = change(board, draft, star);
    if (bytes(next) > 2000) message = 'Board full. Shorten your words or remove a card first.';
  } catch (e) {
    message = e instanceof Error ? e.message : 'Check your words.';
  }
  if (confirm)
    return (
      <>
        <Heading label={confirm === 'delete' ? 'Delete this card?' : 'Discard changes?'} />
        <Text style={s.label}>{confirm === 'delete' ? initial.text : draft.text}</Text>
        <Text style={s.note}>
          {confirm === 'delete'
            ? 'This also removes the card from Favorites.'
            : 'Your unsaved changes will be lost.'}
        </Text>
        {error ? (
          <Text accessibilityRole="alert" style={s.error}>
            {error}
          </Text>
        ) : null}
        <Button label="Keep editing" primary disabled={saving} onPress={() => ask(undefined)} />
        <Button
          label={confirm === 'delete' ? 'Delete card' : 'Discard changes'}
          danger
          disabled={saving}
          onPress={() => (confirm === 'delete' ? save(remove(board, draft.id)) : exit())}
        />
      </>
    );
  return (
    <>
      <Heading label={existing ? 'Edit card' : 'New card'} />
      <Text style={s.note}>Saved on this device. Anyone using this profile can see it.</Text>
      <Text style={s.label}>Your words</Text>
      <TextInput
        accessibilityLabel="Your words"
        accessibilityHint="Up to 120 characters"
        multiline
        maxLength={120}
        autoCorrect={false}
        spellCheck={false}
        autoComplete="off"
        editable={!saving}
        style={[s.input, { minHeight: 100, textAlignVertical: 'top' }]}
        value={draft.text}
        onChangeText={(text) => set({ ...draft, text })}
        placeholder="Please bring my glasses"
        placeholderTextColor="#526675"
      />
      <Text style={s.note}>{120 - draft.text.length} characters left</Text>
      {message && draft.text.length > 0 ? (
        <Text style={s.error} accessibilityLiveRegion="polite">
          {message}
        </Text>
      ) : null}
      <Text style={s.label}>Category</Text>
      <View style={s.row}>
        {categories.map((group) => (
          <Button
            key={group}
            label={group}
            selected={draft.group === group}
            disabled={saving}
            onPress={() => set({ ...draft, group })}
          />
        ))}
      </View>
      <Text style={s.label}>Picture</Text>
      <View style={s.row}>
        {icons.map((icon, i) => (
          <Button
            key={icon}
            label={icon}
            spoken={names[i]}
            disabled={saving}
            selected={(draft.icon ?? icons[0]) === icon}
            onPress={() => set({ ...draft, icon })}
          />
        ))}
      </View>
      <Button
        label="Include in Favorites"
        selected={star}
        disabled={saving}
        onPress={() => setStar(!star)}
      />
      {draft.text.trim() ? (
        <View style={s.box}>
          <Text style={s.badge}>PREVIEW · {draft.group}</Text>
          <Text style={s.cardText}>
            {draft.icon ?? '💬'} {draft.text.trim().replace(/\s+/g, ' ')}
          </Text>
        </View>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      ) : null}
      <Button
        label={saving ? 'Saving…' : 'Save card'}
        primary
        disabled={!!message || saving || (!dirty && existing)}
        onPress={() => {
          if (next)
            save(
              next,
              next.custom.find((c) => c.id === draft.id),
            );
        }}
      />
      <Button label="Cancel" disabled={saving} onPress={() => (dirty ? ask('discard') : exit())} />
      {existing && (
        <Button label="Delete…" danger disabled={saving} onPress={() => ask('delete')} />
      )}
    </>
  );
}
