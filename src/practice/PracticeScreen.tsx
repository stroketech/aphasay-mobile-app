import React, { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useProfileStore } from '../stores/useProfileStore';
import { useAppStore } from '../stores/useAppStore';
import { generateUUID } from '../utils/formatters';
import { getPracticeRuntime, type PracticeRuntime } from './homeRuntime';
import { history, record, type Item, type Row } from './model';
import { PracticeHome } from './PracticeHome';

import { localLog } from './localLog';

const log = localLog(AsyncStorage);

export function PracticeScreen() {
  const setup = useAppStore(s => s.hasCompletedOnboarding);
  const id = useProfileStore(s => s.profile?.id);
  const runtime = getPracticeRuntime();
  if (!runtime) return null;
  const { curriculum, locale, version } = runtime.pack;
  const key = setup && id ? JSON.stringify(['practice-v1', id, curriculum, locale, version]) : null;
  return <Visit key={key ?? 'guest'} storageKey={key} runtime={runtime} />;
}

function Visit({ storageKey, runtime }: { storageKey: string | null; runtime: PracticeRuntime }) {
  const { Activity, pack } = runtime;
  const [rows, setRows] = useState<Row[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'saving' | 'error'>(storageKey ? 'loading' : 'ready');
  const [active, setActive] = useState<{ item: Item; id: string }>();
  const [reload, setReload] = useState(0);

  const revision = useRef(0);
  const currentLaunch = useRef<string | null>(null);

  function update(pending: Promise<Row[]>) {
    const request = ++revision.current;
    pending.then(next => {
      if (revision.current !== request) return;
      setRows(next);
      setStatus('ready');
    }).catch(() => {
      if (revision.current === request) setStatus('error');
    });
  }

  useEffect(() => {
    if (!storageKey) return;
    setStatus('loading');
    update(log.read(storageKey, data => history(pack, data, Date.now())));
    return () => { revision.current++; };
  }, [storageKey, pack, reload]);

  function save(row?: Row) {
    if (!storageKey) {
      setRows(previous => row ? history(pack, [row, ...previous], Date.now()) : []);
      return;
    }
    setStatus('saving');
    update(row ? log.read(storageKey, data => history(pack, data, Date.now()), row)
      : log.clear(storageKey));
  }

  if (active) return <Activity itemId={active.item.id} onExit={outcome => {
    if (currentLaunch.current !== active.id) return;
    currentLaunch.current = null;
    setActive(undefined);
    if (outcome && status !== 'error') {
      const now = Date.now();
      const row = record(active.item, active.id, now, outcome);
      save(row);
    }
  }} />;
  return <PracticeHome pack={pack} rows={rows} guest={!storageKey} status={status}
    start={item => {
      currentLaunch.current = generateUUID();
      setActive({ item, id: currentLaunch.current });
    }}
    retry={() => setReload(n => n + 1)} reset={() => save()} />;
}
