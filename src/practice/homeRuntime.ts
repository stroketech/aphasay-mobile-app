import type { ComponentType } from 'react';
import { available, type Pack, type Outcome } from './model';

// AphaSay view adapter only. Bind #2's tap-first renderer and #6's reviewed
// localized catalog together. The renderer must not separately persist guest work.
export type PracticeRuntime = {
  pack: Pack;
  Activity: ComponentType<{ itemId: string; onExit: (outcome?: Outcome) => void }>;
};

export function getPracticeRuntime(): PracticeRuntime | null {
  return null;
}

export function practiceEnabled() {
  const runtime = getPracticeRuntime();
  return !!runtime && available(runtime.pack).length > 0;
}
